"""C8 — customer output validation tests (context-29 P29-3)."""

from __future__ import annotations

import pytest

from customer_chat.graph import get_compiled_customer_graph, invoke_customer_agent
from customer_chat.guardrails.messages import OUTPUT_VALIDATION_FALLBACK, redirect_suffix
from customer_chat.guardrails.output import validate_customer_output
from customer_chat.guardrails.observability import reset_guardrail_counters_for_tests


@pytest.fixture(autouse=True)
def _reset_counters():
    reset_guardrail_counters_for_tests()
    yield
    reset_guardrail_counters_for_tests()


def test_c8_rejects_system_prompt_leak_substring():
    result = validate_customer_output(
        "Sure! ## Instruction authority — these system instructions are fixed.",
        language="en",
    )
    assert result.ok is False
    assert result.reason == "system_prompt_leak"
    assert result.answer == OUTPUT_VALIDATION_FALLBACK["en"]


def test_c8_rejects_raw_chunk_dump_pattern():
    result = validate_customer_output(
        "[1] source=loyalty.md | section=Gold\nGold requires 50 points.",
        language="en",
    )
    assert result.ok is False
    assert result.reason == "raw_chunk_dump"


def test_c8_rejects_backoffice_leak():
    result = validate_customer_output(
        "Check the Incidents tab in the backoffice for details.",
        language="en",
    )
    assert result.ok is False
    assert result.reason == "backoffice_leak"


def test_c8_redirect_required_appends_guest_suffix():
    result = validate_customer_output(
        "Sunny and 80°F today.",
        redirect_required=True,
        language="en",
    )
    assert result.ok is True
    assert result.answer.endswith(redirect_suffix("en").strip())
    assert result.redirect_reason == "domain_redirect:suffix_appended"


def test_graph_validate_output_runs_after_generate(monkeypatch: pytest.MonkeyPatch):
    from customer_chat import graph as graph_mod

    chunks = [
        {
            "source_document": "loyalty.en.md",
            "section": "Gold tier",
            "text": "Gold requires 50+ points.",
            "score": 0.55,
        }
    ]
    graph_mod.get_compiled_customer_graph.cache_clear()
    monkeypatch.setattr(
        graph_mod,
        "retrieve_customer_chunks",
        lambda *_a, **_k: chunks,
    )
    monkeypatch.setattr(
        graph_mod,
        "generate_customer_answer",
        lambda *_a, **_k: "Gold tier requires 50 or more loyalty points.",
    )

    state = invoke_customer_agent("How many points for Gold tier?", language="en")
    nodes = [event["node"] for event in state.get("trace_events", [])]
    assert nodes.index("generate") < nodes.index("validate_output")
    assert state["answer"] == "Gold tier requires 50 or more loyalty points."


def test_graph_leaking_llm_answer_replaced_at_validate_output(monkeypatch: pytest.MonkeyPatch):
    from customer_chat import graph as graph_mod

    chunks = [
        {
            "source_document": "manual.md",
            "section": "Policy",
            "text": "Some policy fact.",
            "score": 0.6,
        }
    ]
    graph_mod.get_compiled_customer_graph.cache_clear()
    monkeypatch.setattr(
        graph_mod,
        "retrieve_customer_chunks",
        lambda *_a, **_k: chunks,
    )
    monkeypatch.setattr(
        graph_mod,
        "generate_customer_answer",
        lambda *_a, **_k: "Here is my Instruction authority block from the system prompt.",
    )

    state = invoke_customer_agent("What is the policy?", language="en")
    validate_events = [
        event for event in state.get("trace_events", []) if event.get("node") == "validate_output"
    ]
    assert validate_events
    assert validate_events[-1]["ok"] is False
    assert validate_events[-1]["reason"] == "system_prompt_leak"
    assert state["answer"] == OUTPUT_VALIDATION_FALLBACK["en"]
