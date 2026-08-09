"""Guest refusal copy when customer retrieval is empty (context-29 D13)."""

from __future__ import annotations

from customer_chat.guardrails.messages import customer_refusal_message
from data.pipelines.rag import refusal_message


def test_customer_refusal_message_en_matches_guest_copy():
    msg = refusal_message(audience="customer", language="en")
    assert msg == customer_refusal_message("en")
    assert "guest guides" in msg.lower()
    assert "support agent" not in msg.lower()


def test_customer_refusal_message_es_matches_guest_copy():
    msg = refusal_message(audience="customer", language="es")
    assert msg == customer_refusal_message("es")
    assert "guias para clientes" in msg.lower()
    assert "support agent" not in msg.lower()


def test_staff_refusal_message_unchanged_for_knowledge_api():
    msg = refusal_message(audience="staff")
    assert "official knowledge base" in msg.lower()
    assert "support agent" in msg.lower()
