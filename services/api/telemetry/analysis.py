"""Telemetry KPI analysis helpers for Phase 4 reporting."""

from __future__ import annotations

import json
from datetime import datetime
from typing import Any

import pandas as pd
from sqlalchemy import bindparam, text
from sqlmodel import Session


def _empty_events_frame() -> pd.DataFrame:
    return pd.DataFrame(columns=["id", "event_type", "timestamp", "tags"])


def _query_events(
    session: Session | None,
    *,
    event_types: list[str],
    start_date: datetime,
    end_date: datetime,
) -> pd.DataFrame:
    if session is None:
        return _empty_events_frame()

    statement = text(
        """
        SELECT id, event_type, timestamp, tags
        FROM telemetry_events
        WHERE event_type IN :event_types
          AND timestamp >= :start_date
          AND timestamp < :end_date
        """
    ).bindparams(bindparam("event_types", expanding=True))
    rows = session.execute(
        statement,
        {
            "event_types": event_types,
            "start_date": start_date,
            "end_date": end_date,
        },
    ).mappings().all()
    if not rows:
        return _empty_events_frame()
    return pd.DataFrame(rows)


def _records(frame: pd.DataFrame) -> list[dict[str, Any]]:
    if frame.empty:
        return []
    return json.loads(frame.to_json(orient="records"))


def _with_tag_columns(frame: pd.DataFrame) -> pd.DataFrame:
    if frame.empty:
        return frame
    tags = pd.json_normalize(frame["tags"]).add_prefix("tag_")
    return pd.concat([frame.drop(columns=["tags"]), tags], axis=1)


def _prepare_timestamps(frame: pd.DataFrame) -> pd.DataFrame:
    frame = frame.copy()
    frame["timestamp"] = pd.to_datetime(frame["timestamp"], utc=True)
    frame["date"] = frame["timestamp"].dt.strftime("%Y-%m-%d")
    return frame


def daily_consumption_by_product_and_location(
    start_date: datetime,
    end_date: datetime,
    *,
    session: Session | None,
) -> list[dict[str, Any]]:
    """KPI 1: units consumed per product per location per day."""
    frame = _query_events(
        session,
        event_types=["outbound_order_created"],
        start_date=start_date,
        end_date=end_date,
    )
    if frame.empty:
        return []

    frame = _prepare_timestamps(_with_tag_columns(frame))
    frame["location_id"] = pd.to_numeric(frame.get("tag_location_id"), errors="coerce")
    frame["product_id"] = pd.to_numeric(frame.get("tag_product_id"), errors="coerce")
    frame["quantity"] = pd.to_numeric(frame.get("tag_quantity"), errors="coerce")
    frame = frame.dropna(subset=["location_id", "product_id", "quantity"])
    if frame.empty:
        return []

    grouped = (
        frame.groupby(["date", "product_id", "location_id"], as_index=False)
        .agg(quantity=("quantity", "sum"))
        .sort_values(["date", "location_id", "product_id"])
    )
    grouped["location_id"] = grouped["location_id"].astype(int)
    grouped["product_id"] = grouped["product_id"].astype(int)
    grouped["quantity"] = grouped["quantity"].astype(float)
    return _records(grouped[["date", "product_id", "location_id", "quantity"]])


# Back-compat alias for any lingering imports during transition.
daily_consumption_by_ingredient_and_location = daily_consumption_by_product_and_location


def stock_out_frequency(
    start_date: datetime,
    end_date: datetime,
    *,
    session: Session | None,
) -> list[dict[str, Any]]:
    """KPI 2: stock-out signals per product, location, and day."""
    frame = _query_events(
        session,
        event_types=["stock_threshold_triggered", "outbound_order_failed"],
        start_date=start_date,
        end_date=end_date,
    )
    if frame.empty:
        return []

    frame = _prepare_timestamps(_with_tag_columns(frame))
    frame["location_id"] = pd.to_numeric(frame.get("tag_location_id"), errors="coerce")
    frame["product_id"] = pd.to_numeric(frame.get("tag_product_id"), errors="coerce")
    frame["error_code"] = frame.get("tag_error_code")
    is_threshold = frame["event_type"].eq("stock_threshold_triggered")
    is_insufficient_stock = frame["event_type"].eq("outbound_order_failed") & frame[
        "error_code"
    ].eq("insufficient_stock")
    frame = frame.loc[is_threshold | is_insufficient_stock].dropna(
        subset=["location_id", "product_id"]
    )
    if frame.empty:
        return []

    grouped = (
        frame.groupby(["date", "product_id", "location_id"], as_index=False)
        .agg(count=("id", "count"))
        .sort_values(["date", "location_id", "product_id"])
    )
    grouped["location_id"] = grouped["location_id"].astype(int)
    grouped["product_id"] = grouped["product_id"].astype(int)
    grouped["count"] = grouped["count"].astype(int)
    return _records(grouped[["date", "product_id", "location_id", "count"]])


