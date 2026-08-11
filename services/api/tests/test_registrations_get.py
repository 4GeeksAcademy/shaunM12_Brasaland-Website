"""Endpoint tests for Brasa Points registration GET /registrations (context-31 P31-1 API)."""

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
    "email": "get-test@example.com",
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
def _isolated_registrations():
    reset_registrations_rate_limits_for_tests()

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


@pytest.fixture()
def auth_client(monkeypatch: pytest.MonkeyPatch, tmp_path):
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
        client.post(
            "/auth/register",
            json={"email": "staff@brasaland.com", "password": "supersecret"},
        )
        token = client.post(
            "/auth/login",
            data={"username": "staff@brasaland.com", "password": "supersecret"},
        ).json()["access_token"]
        client.headers["Authorization"] = f"Bearer {token}"
        yield client


def test_get_registrations_requires_auth(anon_client: TestClient):
    assert anon_client.get("/registrations").status_code == 401


def test_get_registrations_returns_live_rows(auth_client: TestClient):
    create = auth_client.post("/registrations", json=VALID_PAYLOAD)
    assert create.status_code == 201

    listing = auth_client.get("/registrations")
    assert listing.status_code == 200
    body = listing.json()
    assert len(body["registrations"]) == 1
    row = body["registrations"][0]
    assert row["email"] == "get-test@example.com"
    assert row["fullName"] == "Ana Diaz"
    assert row["createdAt"]
