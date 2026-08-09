"""Guest fallback copy — no backoffice leakage (context-29 D10)."""

from __future__ import annotations

import pytest

from customer_chat.fallbacks import resolve_customer_fallback_message
from customer_chat.guardrails.messages import message_must_not_leak_backoffice


@pytest.mark.parametrize("language", ["en", "es"])
@pytest.mark.parametrize(
    "fallback_reason",
    [
        "empty_context_after_sanitize",
        "generation_provider_error",
        "retrieval_empty",
        "output_validation",
    ],
)
def test_customer_fallbacks_are_guest_safe(language: str, fallback_reason: str) -> None:
    msg, reason = resolve_customer_fallback_message(
        {"fallback_reason": fallback_reason},
        language=language,  # type: ignore[arg-type]
    )
    assert reason == fallback_reason or fallback_reason in ("retrieval_empty", "empty")
    assert message_must_not_leak_backoffice(msg)
    assert "Incidents tab" not in msg
    assert "Inventory tab" not in msg
