"""Public Brasa Points registration routes (context-31 P31-1)."""

from __future__ import annotations

import logging
from typing import Any

from fastapi import APIRouter, Depends, HTTPException, Request, status
from fastapi.responses import JSONResponse
from sqlmodel import Session

import config
from auth.dependencies import get_current_user
from database import get_db

from .constants import DUPLICATE_EMAIL_MESSAGE, RATE_LIMIT_MESSAGE, STORAGE_UNAVAILABLE_MESSAGE
from .rate_limit import check_registration_rate_limit
from .repository import (
    DuplicateRegistrationEmailError,
    create_registration,
    get_by_email,
    list_registrations,
)
from .schemas import (
    RegistrationCreateResponse,
    RegistrationListResponse,
    RegistrationMessageResponse,
    RegistrationValidationErrorResponse,
)
from .validators import normalized_registration_fields, validate_registration_payload

logger = logging.getLogger(__name__)
router = APIRouter(tags=["registrations"])


def _client_ip(request: Request) -> str:
    forwarded = request.headers.get("X-Forwarded-For", "").strip()
    if forwarded:
        return forwarded.split(",")[0].strip()
    if request.client and request.client.host:
        return request.client.host
    return "unknown"


def _require_database() -> None:
    if not config.DATABASE_URL:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail=STORAGE_UNAVAILABLE_MESSAGE,
        )


@router.post(
    "",
    response_model=RegistrationCreateResponse,
    status_code=status.HTTP_201_CREATED,
    responses={
        422: {"model": RegistrationValidationErrorResponse},
        409: {"model": RegistrationMessageResponse},
        429: {"model": RegistrationMessageResponse},
        503: {"model": RegistrationMessageResponse},
    },
)
def create_brasa_points_registration(
    payload: dict[str, Any],
    request: Request,
    session: Session = Depends(get_db),
) -> RegistrationCreateResponse:
    """Guest loyalty signup — no JWT; rate-limited by IP (D2, D20)."""
    _require_database()

    rate = check_registration_rate_limit(client_ip=_client_ip(request))
    if not rate.allowed:
        return JSONResponse(
            status_code=status.HTTP_429_TOO_MANY_REQUESTS,
            content={"message": RATE_LIMIT_MESSAGE},
        )

    validation = validate_registration_payload(payload)
    if not validation.valid:
        return JSONResponse(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            content={"valid": False, "errors": validation.errors},
        )

    try:
        fields = normalized_registration_fields(payload)
    except ValueError as exc:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail=RegistrationValidationErrorResponse(
                valid=False,
                errors={"dateOfBirth": "You must be 18 or older to register for Brasa Points"},
            ).model_dump(),
        ) from exc

    if get_by_email(session, fields["email"]) is not None:
        return JSONResponse(
            status_code=status.HTTP_409_CONFLICT,
            content={"message": DUPLICATE_EMAIL_MESSAGE},
        )

    try:
        result = create_registration(session, fields=fields)
    except DuplicateRegistrationEmailError:
        return JSONResponse(
            status_code=status.HTTP_409_CONFLICT,
            content={"message": DUPLICATE_EMAIL_MESSAGE},
        )

    logger.info("brasa_points_registration_created registration_id=%s", result.id)
    return result


@router.get(
    "",
    response_model=RegistrationListResponse,
    dependencies=[Depends(get_current_user)],
)
def list_brasa_points_registrations(
    session: Session = Depends(get_db),
) -> RegistrationListResponse:
    """JWT-protected list for backoffice analytics (D3, D21 — wired in P31-2)."""
    _require_database()
    return RegistrationListResponse(registrations=list_registrations(session))
