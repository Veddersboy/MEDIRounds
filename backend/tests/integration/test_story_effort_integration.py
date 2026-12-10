def test_us09_effort_request_contract(account, rag_enabled):
    client, _, backend, _, _ = account
    base = f"{backend}/api/v1/chats"
    created = client.post(base, json={})
    assert created.is_success, created.text
    url = f"{base}/{created.json()['id']}/messages"
    rejected = client.post(url, json={"content": "What is HbA1c?", "effort": "invalid"})
    assert rejected.status_code == 422, rejected.text
    for effort in ("low", "medium", "high"):
        reply = client.post(url, json={"content": "Explain HbA1c in type 2 diabetes.", "effort": effort})
        assert reply.status_code == 200, reply.text
        assert reply.json()["role"] == "assistant"
        assert reply.json()["content"].strip()
