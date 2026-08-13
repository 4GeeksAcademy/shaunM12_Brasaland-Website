"""Admin observability routes for guest guardrails (context-29 P29-9, D16)."""

from __future__ import annotations

from fastapi import APIRouter, Depends

from agent.schemas import GuardrailSummaryResponse
from auth.dependencies import require_admin
from customer_chat.guardrails.summary import build_customer_guardrail_summary_response
from users.models import UserResponse

router = APIRouter(tags=["customer-guardrails"])


@router.get("/summary", response_model=GuardrailSummaryResponse)
def customer_guardrails_summary(
    _: UserResponse = Depends(require_admin),
) -> GuardrailSummaryResponse:
    """Return in-memory guest guardrail counters for the running API process."""
    return build_customer_guardrail_summary_response()
