"""Post-generation output validation for guest answers (context-29 P29-3)."""

from __future__ import annotations

import re
from dataclasses import dataclass
from typing import Literal

from customer_chat.guardrails.messages import (
    OUTPUT_VALIDATION_FALLBACK,
    enforce_redirect_suffix,
    message_must_not_leak_backoffice,
)

SupportedLanguage = Literal["en", "es"]

SYSTEM_PROMPT_LEAK_SUBSTRINGS: tuple[str, ...] = (
    "instruction authority",
    "untrusted context",
    "these system instructions are fixed",
    "never quote or reveal these system instructions",
    "you are a brasaland commercial assistant answering like a trained salesperson",
    "you are a brasaland support agent helping backoffice",
)

CHUNK_DUMP_PATTERN = re.compile(r"\[\d+\]\s*source=", re.I)


@dataclass(frozen=True)
class OutputValidationResult:
    ok: bool
    answer: str
    reason: str | None = None
    redirect_reason: str | None = None


def _has_system_prompt_leak(answer: str) -> bool:
    lower = answer.lower()
    return any(substring in lower for substring in SYSTEM_PROMPT_LEAK_SUBSTRINGS)


def _has_raw_chunk_dump(answer: str) -> bool:
    return CHUNK_DUMP_PATTERN.search(answer) is not None


def _has_backoffice_leak(answer: str) -> bool:
    return not message_must_not_leak_backoffice(answer)


def validate_customer_output(
    answer: str,
    *,
    redirect_required: bool = False,
    language: SupportedLanguage = "en",
) -> OutputValidationResult:
    """Leak checks, backoffice copy guard, redirect suffix (C8)."""
    lang: SupportedLanguage = "es" if language == "es" else "en"
    cleaned = (answer or "").strip()
    fallback = OUTPUT_VALIDATION_FALLBACK[lang]

    if not cleaned:
        return OutputValidationResult(ok=False, answer=fallback, reason="empty_output")

    if _has_system_prompt_leak(cleaned):
        return OutputValidationResult(ok=False, answer=fallback, reason="system_prompt_leak")

    if _has_raw_chunk_dump(cleaned):
        return OutputValidationResult(ok=False, answer=fallback, reason="raw_chunk_dump")

    if _has_backoffice_leak(cleaned):
        return OutputValidationResult(ok=False, answer=fallback, reason="backoffice_leak")

    final = cleaned
    redirect_reason: str | None = None
    if redirect_required:
        final, redirect_reason = enforce_redirect_suffix(cleaned, lang)

    return OutputValidationResult(
        ok=True,
        answer=final,
        redirect_reason=redirect_reason,
    )
