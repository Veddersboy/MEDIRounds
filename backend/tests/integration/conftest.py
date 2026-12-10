import os
from uuid import uuid4
import httpx
import pytest

@pytest.fixture(scope="session")
def live_urls():
    if os.getenv("RUN_LIVE_TESTS") != "1":
        pytest.skip("Set RUN_LIVE_TESTS=1 to run against a dedicated test deployment")
    return (os.getenv("TEST_FRONTEND_URL", "http://localhost:3000").rstrip("/"),
            os.getenv("TEST_BACKEND_URL", "http://localhost:8000").rstrip("/"))

@pytest.fixture
def account(live_urls):
    frontend, backend = live_urls
    email = f"integration-{uuid4().hex}@example.com"
    password = "Test-only-Password123!"
    with httpx.Client(timeout=180, headers={"Origin": frontend}) as client:
        response = client.post(f"{frontend}/api/auth/sign-up/email", json={
            "name": "Integration Tester", "email": email, "password": password,
        })
        assert response.is_success, response.text
        # Explicit sign-in also verifies that a stored account can be used.
        response = client.post(f"{frontend}/api/auth/sign-in/email", json={
            "email": email, "password": password,
        })
        assert response.is_success, response.text
        yield client, frontend, backend, email, password

@pytest.fixture
def rag_enabled():
    if os.getenv("RUN_RAG_TESTS") != "1":
        pytest.skip("Requires a dedicated AI Infra test service; set RUN_RAG_TESTS=1")
