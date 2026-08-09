"""Admin customer guardrails summary API (context-29 P29-9)."""

from __future__ import annotations

import importlib
from datetime import datetime, timezone
from pathlib import Path

import pytest
from fastapi.testclient import TestClient

from agent.guardrails.observability import reset_guardrail_counters_for_tests
from customer_chat.guardrails.observability import record_customer_guardrail_event


def _build_app(monkeypatch: pytest.MonkeyPatch, tmp_path: Path):
    monkeypatch.setenv("DATABASE_URL", "")
    monkeypatch.setenv("SUPPLIERS_DB_PATH", str(tmp_path / "suppliers.json"))
    monkeypatch.setenv("USERS_DB_PATH", str(tmp_path / "users.json"))
    monkeypatch.setenv("AUTH_DB_PATH", str(tmp_path / "auth.json"))

    import config

    monkeypatch.setattr(config, "DATABASE_URL", None)

    import database

    importlib.reload(database)
    database._db = None
    database._users_db = None
    database._auth_db = None

    import suppliers.repository

    importlib.reload(suppliers.repository)

    import main

    importlib.reload(main)
    return main


@pytest.fixture(autouse=True)
def _reset_counters():
    reset_guardrail_counters_for_tests()
    yield
    reset_guardrail_counters_for_tests()


@pytest.fixture()
def anon_client(monkeypatch: pytest.MonkeyPatch, tmp_path: Path):
    main = _build_app(monkeypatch, tmp_path)
    with TestClient(main.app) as test_client:
        yield test_client


@pytest.fixture()
def admin_client(monkeypatch: pytest.MonkeyPatch, tmp_path: Path):
    main = _build_app(monkeypatch, tmp_path)
    from auth.dependencies import require_admin
    from users.models import UserResponse

    main.app.dependency_overrides[require_admin] = lambda: UserResponse(
        id=1,
        email="admin@brasaland.com",
        name="Admin",
        is_active=True,
        is_admin=True,
        is_verified=True,
        created_at=datetime.now(timezone.utc),
    )
    with TestClient(main.app) as test_client:
        yield test_client
    main.app.dependency_overrides.clear()


def test_customer_guardrails_summary_requires_admin(anon_client: TestClient):
    assert anon_client.get("/customer/guardrails/summary").status_code == 401


def test_customer_guardrails_summary_returns_customer_surface_counters(
    admin_client: TestClient,
):
    record_customer_guardrail_event(
        action="block",
        failure_type="content",
        reason="staff_topic",
        question="List open incidents",
    )
    record_customer_guardrail_event(
        action="validation_failure",
        failure_type="dietary",
        reason="zero_risk_language",
        question="Is grilled chicken safe?",
    )

    response = admin_client.get("/customer/guardrails/summary")
    assert response.status_code == 200
    body = response.json()
    assert body["surface"] == "customer"
    assert body["since"] == "since_process_start"
    assert body["blocks"] == 1
    assert body["validation_failures"] == 1
    assert body["by_reason"]["staff_topic"] == 1
    assert body["by_reason"]["zero_risk_language"] == 1