def waste_loss_ratio(
    start_date: datetime,
    end_date: datetime,
    *,
    session: Session | None,
) -> list[dict[str, Any]]:
    """KPI 3: waste quantity vs total outbound movement per location/day."""
    frame = _query_events(
        session,
        event_types=["outbound_order_created", "stock_waste_registered"],
        start_date=start_date,
        end_date=end_date,
    )
    if frame.empty:
        return []

    frame = _prepare_timestamps(_with_tag_columns(frame))
    frame["location_id"] = pd.to_numeric(frame.get("tag_location_id"), errors="coerce")
    frame["quantity"] = pd.to_numeric(frame.get("tag_quantity"), errors="coerce")
    frame = frame.dropna(subset=["location_id", "quantity"])
    if frame.empty:
        return []

    frame["is_waste"] = frame["event_type"].eq("stock_waste_registered")
    frame["waste_quantity_col"] = frame["quantity"].where(frame["is_waste"], 0.0)
    grouped = (
        frame.groupby(["date", "location_id"], as_index=False)
        .agg(
            waste_quantity=("waste_quantity_col", "sum"),
            total_quantity=("quantity", "sum"),
        )
        .sort_values(["date", "location_id"])
    )
    grouped["ratio"] = grouped["waste_quantity"] / grouped["total_quantity"]
    grouped["location_id"] = grouped["location_id"].astype(int)
    grouped["waste_quantity"] = grouped["waste_quantity"].astype(float)
    grouped["total_quantity"] = grouped["total_quantity"].astype(float)
    return _records(
        grouped[["date", "location_id", "waste_quantity", "total_quantity", "ratio"]]
    )


def auth_failure_rate_per_day(
    start_date: datetime,
    end_date: datetime,
    *,
    session: Session | None,
) -> list[dict[str, Any]]:
    """Optional auth quality metric: failed / total login attempts per day."""
    frame = _query_events(
        session,
        event_types=["user_login_succeeded", "user_login_failed"],
        start_date=start_date,
        end_date=end_date,
    )
    if frame.empty:
        return []

    frame = _prepare_timestamps(frame)
    frame["is_failed"] = frame["event_type"].eq("user_login_failed")
    grouped = (
        frame.groupby("date", as_index=False)
        .agg(total=("id", "count"), failed=("is_failed", "sum"))
        .sort_values(["date"])
    )
    grouped["failure_rate"] = grouped["failed"] / grouped["total"]
    grouped["total"] = grouped["total"].astype(int)
    grouped["failed"] = grouped["failed"].astype(int)
    return _records(grouped[["date", "total", "failed", "failure_rate"]])


