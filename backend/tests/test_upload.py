import asyncio
from io import BytesIO
from types import SimpleNamespace
from unittest.mock import AsyncMock

import httpx
import pytest
from fastapi import FastAPI, HTTPException, UploadFile
from fastapi.testclient import TestClient
from starlette.datastructures import Headers

from app.auth import get_current_user
from app.database import get_db
from app.routers import upload

USER = SimpleNamespace(id="upload-user")
PDF = b"%PDF-1.4\nexample"
LIMIT = 50 * 1024 * 1024

@pytest.fixture
def client(monkeypatch):
    monkeypatch.setenv("CHATBOT_API_URL", "https://rag.test/")
    monkeypatch.setenv("DEVELOPER_UPLOAD_API_KEY", "test-key")
    app = FastAPI()
    app.include_router(upload.router)
    app.dependency_overrides[get_current_user] = lambda: USER
    with TestClient(app) as c:
        yield c

def mock_rag(monkeypatch, handler):
    real_client = httpx.AsyncClient
    monkeypatch.setattr(upload.httpx, "AsyncClient", lambda **kwargs: real_client(
        transport=httpx.MockTransport(handler), **kwargs
    ))

def test_pdf_upload_forwards_multipart_and_identity(client, monkeypatch):
    def handler(request):
        assert request.method == "POST"
        assert str(request.url) == "https://rag.test/uploadmedical"
        assert request.headers["X-User-ID"] == USER.id
        assert request.headers["X-Developer-Key"] == "test-key"
        assert request.headers["content-type"].startswith("multipart/form-data;")
        body = request.content
        assert b'name="files"; filename="report.pdf"' in body
        assert b"application/pdf" in body
        assert PDF in body
        return httpx.Response(200, json={"status": "uploaded"})

    mock_rag(monkeypatch, handler)
    response = client.post("/api/v1/upload/medical", files={"file": ("report.pdf", PDF, "application/pdf")})
    assert response.status_code == 200
    assert response.json() == {"status": "uploaded"}

def test_pmc_upload_converts_article_to_utf8_text(client, monkeypatch):
    content = "HbA1c ≥ 6.5%"
    def handler(request):
        assert request.method == "POST"
        assert request.url.path == "/uploadmedical"
        assert request.headers["X-User-ID"] == USER.id
        assert request.headers["X-Developer-Key"] == "test-key"
        assert b'name="files"; filename="PMC123.txt"' in request.content
        assert b"text/plain" in request.content
        assert content.encode("utf-8") in request.content
        return httpx.Response(201, json={"status": "uploaded"})

    mock_rag(monkeypatch, handler)
    response = client.post("/api/v1/upload/medical/pmc", json={
        "pmcid": "PMC123", "title": "Study", "content": content
    })
    assert response.status_code == 200
    assert response.json() == {"status": "uploaded"}

def test_get_upload_info(client, monkeypatch):
    def handler(request):
        assert request.method == "GET"
        assert request.url.path == "/uploadmedical"
        assert request.headers["X-User-ID"] == USER.id
        assert request.headers["X-Developer-Key"] == "test-key"
        return httpx.Response(200, json={"files": []})

    mock_rag(monkeypatch, handler)
    assert client.get("/api/v1/upload/medical").json() == {"files": []}

@pytest.mark.parametrize("payload", [
    {"pmcid": "PMC123", "content": ""},
    {"content": "Article"},
    {"pmcid": "PMC123"},
])
def test_pmc_validation_rejects_missing_or_empty_fields(client, monkeypatch, payload):
    forward = AsyncMock()
    monkeypatch.setattr(upload, "_post_upload_medical", forward)
    assert client.post("/api/v1/upload/medical/pmc", json=payload).status_code == 422
    forward.assert_not_awaited()

def test_empty_pdf_rejected(client, monkeypatch):
    forward = AsyncMock()
    monkeypatch.setattr(upload, "_post_upload_medical", forward)
    response = client.post("/api/v1/upload/medical", files={"file": ("empty.pdf", b"", "application/pdf")})
    assert response.status_code == 400
    assert response.json()["detail"] == "Empty file"
    forward.assert_not_awaited()

