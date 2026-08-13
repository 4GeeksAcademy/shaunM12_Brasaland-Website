"""Reset and seed telemetry rows for local verification + reporting pipeline demos."""

from __future__ import annotations

import sys
from datetime import datetime, timedelta, timezone

from sqlalchemy import text
from sqlmodel import Session

from database import get_engine
from telemetry.models import TelemetryEvent, ensure_telemetry_schema

# Locations 1–9 = CO/COP, 10–14 = US/USD (matches weekly_location_kpis).
_CO_LOCATIONS = list(range(1, 10))
_US_LOCATIONS = list(range(10, 15))
_ALL_LOCATIONS = _CO_LOCATIONS + _US_LOCATIONS

# Exactly one P6 fixture: waste without unit_cost (must not inflate waste cost).
_P6_MISSING_COST_LOCATION = 2


def _meta(location_id: int) -> tuple[str, str, float]:
    """Return country, currency, and a plausible unit_cost for the location."""
    if location_id <= 9:
        return "CO", "COP", 18000.0 + (location_id * 500.0)
    return "US", "USD", 10.0 + (location_id - 10) * 2.5


def _iso_week_monday(ts: datetime) -> datetime:
    d = ts.astimezone(timezone.utc).date()
    monday = d - timedelta(days=d.weekday())
    return datetime(monday.year, monday.month, monday.day, tzinfo=timezone.utc)


