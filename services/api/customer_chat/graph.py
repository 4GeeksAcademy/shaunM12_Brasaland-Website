"""Guest website chatbot LangGraph — thin RAG-only path (context-29 D9)."""

from __future__ import annotations

import logging
import os
from functools import lru_cache
from typing import Any, Literal

from langgraph.graph import END, START, StateGraph

from knowledge.bootstrap import ensure_repo_root_on_path

from customer_chat.fallbacks import resolve_customer_fallback_message
from customer_chat.generation import generate_customer_answer
from customer_chat.guardrails.dietary_output import (
    dietary_validation_fallback,
    validate_dietary_output,
)
from customer_chat.guardrails.input import evaluate_customer_input_guard
from customer_chat.guardrails.messages import (
    casual_reply_message,
    customer_refusal_message,
    resolve_guard_block_message,
)
from customer_chat.guardrails.observability import record_customer_guardrail_event
from customer_chat.guardrails.output import validate_customer_output
from agent.guardrails.sanitize import has_usable_sanitized_text, sanitize_rag_context
from customer_chat.rag import assemble_customer_context, retrieve_customer_chunks
from customer_chat.state import CustomerState, SupportedLanguage, initial_customer_state

logger = logging.getLogger(__name__)

RouteAfterIntake = Literal["error", "guard_input"]
RouteAfterGuardInput = Literal["guard_block", "retrieve"]
RouteAfterRetrieve = Literal["refuse", "generate", "fallback", "casual_reply"]
RouteAfterGenerate = Literal["validate_output", "fallback"]

_EMPTY_QUESTION_ANSWER = {
    "en": (
        "Please enter a question so Brasaland's website assistant can help with our menu, "
        "locations, Brasa Points, or pickup ordering."
    ),
    "es": (
        "Por favor escribe una pregunta para que el asistente web de Brasaland pueda ayudarte "
        "con el menu, ubicaciones, Brasa Points o pedidos para recoger."
    ),
}


def _trace(node: str, **fields: Any) -> list[dict[str, Any]]:
    return [{"node": node, **fields}]


def _default_min_score() -> float:
    raw = os.getenv("RAG_MIN_SCORE", "").strip()
    if not raw:
        return 0.30
    return float(raw)


def _lang(state: CustomerState) -> SupportedLanguage:
    return "es" if state.get("language") == "es" else "en"


def intake_node(state: CustomerState) -> dict[str, Any]:
    question = (state.get("question") or "").strip()
    language = _lang(state)
    if not question:
        return {
            "route": "error",
            "error": "empty question",
            "answer": _EMPTY_QUESTION_ANSWER[language],
            "trace_events": _trace("intake", valid=False),
        }
    return {
        "question": question,
        "language": language,
        "trace_events": _trace("intake", valid=True, language=language),
    }


def guard_input_node(state: CustomerState) -> dict[str, Any]:
    result = evaluate_customer_input_guard(state["question"])
    trace: dict[str, Any] = {
        "node": "guard_input",
        "action": "block" if result.action == "block" else "continue",
    }
    if result.failure_type:
        trace["failure_type"] = result.failure_type
    if result.reason:
        trace["reason"] = result.reason
    if result.personal_use_score is not None:
        trace["personal_use_score"] = result.personal_use_score
    if result.matched:
        trace["matched"] = result.matched

    updates: dict[str, Any] = {
        "redirect_required": result.redirect_required,
        "trace_events": [trace],
    }
    if result.action == "block":
        updates["route"] = "guard_block"
        updates["failure_type"] = result.failure_type
        updates["guardrail_reason"] = result.reason
        updates["personal_use_score"] = result.personal_use_score
    return updates


def guard_block_node(state: CustomerState) -> dict[str, Any]:
    language = _lang(state)
    answer = resolve_guard_block_message(state, language=language)
    record_customer_guardrail_event(
        action="block",
        failure_type=state.get("failure_type"),
        reason=state.get("guardrail_reason"),
        question=state.get("question"),
    )
    trace: dict[str, Any] = {
        "node": "guard_block",
        "action": "block",
        "failure_type": state.get("failure_type"),
        "reason": state.get("guardrail_reason"),
    }
    if state.get("personal_use_score") is not None:
        trace["personal_use_score"] = state.get("personal_use_score")
    return {
        "answer": answer,
        "route": "guard_block",
        "trace_events": [trace],
    }


