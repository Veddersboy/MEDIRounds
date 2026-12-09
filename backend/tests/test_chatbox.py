import asyncio
from types import SimpleNamespace
from unittest.mock import AsyncMock
from uuid import uuid4

import httpx
import pytest
from fastapi import HTTPException
from pydantic import ValidationError

from app.routers import chats

USER = SimpleNamespace(id="test-user")

def record(id, title, updated):
    return {"id": id, "title": title, "created_at": updated, "updated_at": updated}

def test_create_chat_sends_medical_domain(monkeypatch):
    raw = record(str(uuid4()), "New conversation", "2026-01-01")
    request = AsyncMock(return_value=raw)
    monkeypatch.setattr(chats, "rag_request", request)
    result = asyncio.run(chats.create_chat(user=USER))
    request.assert_awaited_once_with(
        "POST", "/conversations", USER.id,
        payload={"title": "New conversation", "domain": "medical"},
    )
    assert result == {
        "id": raw["id"], "title": raw["title"],
        "createdAt": raw["created_at"], "updatedAt": raw["updated_at"],
        "messages": [],
    }

def test_list_chats_orders_newest_first_and_includes_messages(monkeypatch):
    older = record(str(uuid4()), "Older", "2026-01-01")
    newer = record(str(uuid4()), "Newer", "2026-01-02")
    monkeypatch.setattr(chats, "list_rag_conversations", AsyncMock(return_value=[older, newer]))
    msg = {"id": "m1", "role": "user", "content": "Question", "createdAt": "2026-01-01"}
    messages = AsyncMock(side_effect=[[msg], []])
    monkeypatch.setattr(chats, "list_rag_messages", messages)
    monkeypatch.setattr(chats, "get_local_chat_title", AsyncMock(return_value=None))
    result = asyncio.run(chats.list_chats(user=USER, db=object()))
    assert [item["id"] for item in result] == [newer["id"], older["id"]]
    assert result[1]["messages"] == [msg]
    assert result[0]["messages"] == []

def test_messages_are_sorted_and_non_chat_roles_are_filtered(monkeypatch):
    raw = [
        {"id": "2", "role": "assistant", "content": "Answer", "created_at": "2026-01-02"},
        {"id": "3", "role": "system", "content": "Hidden", "created_at": "2026-01-01"},
        {"id": "1", "role": "user", "content": "Question", "created_at": "2026-01-01"},
    ]
    request = AsyncMock(return_value=raw)
    monkeypatch.setattr(chats, "rag_request", request)
    result = asyncio.run(chats.list_rag_messages("chat-1", USER.id))
    assert [m["id"] for m in result] == ["1", "2"]
    assert result[0]["createdAt"] == "2026-01-01"
    request.assert_awaited_once_with("GET", "/conversations/chat-1/messages", USER.id)

@pytest.mark.parametrize("content", ["", "a" * 20001])
def test_send_message_request_rejects_invalid_lengths(content):
    with pytest.raises(ValidationError):
        chats.SendMessageRequest(content=content)

def test_send_message_request_accepts_maximum_length():
    assert len(chats.SendMessageRequest(content="a" * 20000).content) == 20000

@pytest.mark.parametrize("status, expected", [(404, 404), (400, 502), (500, 502)])
def test_rag_http_errors_are_translated(status, expected):
    with pytest.raises(HTTPException) as exc:
        chats.check_rag_status(httpx.Response(status))
    assert exc.value.status_code == expected

def test_missing_rag_url(monkeypatch):
    monkeypatch.setattr(chats, "CHATBOT_API_URL", "")
    with pytest.raises(HTTPException) as exc:
        chats.require_chatbot_url()
    assert exc.value.status_code == 503

def test_request_error_returns_service_unavailable(monkeypatch):
    monkeypatch.setattr(chats, "CHATBOT_API_URL", "https://rag.test")

    def handler(request):
        raise httpx.ConnectError("offline", request=request)

    real_client = httpx.AsyncClient
    monkeypatch.setattr(chats.httpx, "AsyncClient",
                        lambda **kwargs: real_client(transport=httpx.MockTransport(handler), **kwargs))
    with pytest.raises(HTTPException) as exc:
        asyncio.run(chats.rag_request("GET", "/conversations", USER.id))
    assert exc.value.status_code == 503
    assert exc.value.detail == "Unable to reach RAG service"

@pytest.mark.parametrize("key", [None, "test-api-key"])
def test_rag_headers(monkeypatch, key):
    monkeypatch.setattr(chats.settings, "CHATBOT_API_KEY", key)
    headers = chats.rag_headers(USER.id, "application/json")
    assert headers["X-User-ID"] == USER.id
    assert headers["Accept"] == "application/json"
    if key:
        assert headers["Authorization"] == f"Bearer {key}"
    else:
        assert "Authorization" not in headers

def test_local_title_takes_precedence(monkeypatch):
    raw = record(str(uuid4()), "New conversation", "2026-01-01")
    monkeypatch.setattr(chats, "list_rag_conversations", AsyncMock(return_value=[raw]))
    monkeypatch.setattr(chats, "list_rag_messages", AsyncMock(return_value=[]))
    monkeypatch.setattr(chats, "get_local_chat_title", AsyncMock(return_value="HbA1c targets"))
    result = asyncio.run(chats.list_chats(user=USER, db=object()))
    assert result[0]["title"] == "HbA1c targets"

def test_unknown_conversation_cannot_send_message(monkeypatch):
    monkeypatch.setattr(chats, "list_rag_conversations", AsyncMock(return_value=[]))
    rag = AsyncMock()
    monkeypatch.setattr(chats, "rag_chat", rag)
    with pytest.raises(HTTPException) as exc:
        asyncio.run(chats.send_message(uuid4(), chats.SendMessageRequest(content="Question"), user=USER, db=object()))
    assert exc.value.status_code == 404
    rag.assert_not_awaited()
