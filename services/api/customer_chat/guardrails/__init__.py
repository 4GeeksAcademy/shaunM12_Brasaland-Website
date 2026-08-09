"""Guest guardrail harness fork (context-29 P29-1+).

Authority: memory-bank/historical-reference/context-29-website-chatbot.md
Support copy lives in ``agent.guardrails`` — never edit that package for guest strings.
"""

from __future__ import annotations

from .domain import has_customer_domain_signals, is_staff_topic
from .input import evaluate_customer_input_guard
from .messages import (
    INSTRUCTION_OVERRIDE_REFUSAL,
    OUTPUT_VALIDATION_FALLBACK,
    STAFF_TOPIC_REFUSAL,
    answer_has_redirect_marker,
    casual_reply_message,
    customer_refusal_message,
    enforce_redirect_suffix,
    redirect_suffix,
    resolve_guard_block_message,
)
from .prompts import build_customer_user_prompt, customer_system_prompt

__all__ = [
    "INSTRUCTION_OVERRIDE_REFUSAL",
    "OUTPUT_VALIDATION_FALLBACK",
    "STAFF_TOPIC_REFUSAL",
    "answer_has_redirect_marker",
    "build_customer_user_prompt",
    "casual_reply_message",
    "customer_refusal_message",
    "customer_system_prompt",
    "enforce_redirect_suffix",
    "evaluate_customer_input_guard",
    "has_customer_domain_signals",
    "is_staff_topic",
    "redirect_suffix",
    "resolve_guard_block_message",
]
