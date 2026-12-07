import asyncio
from types import SimpleNamespace
from unittest.mock import AsyncMock, Mock, call
from uuid import uuid4

import pytest
from app.routers import chats

@pytest.mark.parametrize("raw, expected", [
    ('  "HbA1c   targets"  ', "HbA1c targets"),
    ("   ", None),
    ("x" * 300, "x" * 255),
])
def test_generate_chat_title(monkeypatch, raw, expected):
    request = AsyncMock(side_effect=[{"id": "temp-1"}, None])
    rag = AsyncMock(return_value={"content": raw})
    monkeypatch.setattr(chats, "rag_request", request)
    monkeypatch.setattr(chats, "rag_chat", rag)
    assert asyncio.run(chats.generate_chat_title("What is HbA1c?", "user-1")) == expected
    assert "What is HbA1c?" in rag.await_args.args[2]
    assert request.await_args_list[-1] == call("DELETE", "/conversations/temp-1", "user-1")

def test_title_failure_still_cleans_up(monkeypatch):
    request = AsyncMock(side_effect=[{"id": "temp-1"}, None])
    monkeypatch.setattr(chats, "rag_request", request)
    monkeypatch.setattr(chats, "rag_chat", AsyncMock(side_effect=RuntimeError("offline")))
    assert asyncio.run(chats.generate_chat_title("Question", "user-1")) is None
    assert request.await_args_list[-1] == call("DELETE", "/conversations/temp-1", "user-1")

@pytest.mark.parametrize("history, fails", [([], False), ([{"role": "user"}], False), ([], True)])
def test_title_generation_during_message_submission(monkeypatch, history, fails):
    chat_id = uuid4()
    user = SimpleNamespace(id="user-1")
    db = SimpleNamespace(scalar=AsyncMock(return_value=None), rollback=AsyncMock())
    monkeypatch.setattr(chats, "list_rag_conversations", AsyncMock(return_value=[{"id": str(chat_id)}]))
    monkeypatch.setattr(chats, "list_rag_messages", AsyncMock(return_value=history))
    monkeypatch.setattr(chats, "rag_chat", AsyncMock(return_value={"content": "Answer"}))
    generate = AsyncMock(return_value="HbA1c targets")
    save = AsyncMock(side_effect=RuntimeError("database failure") if fails else None)
    monkeypatch.setattr(chats, "generate_chat_title", generate)
    monkeypatch.setattr(chats, "save_chat_title", save)
    result = asyncio.run(chats.send_message(chat_id, chats.SendMessageRequest(content="Question"), user=user, db=db))
    assert result == {"content": "Answer"}
    if history:
        generate.assert_not_awaited()
        save.assert_not_awaited()
    else:
        generate.assert_awaited_once_with("Question", user.id)
        save.assert_awaited_once_with(str(chat_id), user.id, "HbA1c targets", db)
    if fails:
        db.rollback.assert_awaited_once()
    else:
        db.rollback.assert_not_awaited()

def test_update_existing_title():
    session = SimpleNamespace(title="Old title")
    db = SimpleNamespace(execute=AsyncMock(return_value=SimpleNamespace(scalar_one_or_none=lambda: session)), add=Mock(), commit=AsyncMock())
    asyncio.run(chats.save_chat_title(str(uuid4()), "user-1", "New title", db))
    assert session.title == "New title"
    db.add.assert_not_called()
    db.commit.assert_awaited_once()
