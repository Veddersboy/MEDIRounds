import httpx

def test_us03_settings_persist_after_new_login(account):
    client, frontend, backend, email, password = account
    url = f"{backend}/api/v1/settings"
    response = client.get(url)
    assert response.status_code == 200, response.text
    settings = response.json()
    settings["experience"] = "resident"
    response = client.put(url, json=settings)
    assert response.status_code == 200, response.text
    with httpx.Client(headers={"Origin": frontend}, timeout=30) as fresh:
        login = fresh.post(f"{frontend}/api/auth/sign-in/email", json={"email": email, "password": password})
        assert login.is_success, login.text
        response = fresh.get(url)
        assert response.status_code == 200, response.text
        assert response.json()["experience"] == "resident"