def _seed_rows(now: datetime) -> list[TelemetryEvent]:
    """Dense KPI-complete fixture across locations 1–14 and both lookback weeks.

    Every purchase/waste has quantity + unit_cost except exactly one waste row
    at location 2 (P6). Sparse reporting therefore fills most grains.
    """
    now = now.astimezone(timezone.utc).replace(microsecond=0)
    this_monday = _iso_week_monday(now)
    prev_monday = this_monday - timedelta(weeks=1)

    rows: list[TelemetryEvent] = []
    inbound_id = 1000
    outbound_id = 2000

    def add(
        event_type: str,
        when: datetime,
        *,
        location_id: int,
        quantity: float | None = None,
        unit_cost: float | None = None,
        include_unit_cost: bool = True,
        extra: dict | None = None,
        level: str = "info",
        service: str = "api",
        value: float | None = None,
    ) -> None:
        nonlocal inbound_id, outbound_id
        country, currency, default_cost = _meta(location_id)
        tags: dict = {
            "location_id": location_id,
            "country": country,
            "currency": currency,
            "product_id": 7 if location_id % 2 else 8,
            "product_category": "meat",
            "unit": "kg",
            "created_by": "1",
        }
        if quantity is not None:
            tags["quantity"] = quantity
        if include_unit_cost and unit_cost is None and quantity is not None:
            unit_cost = default_cost
        if include_unit_cost and unit_cost is not None:
            tags["unit_cost"] = unit_cost
        if event_type == "inbound_order_created":
            inbound_id += 1
            tags["inbound_order_id"] = inbound_id
            tags["supplier_id"] = "12" if country == "CO" else "20"
        if event_type == "stock_waste_registered":
            outbound_id += 1
            tags["outbound_order_id"] = outbound_id
            tags["reason"] = "unspecified"
        if event_type == "stock_threshold_triggered":
            tags.pop("created_by", None)
            tags["current_stock"] = max(1, int((quantity or 5) // 2))
            tags["min_stock_threshold"] = 10
            tags["triggering_order_type"] = "OutboundOrder"
            tags["triggering_order_id"] = outbound_id
        if event_type == "ingredient_price_variance_detected":
            tags["supplier_id"] = "12" if country == "CO" else "20"
            tags["inbound_order_id"] = inbound_id
            tags["previous_unit_cost"] = (unit_cost or default_cost) * 0.9
            tags["new_unit_cost"] = unit_cost or default_cost
            tags["variance_pct"] = 10.0
            tags["threshold_pct"] = 10.0
            tags.pop("created_by", None)
            if "unit_cost" in tags:
                del tags["unit_cost"]
        if extra:
            tags.update(extra)
        rows.append(
            TelemetryEvent(
                event_type=event_type,
                timestamp=when,
                service=service,
                level=level,
                value=value if value is not None else quantity,
                tags=tags,
            )
        )

    # --- Current ISO week: every location gets purchase + costed waste ---
    for loc in _ALL_LOCATIONS:
        day_offset = (loc % 5) + 1  # Tue–Sat of current week when possible
        when_buy = this_monday + timedelta(days=min(day_offset, 6), hours=10)
        if when_buy > now:
            when_buy = now - timedelta(hours=loc)
        when_waste = when_buy + timedelta(hours=2)

        qty = 20.0 + loc
        add(
            "inbound_order_created",
            when_buy,
            location_id=loc,
            quantity=qty,
        )

        if loc == _P6_MISSING_COST_LOCATION:
            # Sole intentional skip for P6 (no unit_cost).
            add(
                "stock_waste_registered",
                when_waste,
                location_id=loc,
                quantity=3.0,
                include_unit_cost=False,
            )
        else:
            add(
                "stock_waste_registered",
                when_waste,
                location_id=loc,
                quantity=1.0 + (loc % 4),
            )

        if loc in {1, 3, 5, 8, 10, 12, 14}:
            add(
                "stock_threshold_triggered",
                when_waste + timedelta(hours=1),
                location_id=loc,
                quantity=5.0,
            )
        if loc in {3, 6, 10, 13}:
            add(
                "ingredient_price_variance_detected",
                when_buy + timedelta(hours=5),
                location_id=loc,
                quantity=15.0,
                unit_cost=_meta(loc)[2],
            )

    # --- Previous ISO week: full coverage so the week selector has a second page ---
    for loc in _ALL_LOCATIONS:
        when_buy = prev_monday + timedelta(days=(loc % 5) + 1, hours=11)
        when_waste = when_buy + timedelta(hours=3)
        add(
            "inbound_order_created",
            when_buy,
            location_id=loc,
            quantity=15.0 + loc,
        )
        # All previous-week waste is costed (the single P6 miss stays in current week).
        add(
            "stock_waste_registered",
            when_waste,
            location_id=loc,
            quantity=2.0 + (loc % 3),
        )
        if loc in {2, 7, 11}:
            add(
                "stock_threshold_triggered",
                when_waste + timedelta(hours=1),
                location_id=loc,
                quantity=4.0,
            )

    # A few non-KPI noise rows (must not create grains by themselves).
    rows.append(
        TelemetryEvent(
            event_type="outbound_order_failed",
            timestamp=now - timedelta(hours=3),
            service="api",
            level="info",
            value=8.0,
            tags={
                "error_code": "insufficient_stock",
                "product_id": 7,
                "location_id": 4,
                "country": "CO",
                "quantity_requested": 8,
            },
        )
    )
    rows.append(
        TelemetryEvent(
            event_type="user_login_failed",
            timestamp=now - timedelta(hours=1),
            service="api",
            level="info",
            value=None,
            tags={"failure_reason": "invalid_credentials", "location_id": 11},
        )
    )

    # Consumption KPI rows (Operations Analytics — daily_consumption_*).
    for loc in (1, 3, 7, 10, 12):
        when = now - timedelta(days=(loc % 4) + 1, hours=4)
        outbound_id += 1
        country, currency, _ = _meta(loc)
        rows.append(
            TelemetryEvent(
                event_type="outbound_order_created",
                timestamp=when,
                service="api",
                level="info",
                value=8.0 + loc,
                tags={
                    "location_id": loc,
                    "country": country,
                    "currency": currency,
                    "product_id": 7 if loc % 2 else 8,
                    "product_category": "meat",
                    "unit": "kg",
                    "quantity": 8.0 + loc,
                    "reason": "consumption",
                    "outbound_order_id": outbound_id,
                    "created_by": "1",
                },
            )
        )

    rows.extend(_website_public_seed_rows(now))
    return rows


def _website_public_seed_rows(now: datetime) -> list[TelemetryEvent]:
    """Dense guest website events so /website-analytics looks like real traffic."""
    rows: list[TelemetryEvent] = []
    sections = ("hero", "brasa-points", "menu-preview", "locations", "footer")
    products = ("bandeja-paisa", "picanha-250", "arepa-combo", "churrasco-plate")
    error_kinds = ("network_error", "timeout", "upstream_5xx")

    def add(
        event_type: str,
        hours_ago: float,
        tags: dict,
    ) -> None:
        rows.append(
            TelemetryEvent(
                event_type=event_type,
                timestamp=now - timedelta(hours=hours_ago),
                service="website",
                level="info",
                value=None,
                tags=tags,
            )
        )

    # ~14 days of guest activity with weekday/weekend variation.
    for day in range(0, 14):
        hours_back = day * 24 + 2
        # Weekends (relative to "days ago") get a bit more traffic.
        is_weekendish = day % 7 in {0, 5, 6}
        chat_sessions = 14 + (day % 5) + (8 if is_weekendish else 0)
        section_views = 18 + (day % 6) + (10 if is_weekendish else 0)
        lang_switches = 3 + (day % 3)
        cta_clicks = 4 + (day % 4) + (2 if is_weekendish else 0)
        cart_adds = 6 + (day % 4) + (3 if is_weekendish else 0)
        checkouts_started = max(2, cart_adds // 2)
        orders_placed = max(1, checkouts_started - 1 - (day % 3 == 0))
        abandons = max(0, checkouts_started - orders_placed)
        reg_starts = 3 + (day % 3)
        reg_submits = max(1, reg_starts - (day % 2))
        reg_fails = 1 if day % 4 == 0 else 0
        chat_errors = 1 if day % 5 == 0 else 0

        for session in range(chat_sessions):
            lang = "es" if (day + session) % 3 == 0 else "en"
            opened_at = hours_back + (session * 0.35) % 18
            add(
                "chatbot_opened",
                opened_at,
                {"page_path": "/", "language": lang},
            )
            # 1–3 messages per open.
            for turn in range(1, 1 + ((session + day) % 3) + 1):
                add(
                    "chatbot_message_sent",
                    opened_at + turn * 0.05,
                    {
                        "page_path": "/",
                        "language": lang,
                        "message_length": 20 + ((session * 3 + turn * 7) % 40),
                        "turn_index": turn,
                    },
                )

        for view in range(section_views):
            lang = "es" if (day + view) % 2 == 0 else "en"
            add(
                "website_section_viewed",
                hours_back + 0.2 + (view * 0.2) % 16,
                {
                    "page_path": "/",
                    "language": lang,
                    "section_id": sections[(day + view) % len(sections)],
                },
            )

        for switch in range(lang_switches):
            from_lang = "en" if switch % 2 == 0 else "es"
            to_lang = "es" if from_lang == "en" else "en"
            add(
                "language_switched",
                hours_back + 1.1 + switch * 0.4,
                {
                    "page_path": "/",
                    "from_language": from_lang,
                    "to_language": to_lang,
                },
            )

        for click in range(cta_clicks):
            lang = "es" if click % 2 else "en"
            add(
                "brasa_points_cta_clicked",
                hours_back + 1.5 + click * 0.3,
                {
                    "page_path": "/",
                    "language": lang,
                    "cta_target": "/register",
                    "section_id": sections[click % 2],
                },
            )

        for add_idx in range(cart_adds):
            lang = "es" if add_idx % 3 == 0 else "en"
            add(
                "pickup_cart_item_added",
                hours_back + 3 + add_idx * 0.25,
                {
                    "page_path": "/menu",
                    "language": lang,
                    "product_key": products[(day + add_idx) % len(products)],
                    "section_index": (add_idx % 3),
                    "item_index": (add_idx % 4),
                    "quantity_after": 1 + (add_idx % 3),
                },
            )

        for checkout_idx in range(checkouts_started):
            lang = "en" if checkout_idx % 2 == 0 else "es"
            item_count = 1 + (checkout_idx % 3)
            add(
                "pickup_checkout_started",
                hours_back + 4 + checkout_idx * 0.35,
                {
                    "page_path": "/pickup/checkout",
                    "language": lang,
                    "item_count": item_count,
                    "unit_count": item_count + (checkout_idx % 2),
                },
            )

        for abandon_idx in range(abandons):
            add(
                "pickup_checkout_abandoned",
                hours_back + 5 + abandon_idx * 0.4,
                {
                    "page_path": "/pickup/checkout",
                    "language": "en" if abandon_idx % 2 == 0 else "es",
                    "item_count": 1 + (abandon_idx % 2),
                    "unit_count": 1 + (abandon_idx % 3),
                    "fields_completed": ["guest_name", "email"][: 1 + (abandon_idx % 2)],
                },
            )

        for order_idx in range(orders_placed):
            location_id = 1 + ((day + order_idx) % 14)
            item_count = 1 + (order_idx % 3)
            add(
                "pickup_order_placed",
                hours_back + 6 + order_idx * 0.45,
                {
                    "page_path": "/pickup/confirmation",
                    "language": "en" if order_idx % 2 == 0 else "es",
                    "order_id": f"demo-order-{1000 + day * 10 + order_idx}",
                    "location_id": location_id,
                    "item_count": item_count,
                    "unit_count": item_count,
                    "is_demo": True,
                },
            )

        for reg_idx in range(reg_starts):
            lang = "es" if reg_idx % 2 else "en"
            add(
                "registration_started",
                hours_back + 7 + reg_idx * 0.2,
                {"page_path": "/register", "language": lang},
            )

        for reg_idx in range(reg_submits):
            lang = "es" if reg_idx % 2 else "en"
            add(
                "registration_submitted",
                hours_back + 7.2 + reg_idx * 0.2,
                {"page_path": "/register", "language": lang, "field_count": 9},
            )

        for fail_idx in range(reg_fails):
            add(
                "registration_failed",
                hours_back + 8 + fail_idx * 0.1,
                {
                    "page_path": "/register",
                    "language": "en",
                    "failure_kind": "client_validation",
                    "field_error_count": 1 + (day % 3),
                },
            )

        for err_idx in range(chat_errors):
            add(
                "chatbot_error",
                hours_back + 9 + err_idx * 0.1,
                {
                    "page_path": "/",
                    "language": "en",
                    "error_kind": error_kinds[day % len(error_kinds)],
                },
            )

    return rows


def reset_and_seed_telemetry() -> int:
    """Purge telemetry rows and insert fresh mock data."""
    engine = get_engine()
    now = datetime.now(timezone.utc).replace(microsecond=0)
    with Session(engine) as session:
        ensure_telemetry_schema(session)
        session.exec(text("TRUNCATE telemetry_events RESTART IDENTITY CASCADE"))
        rows = _seed_rows(now)
        for row in rows:
            session.add(row)
        session.commit()
        return len(rows)


def seed_telemetry_if_empty() -> int:
    """Insert showcase telemetry only when the table has no rows."""
    engine = get_engine()
    now = datetime.now(timezone.utc).replace(microsecond=0)
    with Session(engine) as session:
        ensure_telemetry_schema(session)
        existing = session.execute(text("SELECT COUNT(*) FROM telemetry_events")).scalar_one()
        if int(existing) > 0:
            return 0
        rows = _seed_rows(now)
        for row in rows:
            session.add(row)
        session.commit()
        return len(rows)


def main(argv: list[str] | None = None) -> int:
    import argparse

    parser = argparse.ArgumentParser(
        description="Seed telemetry_events. Safe by default; --wipe truncates first.",
    )
    parser.add_argument(
        "--wipe",
        action="store_true",
        help="DESTRUCTIVE: truncate telemetry_events, then reseed",
    )
    args = parser.parse_args(argv)

    try:
        if args.wipe:
            inserted = reset_and_seed_telemetry()
            print(f"Telemetry reset complete: inserted {inserted} row(s).")
        else:
            inserted = seed_telemetry_if_empty()
            if inserted == 0:
                print(
                    "Telemetry already present — skipped. "
                    "Re-run with --wipe to truncate and reseed."
                )
            else:
                print(f"Telemetry seeded into empty table: inserted {inserted} row(s).")
    except Exception as exc:  # pragma: no cover - CLI message path
        print(f"Telemetry seed failed: {exc}", file=sys.stderr)
        return 1

    return 0


if __name__ == "__main__":
    raise SystemExit(main())
