import httpx

def test_database_connection(live_urls):
    _, backend = live_urls
    response = httpx.get(f"{backend}/health/db", timeout=15)
    assert response.status_code == 200
    assert response.json() == {"status": "ok", "database": "connected"}


def test_us01_real_session_and_sign_out(account):
    client, frontend, backend, email, _ = account
    response = client.get(f"{backend}/api/v1/me")
    assert response.status_code == 200, response.text
    assert response.json()["email"] == email
    # Save the cookie to check server-side invalidation, not just browser removal.
    cookies = httpx.Cookies(client.cookies)
    response = client.post(f"{frontend}/api/auth/sign-out", json={})
    assert response.is_success, response.text
    with httpx.Client(cookies=cookies, timeout=30) as old_session:
        assert old_session.get(f"{backend}/api/v1/me").status_code == 401


def test_us01_unauthenticated_requests(live_urls):
    _, backend = live_urls
    for path in ("/api/v1/me", "/api/v1/settings", "/api/v1/chats", "/api/v1/suggestions", "/api/v1/upload/medical"):
        assert httpx.get(backend + path, timeout=15).status_code == 401
