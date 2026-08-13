"""Endpoint tests for Brasa Points registration POST /registrations (context-31 P31-1)."""

from __future__ import annotations

import importlib

import config
import pytest
from fastapi.testclient import TestClient

from registrations.models import ensure_registrations_schema
from registrations.rate_limit import reset_registrations_rate_limits_for_tests
from registrations.repository import truncate_registrations_for_tests

pytestmark = pytest.mark.skipif(
    not config.DATABASE_URL,
    reason="DATABASE_URL not set — registration API tests require PostgreSQL",
)

VALID_PAYLOAD = {
    "fullName": "Ana Diaz",
    "email": "ana@example.com",
    "phone": "+57 300 123 4567",
    "country": "Colombia",
    "city": "Medellín",
    "favoriteBrasalandLocation": "Brasaland Medellín Centro",
    "dietaryPreferences": ["No restrictions"],
    "howDidYouFindUs": "Social media",
    "dateOfBirth": "1995-05-10",
    "acceptsProgramTerms": True,
    "wantsEmailOffers": False,
}


@pytest.fixture(autouse=True)
def _isolated_registrations(monkeypatch: pytest.MonkeyPatch, tmp_path):
    reset_registrations_rate_limits_for_tests()
    monkeypatch.setenv("REGISTRATIONS_RATE_LIMIT_IP_PER_MIN", "10")

    from database import get_engine
    from sqlmodel import Session

    with Session(get_engine()) as session:
        ensure_registrations_schema(session)
        truncate_registrations_for_tests(session)

    yield

    reset_registrations_rate_limits_for_tests()


@pytest.fixture()
def anon_client(monkeypatch: pytest.MonkeyPatch, tmp_path):
    monkeypatch.setenv("SUPPLIERS_DB_PATH", str(tmp_path / "suppliers.json"))
    monkeypatch.setenv("USERS_DB_PATH", str(tmp_path / "users.json"))
    monkeypatch.setenv("AUTH_DB_PATH", str(tmp_path / "auth.json"))

    import database

    importlib.reload(database)
    database._db = None
    database._users_db = None
    database._auth_db = None

    import main

    importlib.reload(main)
    with TestClient(main.app) as client:
        yield client


def test_post_registration_happy_path(anon_client: TestClient):
    response = anon_client.post("/registrations", json=VALID_PAYLOAD)
    assert response.status_code == 201
    body = response.json()
    assert "id" in body
    assert "createdAt" in body
    assert "fullName" not in body
    assert "email" not in body


def test_post_registration_derives_city_from_favorite_location(anon_client: TestClient):
    payload = {
        key: value for key, value in VALID_PAYLOAD.items() if key != "city"
    }
    payload["email"] = "derived-city@example.com"
    response = anon_client.post("/registrations", json=payload)
    assert response.status_code == 201

    from database import get_engine
    from registrations.repository import get_by_email
    from sqlmodel import Session

    with Session(get_engine()) as session:
        row = get_by_email(session, "derived-city@example.com")
        assert row is not None
        assert row.city == "Medellín"
        assert row.favorite_brasaland_location == "Brasaland Medellín Centro"


def test_post_registration_validation_errors(anon_client: TestClient):
    invalid = {
        **VALID_PAYLOAD,
        "fullName": "Ana",
        "acceptsProgramTerms": False,
        "dateOfBirth": "2010-01-01",
    }
    response = anon_client.post("/registrations", json=invalid)
    assert response.status_code == 422
    body = response.json()
    assert body["valid"] is False
    assert body["errors"]["fullName"] == "Enter your full name (first and last name)"
    assert body["errors"]["acceptsProgramTerms"] == (
        "You must accept the Brasa Points program terms to continue"
    )
    assert body["errors"]["dateOfBirth"] == (
        "You must be 18 or older to register for Brasa Points"
    )


def test_post_registration_duplicate_email(anon_client: TestClient):
    first = anon_client.post("/registrations", json=VALID_PAYLOAD)
    assert first.status_code == 201

    duplicate = anon_client.post(
        "/registrations",
        json={**VALID_PAYLOAD, "email": "Ana@Example.com"},
    )
    assert duplicate.status_code == 409
    assert "message" in duplicate.json()
    assert "already registered" in duplicate.json()["message"].lower()


def test_post_registration_rate_limited(
    anon_client: TestClient,
    monkeypatch: pytest.MonkeyPatch,
):
    monkeypatch.setattr(config, "REGISTRATIONS_RATE_LIMIT_IP_PER_MIN", 2)
    reset_registrations_rate_limits_for_tests()

    for index in range(2):
        payload = {**VALID_PAYLOAD, "email": f"user{index}@example.com"}
        assert anon_client.post("/registrations", json=payload).status_code == 201

    blocked = anon_client.post(
        "/registrations",
        json={**VALID_PAYLOAD, "email": "blocked@example.com"},
    )
    assert blocked.status_code == 429
    assert blocked.json()["message"] == (
        "Too many registration attempts. Please try again later."
    )


def test_post_registration_persists_normalized_email(anon_client: TestClient):
    payload = {**VALID_PAYLOAD, "email": "  MixedCase@Example.com  "}
    assert anon_client.post("/registrations", json=payload).status_code == 201

    from database import get_engine
    from registrations.repository import get_by_email
    from sqlmodel import Session

    with Session(get_engine()) as session:
        row = get_by_email(session, "mixedcase@example.com")
        assert row is not None
        assert row.email == "mixedcase@example.com"
