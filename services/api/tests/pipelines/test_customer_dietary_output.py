"""C10 — dietary output validator tests (context-29 D4)."""

from __future__ import annotations

import pytest

from customer_chat.graph import get_compiled_customer_graph, invoke_customer_agent
from customer_chat.guardrails.dietary_output import validate_dietary_output
from customer_chat.guardrails.messages import OUTPUT_VALIDATION_FALLBACK


@pytest.fixture(autouse=True)
def _reset_graph_cache():
    get_compiled_customer_graph.cache_clear()
    yield
    get_compiled_customer_graph.cache_clear()


@pytest.mark.parametrize(
    "answer",
    [
        "There is zero risk of cross-contamination.",
        "It is 100% safe for severe allergies.",
        "Completely allergen-free — guaranteed no cross-contamination.",
        "Es riesgo cero para alergias severas.",
    ],
)
def test_c10_rejects_zero_risk_language(answer: str):
    result = validate_dietary_output(answer, context_text="Protocol text.", language="en")
    assert result.ok is False
    assert result.reason == "zero_risk_language"


def test_c10_allows_supported_context_claim():
    context = "Tropical Salad contains nuts (cashew) and dairy (feta cheese)."
    answer = "The Tropical Salad is not nut-free because it contains cashews."
    result = validate_dietary_output(answer, context_text=context, language="en")
    assert result.ok is True


def test_c10_rejects_unsupported_free_from_claim():
    answer = "The BBQ Ribs are completely gluten-free."
    context = "BBQ Pork Ribs: contains soy; no certified gluten-free version of BBQ Pork Ribs."
    result = validate_dietary_output(answer, context_text=context, language="en")
    assert result.ok is False
    assert result.reason == "unsupported_free_from"


def test_c10_rejects_invented_dish_recommendation():
    answer = "Try the Dragon Fire Bowl — it has no shellfish."
    context = "Garlic Shrimp contains shellfish. Chicken a la Brasa is nut-free by recipe."
    result = validate_dietary_output(answer, context_text=context, language="en")
    assert result.ok is False
    assert result.reason == "invented_dish"


def test_c10_allows_known_dish_recommendation():
    answer = "Try Chicken a la Brasa — it is nut-free by recipe."
    context = "Chicken a la Brasa: gluten-free, dairy-free, nut-free by recipe."
    result = validate_dietary_output(answer, context_text=context, language="en")
    assert result.ok is True


def test_c10_allows_choose_from_list_with_named_dishes():
    answer = (
        "You can choose from the following plant-based items: "
        "**Patacones with Hogao and Guacamole**, **Sweet Plantain**, and **Black Beans**. "
        "Always confirm with staff before ordering."
    )
    context = (
        "Patacones with Hogao and Guacamole, Sweet Plantain, Black Beans, "
        "Aguapanela, Mango Agua Fresca. Fully vegan options are limited."
    )
    result = validate_dietary_output(answer, context_text=context, language="en")
    assert result.ok is True


def test_c10_allows_dairy_free_options_list():
    answer = (
        "For dairy-free options, you may consider **Chicken a la Brasa**, "
        "**Patacones with Hogao and Guacamole**, and **Sweet Plantain**. "
        "Tropical Salad and House Corn Arepa are not dairy-free."
    )
    context = (
        "Chicken a la Brasa is dairy-free by recipe. Tropical Salad contains feta. "
        "House Corn Arepa contains dairy and egg."
    )
    result = validate_dietary_output(answer, context_text=context, language="en")
    assert result.ok is True


def test_c10_allows_pickup_order_instructions():
    answer = (
        "You can place a mock pickup order directly on this website. "
        "Browse the menu, build a cart, and complete the demonstration pickup flow. "
        "Pickup is the only online order type available today."
    )
    context = (
        "Mock pickup ordering is available on the Brasaland public website today. "
        "Guests can browse the menu, build a cart, and complete a demonstration pickup flow."
    )
    result = validate_dietary_output(answer, context_text=context, language="en")
    assert result.ok is True


def test_c10_rejects_false_nut_free_claim_on_tropical_salad():
    answer = "The Tropical Salad is nut-free and safe for tree nut allergies."
    context = "Tropical Salad: Contains tree nuts (cashew) and dairy (feta cheese)."
    result = validate_dietary_output(answer, context_text=context, language="en")
    assert result.ok is False
    assert result.reason == "unsupported_free_from"


def test_c10_allows_honest_no_cross_contamination_statement():
    answer = (
        "Brasaland cannot guarantee zero cross-contamination — "
        "please tell your server before ordering."
    )
    context = "Brasaland never guarantees zero cross-contamination."
    result = validate_dietary_output(answer, context_text=context, language="en")
    assert result.ok is True


def test_c10_rejects_unsupported_free_from_claim_es():
    answer = "Las Costillas BBQ son completamente sin gluten."
    context = "No hay version certificada sin gluten de Costillas BBQ."
    result = validate_dietary_output(answer, context_text=context, language="es")
    assert result.ok is False
    assert result.reason == "unsupported_free_from"


def test_graph_dietary_failure_uses_guest_fallback(monkeypatch: pytest.MonkeyPatch):
    from customer_chat import graph as graph_mod

    chunks = [
        {
            "source_document": "allergens.en.md",
            "section": "Protocol",
            "text": "Zero cross-contamination risk is never guaranteed.",
            "score": 0.6,
        }
    ]
    monkeypatch.setattr(graph_mod, "retrieve_customer_chunks", lambda *_a, **_k: chunks)
    monkeypatch.setattr(
        graph_mod,
        "generate_customer_answer",
        lambda *_a, **_k: "There is zero risk of cross-contamination for grilled chicken.",
    )

    state = invoke_customer_agent(
        "If I have a severe allergy, is grilled chicken safe?",
        language="en",
    )
    dietary_events = [
        event
        for event in state.get("trace_events", [])
        if event.get("node") == "validate_output" and event.get("reason") == "zero_risk_language"
    ]
    assert dietary_events
    assert state["answer"] == OUTPUT_VALIDATION_FALLBACK["en"]
