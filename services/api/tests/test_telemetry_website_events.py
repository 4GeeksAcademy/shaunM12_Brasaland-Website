"""Contract eval runner for public website telemetry events (context-30 D10)."""

from __future__ import annotations

import json
import uuid
from pathlib import Path
from typing import Any

import config
import pytest
from fastapi.testclient import TestClient

from knowledge.bootstrap import ensure_repo_root_on_path

WEBSITE_PUBLIC_EVENTS = [
    "chatbot_opened",
    "chatbot_message_sent",
    "chatbot_error",
    "pickup_cart_item_added",
    "pickup_checkout_started",
    "pickup_checkout_abandoned",
    "pickup_order_placed",
    "brasa_points_cta_clicked",
    "language_switched",
    "website_section_viewed",
    "registration_started",
    "registration_submitted",
    "registration_failed",
]


def _contracts_path() -> Path:
    return ensure_repo_root_on_path() / "data" / "eval" / "website-telemetry-contracts.json"


def _load_contracts() -> dict[str, Any]:
    return json.loads(_contracts_path().read_text(encoding="utf-8"))


def _envelope(event_type: str, properties: dict[str, Any]) -> dict[str, Any]:
    return {
        "eventId": str(uuid.uuid4()),
        "timestamp": "2026-08-09T18:00:00Z",
        "sessionId": "sess_website_eval",
        "userId": "anonymous",
        "event_type": event_type,
        "schemaVersion": 2,
        "requestId": "req_website_eval",
        "service": "website",
        "properties": properties,
    }


@pytest.mark.parametrize("row", _load_contracts()["valid"], ids=lambda row: row["id"])
def test_website_telemetry_valid_contract_rows_store(
    anon_client: TestClient,
    monkeypatch: pytest.MonkeyPatch,
    row: dict[str, Any],
):
    monkeypatch.setattr(config, "TELEMETRY_PHASE_MODE", "storage")
    payload = {
        "events": [_envelope(row["event_type"], row["properties"])],
    }
    response = anon_client.post("/telemetry/events", json=payload)
    assert response.status_code == 200
    body = response.json()
    assert body["received"] == 1
    assert body["rejected"] == 0
    assert body["stored"] in {0, 1}


@pytest.mark.parametrize("row", _load_contracts()["invalid"], ids=lambda row: row["id"])
def test_website_telemetry_invalid_contract_rows_reject(
    anon_client: TestClient,
    monkeypatch: pytest.MonkeyPatch,
    row: dict[str, Any],
):
    monkeypatch.setattr(config, "TELEMETRY_PHASE_MODE", "storage")
    payload = {
        "events": [_envelope(row["event_type"], row["properties"])],
    }
    response = anon_client.post("/telemetry/events", json=payload)
    assert response.status_code == 200
    body = response.json()
    assert body["received"] == 1
    assert body["rejected"] == 1
    assert body["stored"] == 0


def test_website_telemetry_mixed_batch_with_backoffice(
    anon_client: TestClient,
    monkeypatch: pytest.MonkeyPatch,
):
    monkeypatch.setattr(config, "TELEMETRY_PHASE_MODE", "storage")
    valid_row = _load_contracts()["valid"][0]
    payload = {
        "events": [
            _envelope(valid_row["event_type"], valid_row["properties"]),
            {
                "eventId": str(uuid.uuid4()),
                "timestamp": "2026-08-09T18:00:00Z",
                "sessionId": "sess_mixed",
                "userId": "anonymous",
                "event_type": "ingredient_list_viewed",
                "schemaVersion": 2,
                "requestId": "req_mixed",
                "service": "backoffice",
                "properties": {
                    "location_id": 1,
                    "product_count": 3,
                    "view_source": "backoffice",
                },
            },
            _envelope("page_view", {"page_path": "/"}),
        ]
    }
    response = anon_client.post("/telemetry/events", json=payload)
    assert response.status_code == 200
    body = response.json()
    assert body["received"] == 3
    assert body["rejected"] == 1
    assert body["stored"] in {1, 2}


def test_website_public_domain_lists_all_events():
    from telemetry.constants import load_event_schemas

    load_event_schemas.cache_clear()
    schemas = load_event_schemas()
    website_events = schemas["domains"]["website_public"]["events"]
    assert website_events == WEBSITE_PUBLIC_EVENTS
