"""Public customer chat HTTP routes (context-29 P29-7, D5, D11)."""

from __future__ import annotations

import logging
import uuid

from fastapi import APIRouter, HTTPException, Request, status

from customer_chat.graph import invoke_customer_agent
from customer_chat.rate_limit import check_customer_chat_rate_limit
from customer_chat.schemas import (
    CustomerChatQueryRequest,
    CustomerChatQueryResponse,
    SupportedLanguage,
)
from knowledge.bootstrap import ensure_repo_root_on_path

logger = logging.getLogger(__name__)
router = APIRouter(tags=["customer-chat"])


def _client_ip(request: Request) -> str:
    forwarded = request.headers.get("X-Forwarded-For", "").strip()
    if forwarded:
        return forwarded.split(",")[0].strip()
    if request.client and request.client.host:
        return request.client.host
    return "unknown"


def _parse_language(raw: str) -> SupportedLanguage:
    language = (raw or "en").strip().lower()
    if language not in ("en", "es"):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="language must be 'en' or 'es'",
        )
    return language  # type: ignore[return-value]


def _parse_session_id(raw: str | None) -> str | None:
    if raw is None:
        return None
    try:
        return str(uuid.UUID(raw.strip(), version=4))
    except ValueError as exc:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="session_id must be a UUID v4",
        ) from exc


@router.post("/query", response_model=CustomerChatQueryResponse)
def customer_chat_query(
    body: CustomerChatQueryRequest,
    request: Request,
) -> CustomerChatQueryResponse:
    """Run the guest chatbot graph — no JWT; rate-limited by IP and session."""
    question = body.question.strip()
    if not question:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="question must not be empty",
        )

    language = _parse_language(body.language)
    session_id = _parse_session_id(body.session_id)

    rate = check_customer_chat_rate_limit(
        client_ip=_client_ip(request),
        session_id=session_id,
    )
    if not rate.allowed:
        raise HTTPException(
            status_code=status.HTTP_429_TOO_MANY_REQUESTS,
            detail="Too many customer chat requests. Please wait a moment and try again.",
        )

    try:
        ensure_repo_root_on_path()
        state = invoke_customer_agent(
            question,
            language=language,
        )
    except ValueError as exc:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=str(exc),
        ) from exc
    except Exception:
        logger.exception("customer chat query failed")
        raise HTTPException(
            status_code=status.HTTP_502_BAD_GATEWAY,
            detail="Website assistant failed to answer. Try again shortly.",
        ) from None

    logger.info(
        "customer chat query route=%s language=%s trace=%s",
        state.get("route"),
        language,
        state.get("trace_events"),
    )
    return CustomerChatQueryResponse(answer=state["answer"])
