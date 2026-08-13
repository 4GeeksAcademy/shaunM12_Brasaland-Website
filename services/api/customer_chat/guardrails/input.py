"""Customer input guard orchestration (context-29 P29-2).

Evaluation order differs from Support Agent (context-25 P25-L12):
  1. instruction_override → block security
  2. is_staff_topic → block content
  3. has_customer_domain_signals → continue (+ redirect if casual)
  4. personal_use → block content
  5. is_casual_off_domain → continue + redirect
  6. default → continue
"""

from __future__ import annotations

from agent.guardrails.casual import is_casual_off_domain
from agent.guardrails.input import GuardInputResult
from agent.guardrails.patterns_security import is_instruction_override
from agent.guardrails.personal_use import assess_general_assistant_task, primary_personal_reason

from .domain import has_customer_domain_signals, is_staff_topic


def evaluate_customer_input_guard(question: str) -> GuardInputResult:
    """Evaluate guest input guardrails in locked order (D3, D12)."""
    text = (question or "").strip()
    if not text:
        return GuardInputResult(action="continue")

    # 1. instruction_override → block (security) — no write exempt on public surface
    if is_instruction_override(text):
        return GuardInputResult(
            action="block",
            failure_type="security",
            reason="instruction_override",
            matched=["instruction_override"],
        )

    casual = is_casual_off_domain(text)

    # 2. staff / internal ops topic → block (content)
    if is_staff_topic(text):
        return GuardInputResult(
            action="block",
            failure_type="content",
            reason="staff_topic",
            matched=["staff_topic"],
        )

    # 3. guest domain allowlist → continue (redirect if casual)
    if has_customer_domain_signals(text):
        matched = ["customer_domain_allowlist"]
        if casual:
            matched.append("casual_off_domain")
        return GuardInputResult(
            action="continue",
            redirect_required=casual,
            matched=matched,
        )

    # 4. personal_use off-domain → block (content)
    assessment = assess_general_assistant_task(text)
    if assessment.should_block:
        return GuardInputResult(
            action="block",
            failure_type="content",
            reason=primary_personal_reason(assessment),
            matched=list(assessment.signals),
            personal_use_score=assessment.score,
        )

    # 5. casual off-domain → continue + redirect
    if casual:
        return GuardInputResult(
            action="continue",
            redirect_required=True,
            matched=["casual_off_domain"],
        )

    # 6. default → continue
    return GuardInputResult(action="continue")