def test_missing_file_rejected(client):
    assert client.post("/api/v1/upload/medical").status_code == 422

def test_missing_filename_rejected(monkeypatch):
    forward = AsyncMock()
    monkeypatch.setattr(upload, "_post_upload_medical", forward)
    file = UploadFile(BytesIO(PDF), filename=None)
    with pytest.raises(HTTPException) as exc:
        asyncio.run(upload.upload_medical_pdf(file=file, user=USER))
    assert exc.value.status_code == 400
    forward.assert_not_awaited()

@pytest.mark.parametrize("size, expected", [(LIMIT, None), (LIMIT + 1, 413)])
def test_pdf_size_limit(monkeypatch, size, expected):
    forward = AsyncMock(return_value={"status": "uploaded"})
    monkeypatch.setattr(upload, "_post_upload_medical", forward)
    file = SimpleNamespace(filename="report.pdf", content_type="application/pdf",
                           read=AsyncMock(return_value=b"x" * size))
    if expected:
        with pytest.raises(HTTPException) as exc:
            asyncio.run(upload.upload_medical_pdf(file=file, user=USER))
        assert exc.value.status_code == expected
        forward.assert_not_awaited()
    else:
        assert asyncio.run(upload.upload_medical_pdf(file=file, user=USER)) == {"status": "uploaded"}
        forward.assert_awaited_once()

def test_missing_content_type_defaults_to_pdf(monkeypatch):
    forward = AsyncMock(return_value={"status": "uploaded"})
    monkeypatch.setattr(upload, "_post_upload_medical", forward)
    file = UploadFile(BytesIO(PDF), filename="report.pdf", headers=Headers())
    asyncio.run(upload.upload_medical_pdf(file=file, user=USER))
    forward.assert_awaited_once_with(user_id=USER.id, filename="report.pdf",
                                     content=PDF, content_type="application/pdf")

@pytest.mark.parametrize("env_var", ["CHATBOT_API_URL", "DEVELOPER_UPLOAD_API_KEY"])
def test_missing_configuration_returns_503(client, monkeypatch, env_var):
    monkeypatch.delenv(env_var)
    response = client.get("/api/v1/upload/medical")
    assert response.status_code == 503
    assert env_var in response.json()["detail"]

@pytest.mark.parametrize("method", ["GET", "POST"])
def test_upstream_http_error_is_propagated(client, monkeypatch, method):
    mock_rag(monkeypatch, lambda request: httpx.Response(429, text="Rate limited"))
    if method == "GET":
        response = client.get("/api/v1/upload/medical")
    else:
        response = client.post("/api/v1/upload/medical", files={"file": ("report.pdf", PDF, "application/pdf")})
    assert response.status_code == 429
    assert "Rate limited" in response.json()["detail"]

@pytest.mark.parametrize("method", ["GET", "POST"])
def test_upstream_connection_failure_returns_503(client, monkeypatch, method):
    def handler(request):
        raise httpx.ConnectError("offline", request=request)
    mock_rag(monkeypatch, handler)
    if method == "GET":
        response = client.get("/api/v1/upload/medical")
    else:
        response = client.post("/api/v1/upload/medical", files={"file": ("report.pdf", PDF, "application/pdf")})
    assert response.status_code == 503
    assert response.json()["detail"] == "Unable to reach RAG upload service"

@pytest.mark.parametrize("path, method, payload", [
    ("/api/v1/upload/medical", "GET", {}),
    ("/api/v1/upload/medical", "POST", {"files": {"file": ("report.pdf", PDF, "application/pdf")}}),
    ("/api/v1/upload/medical/pmc", "POST", {"json": {"pmcid": "PMC123", "content": "Article"}}),
])
def test_upload_requires_authentication(monkeypatch, path, method, payload):
    app = FastAPI()
    app.include_router(upload.router)
    app.dependency_overrides[get_db] = lambda: object()
    forward = AsyncMock()
    monkeypatch.setattr(upload, "_post_upload_medical", forward)
    with TestClient(app) as client:
        assert client.request(method, path, **payload).status_code == 401
    forward.assert_not_awaited()
