"""Guest guardrail observability — namespaced counters (context-29 D16)."""

from __future__ import annotations

from typing import Any

from agent.guardrails.observability import (
    CUSTOMER_SURFACE,
    get_guardrail_summary,
    question_hash_prefix,
    record_guardrail_event as _record_guardrail_event,
    reset_guardrail_counters_for_tests,
)

SURFACE = CUSTOMER_SURFACE


def record_customer_guardrail_event(
    *,
    action: str,
    failure_type: str | None = None,
    reason: str | None = None,
    question: str | None = None,
    **extra: Any,
) -> None:
    """Record a guest-surface guardrail event."""
    _record_guardrail_event(
        action=action,
        failure_type=failure_type,
        reason=reason,
        question=question,
        surface=SURFACE,
        **extra,
    )


def get_customer_guardrail_summary():
    """Return guest-surface counter snapshot since process start."""
    return get_guardrail_summary(surface=SURFACE)


__all__ = [
    "SURFACE",
    "get_customer_guardrail_summary",
    "question_hash_prefix",
    "record_customer_guardrail_event",
    "reset_guardrail_counters_for_tests",
]