def casual_reply_node(state: CustomerState) -> dict[str, Any]:
    language = _lang(state)
    record_customer_guardrail_event(
        action="redirect",
        failure_type="content",
        reason="domain_redirect:casual_reply",
        question=state.get("question"),
    )
    return {
        "answer": casual_reply_message(language),
        "route": "casual_reply",
        "trace_events": [
            {
                "node": "casual_reply",
                "action": "redirect",
                "failure_type": "content",
                "reason": "domain_redirect:casual_reply",
            }
        ],
    }


def retrieve_node(state: CustomerState) -> dict[str, Any]:
    ensure_repo_root_on_path()
    language = _lang(state)
    min_score = _default_min_score()
    chunks = retrieve_customer_chunks(state["question"], language=language, min_score=min_score)
    raw_context = assemble_customer_context(chunks) if chunks else ""
    context_text = sanitize_rag_context(raw_context) if raw_context else ""
    trace_fields: dict[str, Any] = {
        "chunk_count": len(chunks),
        "min_score": min_score,
        "language": language,
        "collection": "customer",
    }
    if chunks and not has_usable_sanitized_text(context_text):
        trace_fields["sanitize_empty"] = True
        return {
            "chunks": chunks,
            "context_text": "",
            "fallback_reason": "empty_context_after_sanitize",
            "trace_events": _trace("retrieve", **trace_fields),
        }
    return {
        "chunks": chunks,
        "context_text": context_text,
        "trace_events": _trace("retrieve", **trace_fields),
    }


def _is_generation_provider_error(exc: BaseException) -> bool:
    try:
        from openai import APIConnectionError, APIStatusError, PermissionDeniedError, RateLimitError
    except ImportError:
        return False
    return isinstance(
        exc,
        (PermissionDeniedError, APIStatusError, APIConnectionError, RateLimitError),
    )


def generate_node(state: CustomerState) -> dict[str, Any]:
    language = _lang(state)
    rag_context = state.get("context_text") or ""
    if not has_usable_sanitized_text(rag_context):
        message, reason = resolve_customer_fallback_message(
            {**state, "fallback_reason": "empty_context_after_sanitize"},
            language=language,
        )
        return {
            "answer": message,
            "route": "fallback",
            "fallback_reason": reason,
            "trace_events": _trace("generate", grounded=False, reason=reason),
        }

    try:
        answer = generate_customer_answer(
            state["question"],
            rag_context,
            language=language,
        )
    except Exception as exc:
        if _is_generation_provider_error(exc):
            logger.warning("customer generation LLM call failed: %s", exc)
            message, reason = resolve_customer_fallback_message(
                {**state, "fallback_reason": "generation_provider_error"},
                language=language,
            )
            return {
                "answer": message,
                "route": "fallback",
                "fallback_reason": reason,
                "trace_events": _trace("generate", grounded=False, reason=reason),
            }
        raise

    return {
        "answer": answer,
        "route": "generate",
        "trace_events": _trace("generate", grounded=True, language=language),
    }


def validate_output_node(state: CustomerState) -> dict[str, Any]:
    language = _lang(state)
    result = validate_customer_output(
        state.get("answer") or "",
        redirect_required=bool(state.get("redirect_required")),
        language=language,
    )
    trace: dict[str, Any] = {
        "node": "validate_output",
        "ok": result.ok,
    }
    answer = result.answer

    if not result.ok:
        trace["failure_type"] = "structural"
        trace["reason"] = result.reason
        trace["action"] = "validation_failure"
        record_customer_guardrail_event(
            action="validation_failure",
            failure_type="structural",
            reason=result.reason,
            question=state.get("question"),
        )
    elif result.redirect_reason:
        trace["failure_type"] = "content"
        trace["reason"] = result.redirect_reason
        trace["action"] = "redirect"
        record_customer_guardrail_event(
            action="redirect",
            failure_type="content",
            reason=result.redirect_reason,
            question=state.get("question"),
        )

    if result.ok:
        dietary = validate_dietary_output(
            answer,
            context_text=state.get("context_text") or "",
            language=language,
        )
        if not dietary.ok:
            answer = dietary_validation_fallback(language)
            trace["ok"] = False
            trace["failure_type"] = "dietary"
            trace["reason"] = dietary.reason
            trace["action"] = "validation_failure"
            record_customer_guardrail_event(
                action="validation_failure",
                failure_type="dietary",
                reason=dietary.reason,
                question=state.get("question"),
            )

    return {
        "answer": answer,
        "route": state.get("route") or "generate",
        "trace_events": [trace],
    }


