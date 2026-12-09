import asyncio
from types import SimpleNamespace
from unittest.mock import AsyncMock
from uuid import uuid4

import pytest

from app.routers import chats

@pytest.mark.parametrize("experience, expected_phrase", [
    ("student", "medical student"),
    ("resident", "medical resident"),
    ("fellow", "subspecialty fellow"),
    ("attending", "attending physician"),
    ("advanced", "advanced clinician or researcher"),
])
def test_experience_prefix_is_sent_to_rag(monkeypatch, experience, expected_phrase):
    chat_id = uuid4()
    user = SimpleNamespace(id="user-1")
    db = SimpleNamespace(scalar=AsyncMock(return_value=SimpleNamespace(experience=experience)))
    monkeypatch.setattr(chats, "list_rag_conversations", AsyncMock(return_value=[{"id": str(chat_id)}]))
    reply = {"id": "reply-1", "role": "assistant", "content": "Answer", "createdAt": "2026-01-01"}
    monkeypatch.setattr(chats, "list_rag_messages", AsyncMock(return_value=[{"role": "user", "content": "Previous question"}]))
    rag = AsyncMock(return_value=reply)
    monkeypatch.setattr(chats, "rag_chat", rag)

    question = "What is HbA1c?"
    result = asyncio.run(chats.send_message(
        chat_id, chats.SendMessageRequest(content=question), user=user, db=db
    ))
    rag.assert_awaited_once_with(str(chat_id), user.id, " ".join([chats.EXPERIENCE_PROMPTS[experience], chats.EFFORT_PROMPTS["medium"], chats.EFFORT_SAFETY_PROMPT]) + "\n\n" + question)
    assert expected_phrase in rag.await_args.args[2]
    assert result == reply

@pytest.mark.parametrize("saved_settings", [None, SimpleNamespace(experience="")])
def test_no_experience_uses_effort_and_safety(monkeypatch, saved_settings):
    chat_id = uuid4()
    user = SimpleNamespace(id="user-1")
    db = SimpleNamespace(scalar=AsyncMock(return_value=saved_settings))
    monkeypatch.setattr(chats, "list_rag_conversations", AsyncMock(return_value=[{"id": str(chat_id)}]))
    monkeypatch.setattr(chats, "list_rag_messages", AsyncMock(return_value=[{"role": "user", "content": "Previous question"}]))
    rag = AsyncMock(return_value={"content": "Answer"})
    monkeypatch.setattr(chats, "rag_chat", rag)

    asyncio.run(chats.send_message(chat_id, chats.SendMessageRequest(content="Question"), user=user, db=db))
    rag.assert_awaited_once_with(str(chat_id), user.id, " ".join([chats.EFFORT_PROMPTS["medium"], chats.EFFORT_SAFETY_PROMPT]) + "\n\nQuestion")
