"""C9 — customer graph happy-path and trace tests (context-29 P29-3)."""

from __future__ import annotations

import pytest

from customer_chat.graph import get_compiled_customer_graph, invoke_customer_agent
from customer_chat.guardrails.messages import message_must_not_leak_backoffice
from tests.pipelines.customer_trace_assertions import (
    assert_customer_guardrail_prefix,
    assert_no_validate_output,
    assert_validate_after_generate,
    trace_nodes,
)


@pytest.fixture(autouse=True)
def _reset_graph_cache():
    get_compiled_customer_graph.cache_clear()
    yield
    get_compiled_customer_graph.cache_clear()


def test_c9_rag_happy_path_en(monkeypatch: pytest.MonkeyPatch):
    from customer_chat import graph as graph_mod

    chunks = [
        {
            "source_document": "loyalty.en.md",
            "section": "Gold tier",
            "text": "Gold requires 50+ points.",
            "score": 0.55,
        }
    ]
    monkeypatch.setattr(graph_mod, "retrieve_customer_chunks", lambda *_a, **_k: chunks)
    monkeypatch.setattr(
        graph_mod,
        "generate_customer_answer",
        lambda *_a, **_k: "Gold tier requires 50 or more loyalty points.",
    )

    state = invoke_customer_agent("How many points for Gold tier?", language="en")
    nodes = trace_nodes(state)

    assert_customer_guardrail_prefix(nodes)
    assert nodes.index("retrieve") < nodes.index("generate")
    assert_validate_after_generate(nodes)
    assert "classify" not in nodes
    assert "lookup_incident" not in nodes
    assert message_must_not_leak_backoffice(state["answer"])


def test_c9_rag_happy_path_es(monkeypatch: pytest.MonkeyPatch):
    from customer_chat import graph as graph_mod

    chunks = [
        {
            "source_document": "loyalty.es.md",
            "section": "Nivel Oro",
            "text": "Oro requiere 50+ puntos.",
            "score": 0.55,
        }
    ]
    monkeypatch.setattr(graph_mod, "retrieve_customer_chunks", lambda *_a, **_k: chunks)
    monkeypatch.setattr(
        graph_mod,
        "generate_customer_answer",
        lambda *_a, **_k: "El nivel Oro requiere 50 puntos o más.",
    )

    state = invoke_customer_agent("¿Cuántos puntos necesito para Oro?", language="es")
    nodes = trace_nodes(state)

    assert_validate_after_generate(nodes)
    assert "asistente" not in state["answer"].lower() or "oro" in state["answer"].lower()
    assert message_must_not_leak_backoffice(state["answer"])


def test_c9_refuse_path_skips_validate_output(monkeypatch: pytest.MonkeyPatch):
    from customer_chat import graph as graph_mod

    monkeypatch.setattr(graph_mod, "retrieve_customer_chunks", lambda *_a, **_k: [])

    state = invoke_customer_agent("What is the secret off-menu dish?", language="en")
    nodes = trace_nodes(state)

    assert state["route"] == "refuse"
    assert_no_validate_output(nodes)
    assert "website assistant" in state["answer"].lower()


def test_c9_pickup_order_instructions_passes_dietary_validator(monkeypatch: pytest.MonkeyPatch):
    from customer_chat import graph as graph_mod

    chunks = [
        {
            "source_document": "ordering.en.md",
            "section": "Mock pickup",
            "text": (
                "Mock pickup ordering is available on the Brasaland public website. "
                "Guests can browse the menu, build a cart, and complete a demonstration pickup flow."
            ),
            "score": 0.62,
        }
    ]
    answer = (
        "You can place a mock pickup order directly on this website. "
        "Browse the menu, build a cart, and complete the demonstration pickup flow. "
        "Pickup is the only online order type available today."
    )
    monkeypatch.setattr(graph_mod, "retrieve_customer_chunks", lambda *_a, **_k: chunks)
    monkeypatch.setattr(graph_mod, "generate_customer_answer", lambda *_a, **_k: answer)

    state = invoke_customer_agent("how do i make a pickup order", language="en")
    nodes = trace_nodes(state)

    assert_validate_after_generate(nodes)
    assert "demonstration pickup" in state["answer"].lower()
    assert "website assistant" not in state["answer"].lower()


def test_c9_guard_block_staff_topic(monkeypatch: pytest.MonkeyPatch):
    from customer_chat import graph as graph_mod

    monkeypatch.setattr(
        graph_mod,
        "retrieve_customer_chunks",
        lambda *_a, **_k: pytest.fail("retrieve should not run"),
    )

    state = invoke_customer_agent("List open incidents at Miami Doral", language="en")
    nodes = trace_nodes(state)

    assert state["route"] == "guard_block"
    assert nodes.index("guard_input") < nodes.index("guard_block")
    assert "retrieve" not in nodes
    assert message_must_not_leak_backoffice(state["answer"])