WEBSITE_PUBLIC_EVENT_TYPES = [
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

WEBSITE_PICKUP_FUNNEL_STEPS = [
    "pickup_cart_item_added",
    "pickup_checkout_started",
    "pickup_checkout_abandoned",
    "pickup_order_placed",
]


def _query_website_events(
    session: Session | None,
    *,
    start_date: datetime,
    end_date: datetime,
    event_types: list[str] | None = None,
) -> pd.DataFrame:
    if session is None:
        return _empty_events_frame()

    resolved_types = event_types or WEBSITE_PUBLIC_EVENT_TYPES
    statement = text(
        """
        SELECT id, event_type, timestamp, tags
        FROM telemetry_events
        WHERE service = 'website'
          AND event_type IN :event_types
          AND timestamp >= :start_date
          AND timestamp < :end_date
        """
    ).bindparams(bindparam("event_types", expanding=True))
    rows = session.execute(
        statement,
        {
            "event_types": resolved_types,
            "start_date": start_date,
            "end_date": end_date,
        },
    ).mappings().all()
    if not rows:
        return _empty_events_frame()
    return pd.DataFrame(rows)


def _empty_website_summary() -> dict[str, int]:
    summary = {event_type: 0 for event_type in WEBSITE_PUBLIC_EVENT_TYPES}
    summary["total_events"] = 0
    return summary


def build_website_public_report(
    start_date: datetime,
    end_date: datetime,
    *,
    session: Session | None,
) -> dict[str, Any]:
    """Aggregated public website telemetry for backoffice dashboard (context-30 P30-3)."""
    frame = _query_website_events(
        session,
        start_date=start_date,
        end_date=end_date,
    )
    if frame.empty:
        return {
            "summary": _empty_website_summary(),
            "chat_by_day": [],
            "pickup_funnel": [
                {"step": step, "count": 0} for step in WEBSITE_PICKUP_FUNNEL_STEPS
            ],
            "events_by_type": [],
            "language_mix": [],
            "chatbot_errors_by_kind": [],
            "sections_viewed": [],
        }

    frame = _prepare_timestamps(_with_tag_columns(frame))

    summary = {
        event_type: int(frame["event_type"].eq(event_type).sum())
        for event_type in WEBSITE_PUBLIC_EVENT_TYPES
    }
    summary["total_events"] = int(len(frame))

    chat_frame = frame.loc[
        frame["event_type"].isin(["chatbot_opened", "chatbot_message_sent"])
    ]
    if chat_frame.empty:
        chat_by_day: list[dict[str, Any]] = []
    else:
        chat_pivot = (
            chat_frame.groupby(["date", "event_type"], as_index=False)
            .agg(count=("id", "count"))
            .pivot(index="date", columns="event_type", values="count")
            .fillna(0)
            .reset_index()
        )
        for column in ("chatbot_opened", "chatbot_message_sent"):
            if column not in chat_pivot.columns:
                chat_pivot[column] = 0
        chat_pivot["chatbot_opened"] = chat_pivot["chatbot_opened"].astype(int)
        chat_pivot["chatbot_message_sent"] = chat_pivot["chatbot_message_sent"].astype(int)
        chat_by_day = _records(
            chat_pivot[["date", "chatbot_opened", "chatbot_message_sent"]]
        )

    pickup_funnel = [
        {
            "step": step,
            "count": summary[step],
        }
        for step in WEBSITE_PICKUP_FUNNEL_STEPS
    ]

    events_by_type = (
        frame.groupby("event_type", as_index=False)
        .agg(count=("id", "count"))
        .sort_values("count", ascending=False)
    )
    events_by_type["count"] = events_by_type["count"].astype(int)
    events_by_type_records = _records(events_by_type[["event_type", "count"]])

    language_frame = frame.copy()
    if "tag_language" in language_frame.columns:
        language_frame["language"] = language_frame["tag_language"]
    else:
        language_frame["language"] = None
    if "tag_to_language" in language_frame.columns:
        language_frame.loc[
            language_frame["event_type"].eq("language_switched"),
            "language",
        ] = language_frame.loc[
            language_frame["event_type"].eq("language_switched"),
            "tag_to_language",
        ]
    language_frame = language_frame.dropna(subset=["language"])
    if language_frame.empty:
        language_mix: list[dict[str, Any]] = []
    else:
        language_grouped = (
            language_frame.groupby("language", as_index=False)
            .agg(count=("id", "count"))
            .sort_values("count", ascending=False)
        )
        language_grouped["count"] = language_grouped["count"].astype(int)
        language_mix = _records(language_grouped.rename(columns={"language": "language"}))

    error_frame = frame.loc[frame["event_type"].eq("chatbot_error")]
    if error_frame.empty or "tag_error_kind" not in error_frame.columns:
        chatbot_errors_by_kind: list[dict[str, Any]] = []
    else:
        error_grouped = (
            error_frame.groupby("tag_error_kind", as_index=False)
            .agg(count=("id", "count"))
            .sort_values("count", ascending=False)
        )
        error_grouped["count"] = error_grouped["count"].astype(int)
        chatbot_errors_by_kind = _records(
            error_grouped.rename(columns={"tag_error_kind": "error_kind"})
        )

    section_frame = frame.loc[frame["event_type"].eq("website_section_viewed")]
    if section_frame.empty or "tag_section_id" not in section_frame.columns:
        sections_viewed: list[dict[str, Any]] = []
    else:
        section_grouped = (
            section_frame.groupby("tag_section_id", as_index=False)
            .agg(count=("id", "count"))
            .sort_values("count", ascending=False)
        )
        section_grouped["count"] = section_grouped["count"].astype(int)
        sections_viewed = _records(
            section_grouped.rename(columns={"tag_section_id": "section_id"})
        )

    return {
        "summary": summary,
        "chat_by_day": chat_by_day,
        "pickup_funnel": pickup_funnel,
        "events_by_type": events_by_type_records,
        "language_mix": language_mix,
        "chatbot_errors_by_kind": chatbot_errors_by_kind,
        "sections_viewed": sections_viewed,
    }
