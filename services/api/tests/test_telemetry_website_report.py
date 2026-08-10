"""Website telemetry report tests (context-30 P30-3)."""

from __future__ import annotations

from datetime import datetime, timezone
from typing import Any

import pytest
from fastapi.testclient import TestClient

from telemetry.analysis import build_website_public_report


class _FakeResult:
    def __init__(self, rows: list[dict[str, Any]]):
        self._rows = rows

    def mappings(self) -> "_FakeResult":
        return self

    def all(self) -> list[dict[str, Any]]:
        return self._rows


class _FakeSession:
    def __init__(self, rows: list[dict[str, Any]]):
        self.rows = rows
        self.calls: list[dict[str, Any]] = []

    def execute(self, _statement: Any, params: dict[str, Any]) -> _FakeResult:
        self.calls.append(params)
        return _FakeResult(self.rows)


def test_build_website_public_report_aggregates_summary_and_funnel():
    session = _FakeSession(
        [
            {
                "id": 1,
                "event_type": "chatbot_opened",
                "timestamp": "2026-08-08T10:00:00Z",
                "tags": {"page_path": "/", "language": "en"},
            },
            {
                "id": 2,
                "event_type": "chatbot_message_sent",
                "timestamp": "2026-08-08T10:05:00Z",
                "tags": {
                    "page_path": "/",
                    "language": "en",
                    "message_length": 12,
                    "turn_index": 1,
                },
            },
            {
                "id": 3,
                "event_type": "pickup_cart_item_added",
                "timestamp": "2026-08-08T11:00:00Z",
                "tags": {
                    "page_path": "/menu",
                    "language": "es",
                    "product_key": "s0:i1",
                    "section_index": 0,
                    "item_index": 1,
                    "quantity_after": 1,
                },
            },
            {
                "id": 4,
                "event_type": "pickup_checkout_started",
                "timestamp": "2026-08-08T11:30:00Z",
                "tags": {
                    "page_path": "/pickup/checkout",
                    "language": "es",
                    "item_count": 1,
                    "unit_count": 1,
                },
            },
            {
                "id": 5,
                "event_type": "pickup_order_placed",
                "timestamp": "2026-08-08T11:40:00Z",
                "tags": {
                    "page_path": "/pickup/checkout",
                    "language": "es",
                    "order_id": "DEMO-1",
                    "location_id": 10,
                    "item_count": 1,
                    "unit_count": 1,
                    "is_demo": True,
                },
            },
            {
                "id": 6,
                "event_type": "brasa_points_cta_clicked",
                "timestamp": "2026-08-08T12:00:00Z",
                "tags": {
                    "page_path": "/",
                    "language": "en",
                    "cta_target": "/application.html",
                    "section_id": "brasa-points",
                },
            },
            {
                "id": 7,
                "event_type": "language_switched",
                "timestamp": "2026-08-08T12:05:00Z",
                "tags": {
                    "page_path": "/",
                    "from_language": "en",
                    "to_language": "es",
                },
            },
        ]
    )
    start = datetime(2026, 8, 8, tzinfo=timezone.utc)
    end = datetime(2026, 8, 9, tzinfo=timezone.utc)

    report = build_website_public_report(start, end, session=session)

    assert report["summary"]["total_events"] == 7
    assert report["summary"]["chatbot_opened"] == 1
    assert report["summary"]["pickup_order_placed"] == 1
    assert report["pickup_funnel"] == [
        {"step": "pickup_cart_item_added", "count": 1},
        {"step": "pickup_checkout_started", "count": 1},
        {"step": "pickup_checkout_abandoned", "count": 0},
        {"step": "pickup_order_placed", "count": 1},
    ]
    assert report["chat_by_day"] == [
        {"date": "2026-08-08", "chatbot_opened": 1, "chatbot_message_sent": 1},
    ]
    assert report["chatbot_errors_by_kind"] == []
    assert report["sections_viewed"] == []
    assert session.calls[0]["event_types"][0] == "chatbot_opened"


def test_website_telemetry_report_endpoint_returns_metrics(
    anon_client: TestClient,
    monkeypatch: pytest.MonkeyPatch,
):
    import telemetry.routes as routes

    routes._WEBSITE_REPORT_CACHE.clear()
    monkeypatch.setattr(
        routes,
        "build_website_public_report",
        lambda *_args, **_kwargs: {
            "summary": {
                "chatbot_opened": 2,
                "chatbot_message_sent": 1,
                "chatbot_error": 0,
                "pickup_cart_item_added": 0,
                "pickup_checkout_started": 0,
                "pickup_checkout_abandoned": 0,
                "pickup_order_placed": 0,
                "brasa_points_cta_clicked": 0,
                "language_switched": 0,
                "website_section_viewed": 0,
                "total_events": 3,
            },
            "chat_by_day": [],
            "pickup_funnel": [],
            "events_by_type": [],
            "language_mix": [],
            "chatbot_errors_by_kind": [],
            "sections_viewed": [],
        },
    )

    response = anon_client.get(
        "/telemetry/report/website?"
        "start_date=2026-08-01T00:00:00Z&end_date=2026-08-09T00:00:00Z"
    )
    assert response.status_code == 200
    body = response.json()
    assert body["period"]["from"] == "2026-08-01"
    assert body["metrics"]["summary"]["chatbot_opened"] == 2


def test_website_telemetry_report_rejects_invalid_period(anon_client: TestClient):
    response = anon_client.get(
        "/telemetry/report/website?"
        "start_date=2026-08-09T00:00:00Z&end_date=2026-08-01T00:00:00Z"
    )
    assert response.status_code == 422


def test_website_telemetry_report_requires_auth_when_enabled(
    anon_client: TestClient,
    monkeypatch: pytest.MonkeyPatch,
):
    import config

    monkeypatch.setattr(config, "TELEMETRY_WEBSITE_REPORT_REQUIRE_AUTH", True)
    response = anon_client.get("/telemetry/report/website")
    assert response.status_code == 401
