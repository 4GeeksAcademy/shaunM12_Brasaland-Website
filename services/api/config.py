"""Centralised application settings for the Brasaland API.

Loads environment variables from the repository root ``.env`` (if present) and
exposes the JWT/auth configuration used by the authentication layer.

Fails closed: importing this module raises if ``JWT_SECRET_KEY`` is missing, so
the API can never run with an insecure hardcoded default secret.
"""

from __future__ import annotations

import os
from pathlib import Path

from dotenv import load_dotenv

# Canonical source is the repository root ``.env``. For portability (docker
# context paths, direct module runs), probe several likely locations and load
# the first existing file. Real environment variables always win.
_CONFIG_DIR = Path(__file__).resolve().parent
_SEARCH_ROOTS = [_CONFIG_DIR]
_SEARCH_ROOTS.extend(_CONFIG_DIR.parents)
for _root in _SEARCH_ROOTS:
    _candidate = _root / ".env"
    if _candidate.exists():
        load_dotenv(_candidate)
        break

JWT_SECRET_KEY = os.getenv("JWT_SECRET_KEY")
if not JWT_SECRET_KEY:
    raise RuntimeError(
        "JWT_SECRET_KEY is not set. Copy .env.example to .env at the repository "
        "root and provide a long random secret. The API refuses to start without "
        "a signing secret."
    )

JWT_ALGORITHM = os.getenv("JWT_ALGORITHM", "HS256")
ACCESS_TOKEN_EXPIRES_MINUTES = int(os.getenv("ACCESS_TOKEN_EXPIRES_MINUTES", "30"))

# Runtime environment. "development" enables dev conveniences — notably the
# console email provider echoing full message bodies (which contain reset and
# verification links/tokens) to stdout. ANY other value is treated as non-dev:
# the console provider then refuses to print tokens/links so secrets never leak
# to logs. Set APP_ENV=production in deployments (and use a real EMAIL_PROVIDER).
APP_ENV = os.getenv("APP_ENV", "development").strip().lower()
IS_DEV = APP_ENV == "development"


def _as_bool(value: str | None, default: bool = False) -> bool:
    if value is None:
        return default
    return value.strip().lower() in {"1", "true", "yes", "on"}


# --- Refresh tokens & auth cookie -------------------------------------------
REFRESH_TOKEN_EXPIRES_DAYS = int(os.getenv("REFRESH_TOKEN_EXPIRES_DAYS", "7"))
REFRESH_COOKIE_NAME = os.getenv("REFRESH_COOKIE_NAME", "brasaland_refresh")
# Set COOKIE_SECURE=true in production (HTTPS). Left false for local http dev.
COOKIE_SECURE = _as_bool(os.getenv("COOKIE_SECURE"), default=False)

# --- Email verification ------------------------------------------------------
EMAIL_VERIFICATION_EXPIRES_HOURS = int(
    os.getenv("EMAIL_VERIFICATION_EXPIRES_HOURS", "24")
)
# Base URL of the backoffice, used to build links in (stubbed) emails.
FRONTEND_BASE_URL = os.getenv("FRONTEND_BASE_URL", "http://localhost:3000").rstrip("/")

# --- Password reset ----------------------------------------------------------
# Short-lived reset tokens: 15-60 minutes is standard.
PASSWORD_RESET_EXPIRES_MINUTES = int(os.getenv("PASSWORD_RESET_EXPIRES_MINUTES", "30"))
# Max reset requests accepted per email address per rolling hour (then 429).
RESET_REQUESTS_PER_HOUR = int(os.getenv("RESET_REQUESTS_PER_HOUR", "10"))

# --- Transactional email -----------------------------------------------------
# Provider backend: "console" (dev default, logs/prints), "resend", or "sendgrid".
EMAIL_PROVIDER = os.getenv("EMAIL_PROVIDER", "console").strip().lower()
# Verified/onboarding sender address. Resend's onboarding sender works without a
# custom domain but only delivers to the Resend account owner's address in dev.
EMAIL_FROM = os.getenv("EMAIL_FROM", "onboarding@resend.dev")
# API keys are read from the environment only — never hardcode them.
RESEND_API_KEY = os.getenv("RESEND_API_KEY")
SENDGRID_API_KEY = os.getenv("SENDGRID_API_KEY")

# --- Supabase / PostgreSQL (SQLModel) ----------------------------------------
# Optional. When set, code that opts into SQLModel can use this URI. TinyDB
# paths and table accessors in ``database.py`` are unchanged.
DATABASE_URL = os.getenv("DATABASE_URL")

# --- Redis / Celery (DEV-55) -------------------------------------------------
# Broker + result backend. Local default matches Compose-published Redis.
# Docker services should override to redis://redis:6379/0.
REDIS_URL = (
    os.getenv("REDIS_URL", "redis://127.0.0.1:6379/0").strip()
    or "redis://127.0.0.1:6379/0"
)

