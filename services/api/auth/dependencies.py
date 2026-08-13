"""Authentication dependencies: bearer extraction + current-user resolution."""

from __future__ import annotations

from fastapi import Depends, HTTPException, status
from fastapi.security import OAuth2PasswordBearer

from users.models import UserResponse
from users.repository import get_user_record
from .security import JWTError, decode_access_token

oauth2_scheme = OAuth2PasswordBearer(tokenUrl="auth/login")
oauth2_scheme_optional = OAuth2PasswordBearer(tokenUrl="auth/login", auto_error=False)

_credentials_exception = HTTPException(
    status_code=status.HTTP_401_UNAUTHORIZED,
    detail="Could not validate credentials",
    headers={"WWW-Authenticate": "Bearer"},
)


def get_current_user(token: str = Depends(oauth2_scheme)) -> UserResponse:
    try:
        payload = decode_access_token(token)
        # Reject typed tokens (e.g. password-reset JWTs): they are signed with the
        # same secret but must never be usable as an access/bearer token.
        if payload.get("type") is not None:
            raise _credentials_exception
        subject = payload.get("sub")
        if subject is None:
            raise _credentials_exception
        user_id = int(subject)
    except (JWTError, ValueError):
        raise _credentials_exception

    user = get_user_record(user_id)
    if user is None:
        raise _credentials_exception
    if not user.is_active:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Inactive user",
            headers={"WWW-Authenticate": "Bearer"},
        )
    return UserResponse.model_validate(user.model_dump())


def get_optional_current_user(
    token: str | None = Depends(oauth2_scheme_optional),
) -> UserResponse | None:
    """Return the authenticated user when a bearer token is present; otherwise None."""
    if token is None:
        return None
    try:
        payload = decode_access_token(token)
        if payload.get("type") is not None:
            return None
        subject = payload.get("sub")
        if subject is None:
            return None
        user_id = int(subject)
    except (JWTError, ValueError):
        return None

    user = get_user_record(user_id)
    if user is None or not user.is_active:
        return None
    return UserResponse.model_validate(user.model_dump())


def require_website_report_user(
    current_user: UserResponse | None = Depends(get_optional_current_user),
) -> UserResponse | None:
    """Enforce JWT when TELEMETRY_WEBSITE_REPORT_REQUIRE_AUTH is enabled."""
    from config import TELEMETRY_WEBSITE_REPORT_REQUIRE_AUTH

    if TELEMETRY_WEBSITE_REPORT_REQUIRE_AUTH and current_user is None:
        raise _credentials_exception
    return current_user


def require_admin(
    current_user: UserResponse = Depends(get_current_user),
) -> UserResponse:
    """Dependency that allows only admin users through."""
    if not current_user.is_admin:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Admin privileges required",
        )
    return current_user
