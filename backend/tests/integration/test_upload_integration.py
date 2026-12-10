import os
from pathlib import Path
import pytest

def test_us06_empty_upload_rejected(account):
    client, _, backend, _, _ = account
    response = client.post(f"{backend}/api/v1/upload/medical", files={"file": ("empty.pdf", b"", "application/pdf")})
    assert response.status_code == 400
    assert response.json()["detail"] == "Empty file"


def test_us06_pdf_forwarded_to_live_service(account, rag_enabled):
    path = os.getenv("TEST_PDF_PATH")
    if not path:
        pytest.skip("Set TEST_PDF_PATH to a synthetic research article PDF in the test environment")
    client, _, backend, _, _ = account
    with Path(path).open("rb") as pdf:
        response = client.post(f"{backend}/api/v1/upload/medical", files={"file": (Path(path).name, pdf, "application/pdf")})
    assert response.is_success, response.text
    assert response.json() is not None