def resolve_telemetry_enabled(
    *,
    env_value: str | None,
    is_dev: bool,
    database_url: str | None,
) -> bool:
    if env_value is not None:
        return _as_bool(env_value, default=False)
    return bool(is_dev and database_url)


def resolve_telemetry_sink(
    *,
    env_value: str | None,
    is_dev: bool,
    database_url: str | None,
) -> str:
    if env_value is not None:
        return env_value.strip().lower()
    if is_dev and database_url:
        return "both"
    return "stdout"


# --- Telemetry (Wave 1) ------------------------------------------------------
_telemetry_enabled_env = os.getenv("TELEMETRY_ENABLED")
TELEMETRY_ENABLED = resolve_telemetry_enabled(
    env_value=_telemetry_enabled_env,
    is_dev=IS_DEV,
    database_url=DATABASE_URL,
)

_telemetry_sink_env = os.getenv("TELEMETRY_SINK")
TELEMETRY_SINK = resolve_telemetry_sink(
    env_value=_telemetry_sink_env,
    is_dev=IS_DEV,
    database_url=DATABASE_URL,
)

TELEMETRY_SAMPLE_RATE = float(os.getenv("TELEMETRY_SAMPLE_RATE", "1.0"))
# Telemetry endpoint behavior phase:
# - stub: Phase 2 shape verification endpoint
# - storage: Phase 3 mixed-batch ingestion + persistence
TELEMETRY_PHASE_MODE = os.getenv("TELEMETRY_PHASE_MODE", "storage").strip().lower()
# Stub/ingestion endpoint path used by frontend telemetry service.
TELEMETRY_ENDPOINT = os.getenv("TELEMETRY_ENDPOINT", "/telemetry/events")
# When true, GET /telemetry/report/website requires a valid backoffice JWT (P30-4).
TELEMETRY_WEBSITE_REPORT_REQUIRE_AUTH = (
    os.getenv("TELEMETRY_WEBSITE_REPORT_REQUIRE_AUTH", "false").strip().lower()
    in {"1", "true", "yes", "on"}
)

# --- Qdrant / RAG (Milestone 7 / context-21) ---------------------------------
QDRANT_URL = (
    os.getenv("QDRANT_URL", "http://127.0.0.1:6333").strip()
    or "http://127.0.0.1:6333"
)
QDRANT_COLLECTION = (
    os.getenv("QDRANT_COLLECTION", "brasaland_knowledge").strip()
    or "brasaland_knowledge"
)
QDRANT_COLLECTION_STAFF = (
    os.getenv("QDRANT_COLLECTION_STAFF", QDRANT_COLLECTION).strip()
    or QDRANT_COLLECTION
)
QDRANT_COLLECTION_CUSTOMER = (
    os.getenv("QDRANT_COLLECTION_CUSTOMER", "brasaland_knowledge_customer").strip()
    or "brasaland_knowledge_customer"
)
RAG_TOP_K = int(os.getenv("RAG_TOP_K", "5"))
RAG_MIN_SCORE = float(os.getenv("RAG_MIN_SCORE", "0.30"))
BRASALAND_KNOWLEDGE_BASE_DIR = os.getenv("BRASALAND_KNOWLEDGE_BASE_DIR", "").strip() or None

EMBEDDING_BASE_URL = os.getenv("EMBEDDING_BASE_URL", "").strip() or None
EMBEDDING_API_KEY = os.getenv("EMBEDDING_API_KEY", "").strip() or None
EMBEDDING_MODEL_ID = os.getenv("EMBEDDING_MODEL_ID", "").strip() or None

GENERATION_BASE_URL = os.getenv("GENERATION_BASE_URL", "").strip() or None
GENERATION_API_KEY = os.getenv("GENERATION_API_KEY", "").strip() or None
GENERATION_MODEL_ID = os.getenv("GENERATION_MODEL_ID", "").strip() or None

# --- Customer website chatbot (context-29 P29-7) -----------------------------
CUSTOMER_CHAT_RATE_LIMIT_IP_PER_MIN = int(
    os.getenv("CUSTOMER_CHAT_RATE_LIMIT_IP_PER_MIN", "20")
)
CUSTOMER_CHAT_RATE_LIMIT_SESSION_PER_MIN = int(
    os.getenv("CUSTOMER_CHAT_RATE_LIMIT_SESSION_PER_MIN", "40")
)

# --- Brasa Points registration (context-31 P31-1) ------------------------------
REGISTRATIONS_RATE_LIMIT_IP_PER_MIN = int(
    os.getenv("REGISTRATIONS_RATE_LIMIT_IP_PER_MIN", "10")
)
