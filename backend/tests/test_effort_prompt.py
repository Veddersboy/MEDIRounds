import asyncio
from types import SimpleNamespace
from unittest.mock import AsyncMock
from uuid import uuid4

import pytest
from pydantic import ValidationError
from app.routers import chats

@pytest.mark.parametrize("level, phrase", [
    ("low", "concise, direct"),
    ("medium", "balanced, evidence-based"),
    ("high", "comprehensive and detailed"),
])
def test_effort_prompt_sent_to_rag(monkeypatch, level, phrase):
    chat_id = uuid4()
    user = SimpleNamespace(id="user-1")
    db = SimpleNamespace(scalar=AsyncMock(return_value=SimpleNamespace(experience="student")))
    monkeypatch.setattr(chats, "list_rag_conversations", AsyncMock(return_value=[{"id": str(chat_id)}]))
    monkeypatch.setattr(chats, "list_rag_messages", AsyncMock(return_value=[{"role": "user"}]))
    rag = AsyncMock(return_value={"content": "Answer"})
    monkeypatch.setattr(chats, "rag_chat", rag)
    question = "What is HbA1c?"
    result = asyncio.run(chats.send_message(chat_id, chats.SendMessageRequest(content=question, effort=level), user=user, db=db))
    rag.assert_awaited_once()
    cid, uid, prompt = rag.await_args.args
    assert (cid, uid) == (str(chat_id), user.id)
    assert f"Response effort: {level}." in prompt
    assert phrase in prompt
    assert chats.EXPERIENCE_PROMPTS["student"] in prompt
    assert chats.EFFORT_SAFETY_PROMPT in prompt
    assert prompt.endswith("\n\n" + question)
    assert result == {"content": "Answer"}

def test_default_effort():
    assert chats.SendMessageRequest(content="Question").effort == "medium"

@pytest.mark.parametrize("level", ["invalid", "", "HIGH", None])
def test_invalid_effort(level):
    with pytest.raises(ValidationError):
        chats.SendMessageRequest(content="Question", effort=level)
