"""Request/response schemas for the public customer chat API (context-29 D11)."""

from __future__ import annotations

from typing import Literal

from pydantic import BaseModel, Field

SupportedLanguage = Literal["en", "es"]


class CustomerChatQueryRequest(BaseModel):
    question: str = Field(..., max_length=2000)
    language: str = "en"
    session_id: str | None = Field(
        default=None,
        description="Optional UUID v4 for session-scoped rate limiting",
    )


class CustomerChatQueryResponse(BaseModel):
    """Guest-facing answer only — trace stays server-side."""

    answer: str
