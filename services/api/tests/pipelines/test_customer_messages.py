"""C11 — guest message template selection (context-29 P29-1)."""

from __future__ import annotations

import pytest

from customer_chat.guardrails.messages import (
    INSTRUCTION_OVERRIDE_REFUSAL,
    OUTPUT_VALIDATION_FALLBACK,
    STAFF_TOPIC_REFUSAL,
    casual_reply_message,
    customer_refusal_message,
    enforce_redirect_suffix,
    message_must_not_leak_backoffice,
    redirect_suffix,
    resolve_guard_block_message,
)


_BACKOFFICE_FORBIDDEN = (
    "Support Agent",
    "Incidents tab",
    "Inventory tab",
    "operations support",
)


@pytest.mark.parametrize("language", ["en", "es"])
def test_casual_reply_is_guest_assistant(language: str) -> None:
    msg = casual_reply_message(language)  # type: ignore[arg-type]
    assert message_must_not_leak_backoffice(msg)
    assert "Brasaland" in msg
    if language == "en":
        assert "website assistant" in msg.lower()
    else:
        assert "asistente web" in msg.lower()


@pytest.mark.parametrize("language", ["en", "es"])
def test_redirect_suffix_is_guest_assistant(language: str) -> None:
    msg = redirect_suffix(language)  # type: ignore[arg-type]
    assert message_must_not_leak_backoffice(msg)


@pytest.mark.parametrize("language", ["en", "es"])
def test_fixed_refusals_are_guest_assistant(language: str) -> None:
    for template in (
        INSTRUCTION_OVERRIDE_REFUSAL[language],  # type: ignore[index]
        OUTPUT_VALIDATION_FALLBACK[language],  # type: ignore[index]
        STAFF_TOPIC_REFUSAL[language],  # type: ignore[index]
        customer_refusal_message(language),  # type: ignore[arg-type]
    ):
        assert message_must_not_leak_backoffice(template)
        for forbidden in _BACKOFFICE_FORBIDDEN:
            assert forbidden not in template


def test_enforce_redirect_suffix_appends_when_missing() -> None:
    answer, reason = enforce_redirect_suffix("The Miami Beach location opens at 11.", "en")
    assert reason == "domain_redirect:suffix_appended"
    assert "website assistant" in answer.lower()


def test_enforce_redirect_suffix_skips_when_present() -> None:
    answer = "I'm Brasaland's website assistant — ask about our menu."
    final, reason = enforce_redirect_suffix(answer, "en")
    assert final == answer
    assert reason == "domain_redirect:already_present"


@pytest.mark.parametrize(
    ("state", "language", "needle"),
    [
        ({"failure_type": "security"}, "en", "operating rules"),
        ({"guardrail_reason": "staff_topic"}, "es", "operaciones internas"),
        ({"guardrail_reason": "personal_use:academic"}, "en", "homework"),
    ],
)
def test_resolve_guard_block_message(state: dict, language: str, needle: str) -> None:
    msg = resolve_guard_block_message(state, language=language)  # type: ignore[arg-type]
    assert needle.lower() in msg.lower()
    assert message_must_not_leak_backoffice(msg)
