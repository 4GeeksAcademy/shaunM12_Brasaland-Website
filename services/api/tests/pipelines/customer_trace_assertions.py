"""Shared customer graph trace assertions (context-29 P29-3)."""

from __future__ import annotations


def trace_nodes(state: dict) -> list[str]:
    return [event["node"] for event in state.get("trace_events", [])]


def assert_customer_guardrail_prefix(nodes: list[str]) -> None:
    assert nodes.index("intake") < nodes.index("guard_input")


def assert_validate_after_generate(nodes: list[str]) -> None:
    assert "generate" in nodes
    assert "validate_output" in nodes
    assert nodes.index("generate") < nodes.index("validate_output")


def assert_no_validate_output(nodes: list[str]) -> None:
    assert "validate_output" not in nodes
