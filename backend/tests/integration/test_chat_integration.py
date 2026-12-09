from uuid import uuid4
import httpx
import time

def test_us02_us01_conversation_lifecycle(account, rag_enabled):
    client, frontend, backend, _, _ = account
    url = f"{backend}/api/v1/chats"
    created = client.post(url, json={})
    assert created.is_success, created.text
    chat_id = created.json()["id"]
    question = "What are treatment options for type 2 diabetes?"
    for text in (question, "What factors affect treatment choice?"):
        reply = client.post(f"{url}/{chat_id}/messages", json={"content": text})
        assert reply.status_code == 200, reply.text
        assert reply.json()["role"] == "assistant"
        assert reply.json()["content"].strip()
    detail = client.get(f"{url}/{chat_id}")
    assert detail.status_code == 200, detail.text
    messages = detail.json()["messages"]
    assert sum(m["role"] == "assistant" for m in messages) >= 2
    assert any(m["role"] == "user" and question in m["content"] for m in messages)
    history = client.get(url)
    assert history.status_code == 200, history.text
    assert chat_id in [chat["id"] for chat in history.json()]
    # A second real account must not be able to access the first account's chat.
    with httpx.Client(headers={"Origin": frontend}, timeout=180) as other:
        signup = other.post(f"{frontend}/api/auth/sign-up/email", json={"name": "Other Tester", "email": f"other-{uuid4().hex}@example.com", "password": "Test-only-Password123!"})
        assert signup.is_success, signup.text
        response = other.get(f"{url}/{chat_id}")
        assert response.status_code == 404, response.text
        denied = other.post(f"{url}/{chat_id}/messages", json={"content": "Unauthorized test"})
        assert denied.status_code == 404, denied.text
        other_history = other.get(url)
        assert other_history.status_code == 200, other_history.text
        assert chat_id not in [c["id"] for c in other_history.json()]


def test_us07_live_recommendations(account, rag_enabled):
    client, _, backend, _, _ = account

    deadline = time.monotonic() + 270
    suggestions = []

    while time.monotonic() < deadline:
        response = client.get(
            f"{backend}/api/v1/suggestions",
            timeout=30,
        )

        assert response.status_code == 200, response.text

        suggestions = response.json()

        assert isinstance(suggestions, list)

        if suggestions:
            break

        time.sleep(5)

    assert suggestions, (
        "Research recommendations were not generated "
        "within the expected time."
    )

    assert all(
        isinstance(item, str) and item.strip()
        for item in suggestions
    )