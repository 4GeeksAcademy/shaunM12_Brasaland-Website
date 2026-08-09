"""LangGraph state schema for the guest website chatbot (context-29 D9)."""

from __future__ import annotations

import operator
from typing import Annotated, Any, Literal, TypedDict

SupportedLanguage = Literal["en", "es"]


class CustomerState(TypedDict):
    """Thin customer graph state — no tools, memory, or classify fields."""

    question: str
    language: SupportedLanguage
    chunks: list[dict[str, Any]]
    context_text: str
    answer: str
    route: str
    error: str | None
    trace_events: Annotated[list[dict[str, Any]], operator.add]
    redirect_required: bool
    failure_type: str | None
    guardrail_reason: str | None
    personal_use_score: float | None
    fallback_reason: str | None


def initial_customer_state(
    question: str,
    *,
    language: SupportedLanguage = "en",
) -> CustomerState:
    """Seed state for ``invoke_customer_agent()``."""
    lang: SupportedLanguage = "es" if language == "es" else "en"
    return CustomerState(
        question=question,
        language=lang,
        chunks=[],
        context_text="",
        answer="",
        route="",
        error=None,
        trace_events=[],
        redirect_required=False,
        failure_type=None,
        guardrail_reason=None,
        personal_use_score=None,
        fallback_reason=None,
    )
