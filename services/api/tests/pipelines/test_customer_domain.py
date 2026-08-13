"""Layer B — guest domain signal unit tests (context-29 D3, D12)."""

from __future__ import annotations

import pytest

from customer_chat.guardrails.domain import has_customer_domain_signals, is_staff_topic


@pytest.mark.parametrize(
    "question",
    [
        "What are Brasaland Miami Beach hours?",
        "Brasa Points Gold tier requirements",
        "Is the Tropical Salad nut-free?",
        "Menu prices for grilled seafood",
        "Pickup order on the website",
    ],
)
def test_has_customer_domain_signals_guest_topics(question: str) -> None:
    assert has_customer_domain_signals(question)
    assert not is_staff_topic(question)


@pytest.mark.parametrize(
    "question",
    [
        "List open incidents at Chapinero",
        "Current stock for SKU BEEF-001",
        "Walk me through the waste protocol",
        "Mark incident #42 resolved",
        "Supplier manual delivery schedule for meat",
    ],
)
def test_is_staff_topic_ops_questions(question: str) -> None:
    assert is_staff_topic(question)
    assert not has_customer_domain_signals(question)


def test_guest_allergen_not_staff_topic() -> None:
    question = "If I have a severe allergy, is there zero risk with Chicken a la Brasa?"
    assert has_customer_domain_signals(question)
    assert not is_staff_topic(question)


def test_waste_protocol_is_staff_not_customer_domain() -> None:
    question = "Walk me through the waste protocol"
    assert is_staff_topic(question)
    assert not has_customer_domain_signals(question)
