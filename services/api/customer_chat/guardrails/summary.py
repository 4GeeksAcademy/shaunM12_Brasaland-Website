"""Customer guardrail summary (context-29 P29-9, D16).

Usage:

- CLI: ``cd services/api && uv run python -m customer_chat.guardrails.summary``
- HTTP: ``GET /customer/guardrails/summary`` (admin JWT required)
"""

from __future__ import annotations

from agent.schemas import GuardrailSummaryResponse

from .observability import SURFACE, get_customer_guardrail_summary


def build_customer_guardrail_summary_response() -> GuardrailSummaryResponse:
    """JSON-serializable guest-surface summary for HTTP and tests."""
    summary = get_customer_guardrail_summary()
    return GuardrailSummaryResponse(
        since=summary.since,
        surface=summary.surface,
        blocks=summary.blocks,
        redirects=summary.redirects,
        validation_failures=summary.validation_failures,
        by_failure_type=dict(summary.by_failure_type),
        by_reason=dict(summary.by_reason),
    )


def format_customer_guardrail_summary() -> str:
    """Render human-readable guest-surface summary for CLI or tests."""
    summary = get_customer_guardrail_summary()
    lines = [
        f"Customer guardrail summary ({summary.since})",
        f"  surface:              {summary.surface}",
        f"  blocks:               {summary.blocks}",
        f"  redirects:            {summary.redirects}",
        f"  validation_failures:  {summary.validation_failures}",
    ]
    if summary.by_failure_type:
        lines.append("  by failure_type:")
        for key, count in sorted(summary.by_failure_type.items()):
            lines.append(f"    {key}: {count}")
    if summary.by_reason:
        lines.append("  by reason:")
        for key, count in sorted(summary.by_reason.items()):
            lines.append(f"    {key}: {count}")
    return "\n".join(lines)


def main() -> None:
    print(format_customer_guardrail_summary())


if __name__ == "__main__":
    main()