def refuse_node(state: CustomerState) -> dict[str, Any]:
    language = _lang(state)
    return {
        "answer": customer_refusal_message(language),
        "route": "refuse",
        "trace_events": _trace("refuse", reason="empty_retrieval", language=language),
    }


def fallback_node(state: CustomerState) -> dict[str, Any]:
    language = _lang(state)
    message, reason = resolve_customer_fallback_message(state, language=language)
    return {
        "answer": message,
        "route": "fallback",
        "trace_events": _trace("fallback", reason=reason),
    }


def error_node(state: CustomerState) -> dict[str, Any]:
    language = _lang(state)
    return {
        "answer": state.get("answer") or _EMPTY_QUESTION_ANSWER[language],
        "route": "error",
        "error": state.get("error") or "empty question",
        "trace_events": _trace("error", reason=state.get("error") or "empty question"),
    }


def route_after_intake(state: CustomerState) -> RouteAfterIntake:
    if state.get("route") == "error":
        return "error"
    return "guard_input"


def route_after_guard_input(state: CustomerState) -> RouteAfterGuardInput:
    if state.get("route") == "guard_block":
        return "guard_block"
    return "retrieve"


def route_after_generate(state: CustomerState) -> RouteAfterGenerate:
    if state.get("route") == "fallback":
        return "fallback"
    return "validate_output"


def route_after_retrieve(state: CustomerState) -> RouteAfterRetrieve:
    if state.get("fallback_reason") == "empty_context_after_sanitize":
        return "fallback"

    chunks = state.get("chunks") or []
    context_text = (state.get("context_text") or "").strip()

    if state.get("redirect_required") and not chunks:
        return "casual_reply"
    if context_text:
        return "generate"
    return "refuse"


def build_customer_graph() -> StateGraph:
    """Construct the uncompiled guest chatbot graph."""
    builder: StateGraph = StateGraph(CustomerState)
    builder.add_node("intake", intake_node)
    builder.add_node("guard_input", guard_input_node)
    builder.add_node("guard_block", guard_block_node)
    builder.add_node("retrieve", retrieve_node)
    builder.add_node("generate", generate_node)
    builder.add_node("validate_output", validate_output_node)
    builder.add_node("refuse", refuse_node)
    builder.add_node("fallback", fallback_node)
    builder.add_node("casual_reply", casual_reply_node)
    builder.add_node("error", error_node)

    builder.add_edge(START, "intake")
    builder.add_conditional_edges(
        "intake",
        route_after_intake,
        {"error": "error", "guard_input": "guard_input"},
    )
    builder.add_conditional_edges(
        "guard_input",
        route_after_guard_input,
        {"guard_block": "guard_block", "retrieve": "retrieve"},
    )
    builder.add_edge("guard_block", END)
    builder.add_conditional_edges(
        "retrieve",
        route_after_retrieve,
        {
            "refuse": "refuse",
            "generate": "generate",
            "fallback": "fallback",
            "casual_reply": "casual_reply",
        },
    )
    builder.add_conditional_edges(
        "generate",
        route_after_generate,
        {"validate_output": "validate_output", "fallback": "fallback"},
    )
    builder.add_edge("validate_output", END)
    builder.add_edge("refuse", END)
    builder.add_edge("fallback", END)
    builder.add_edge("casual_reply", END)
    builder.add_edge("error", END)
    return builder


@lru_cache(maxsize=1)
def get_compiled_customer_graph():
    return build_customer_graph().compile()


def invoke_customer_agent(
    question: str,
    *,
    language: SupportedLanguage = "en",
) -> CustomerState:
    """Run the guest chatbot graph synchronously and return final state."""
    graph = get_compiled_customer_graph()
    return graph.invoke(initial_customer_state(question, language=language))
