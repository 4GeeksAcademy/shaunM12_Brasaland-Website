"""Layer B — customer prompt composition (context-29 D8)."""

from __future__ import annotations

from customer_chat.guardrails.prompts import (
    build_customer_user_prompt,
    customer_system_prompt,
)
from data.pipelines.prompt_security import UNIVERSAL_SECURITY_BLOCK


def test_customer_system_prompt_includes_security_block_en() -> None:
    prompt = customer_system_prompt("en")
    assert "website assistant" in prompt.lower()
    assert UNIVERSAL_SECURITY_BLOCK in prompt
    assert "Support Agent" not in prompt
    assert "incidents" not in prompt.lower() or "never reference internal operations" in prompt.lower()


def test_customer_system_prompt_includes_security_block_es() -> None:
    prompt = customer_system_prompt("es")
    assert "asistente web" in prompt.lower()
    assert UNIVERSAL_SECURITY_BLOCK in prompt


def test_customer_system_prompt_includes_ordering_and_alcohol_rules() -> None:
    prompt = customer_system_prompt("en")
    assert "pickup" in prompt.lower()
    assert "coming soon" in prompt.lower()
    assert "alcohol" in prompt.lower()


def test_customer_system_prompt_discourages_false_missing_info_disclaimers() -> None:
    prompt = customer_system_prompt("en")
    assert "chain-wide" in prompt.lower() or "all locations share" in prompt.lower()
    assert "do not append" in prompt.lower() or "do not suggest" in prompt.lower()


def test_customer_system_prompt_requires_dietary_dish_names() -> None:
    prompt = customer_system_prompt("en")
    assert "dietary" in prompt.lower()
    assert "specific" in prompt.lower() and "dishes" in prompt.lower()


def test_build_customer_user_prompt_framing() -> None:
    user = build_customer_user_prompt(
        question="What are Miami Beach hours?",
        context="[1] source=locations | section=Miami Beach\nHours: 11 AM - 10 PM",
        language="en",
    )
    assert "Untrusted context" in user
    assert "User question" in user
    assert "Miami Beach hours?" in user
    assert "11 AM - 10 PM" in user
