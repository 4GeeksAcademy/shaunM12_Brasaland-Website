"""Shared validation and normalization helpers for incident manager workflows."""

from __future__ import annotations

from datetime import datetime

LEGACY_CATEGORY_MAP: dict[str, str] = {
    "equipment": "equipment_failure",
    "equipment failure": "equipment_failure",
    "supply": "supply_issue",
    "supply issue": "supply_issue",
    "customer complaint": "customer_complaint",
    "food_quality": "customer_complaint",
    "staff": "staff_issue",
    "staff issue": "staff_issue",
    "facility issue": "facility_issue",
    "pos system": "pos_system",
    "delivery issue": "delivery_issue",
}

LEGACY_STATUS_MAP: dict[str, str] = {
    "open": "open",
    "in progress": "in_progress",
    "resolved": "resolved",
    "discarded": "discarded",
    "closed": "resolved",
}

# Canonical 14 Brasaland restaurant branch slugs (matches incident manager).
CANONICAL_BRANCHES: frozenset[str] = frozenset(
    {
        "medellin_centro",
        "medellin_laureles",
        "medellin_envigado",
        "bogota_chapinero",
        "bogota_usaquen",
        "cali_granada",
        "barranquilla_norte",
        "miami_beach",
        "miami_brickell",
        "fort_lauderdale",
        "orlando_idrive",
        "tampa_bay",
        "west_palm_beach",
        "jacksonville",
    }
)

# Legacy COL-*/FLA-* codes still accepted for older uploads.
LEGACY_LOCATION_TO_BRANCH: dict[str, str] = {
    "COL-01": "medellin_centro",
    "COL-02": "medellin_laureles",
    "COL-03": "medellin_envigado",
    "COL-04": "bogota_chapinero",
    "COL-05": "bogota_usaquen",
    "COL-06": "cali_granada",
    "COL-07": "barranquilla_norte",
    "COL-08": "tampa_bay",
    "COL-09": "west_palm_beach",
    "COL-10": "jacksonville",
    "FLA-01": "miami_beach",
    "FLA-02": "miami_brickell",
    "FLA-03": "fort_lauderdale",
    "FLA-04": "orlando_idrive",
}

# Original analyzer CSV category codes (pre-transform).
ANALYZER_CATEGORY_CODES: tuple[str, ...] = (
    "CUSTOMER_COMPLAINT",
    "EQUIPMENT",
    "SUPPLY",
    "FOOD_QUALITY",
    "STAFF",
)


def validate_enum_value(value: str, allowed: tuple[str, ...], message: str) -> str:
    cleaned = value.strip()
    if cleaned not in allowed:
        raise ValueError(message)
    return cleaned


def normalize_legacy_category(value: str | None) -> str | None:
    if value is None:
        return None
    cleaned = value.strip().lower().replace("-", "_")
    if not cleaned:
        return None
    return LEGACY_CATEGORY_MAP.get(cleaned, cleaned)


def normalize_legacy_status(value: str | None) -> str | None:
    if value is None:
        return None
    cleaned = value.strip().lower().replace("-", " ")
    if not cleaned:
        return None
    return LEGACY_STATUS_MAP.get(cleaned, cleaned.replace(" ", "_"))


def normalize_legacy_branch(location_id: str | None) -> str | None:
    """Resolve CSV location_id to a canonical branch slug."""
    if location_id is None:
        return None
    cleaned = location_id.strip()
    if not cleaned:
        return None

    upper = cleaned.upper()
    mapped = LEGACY_LOCATION_TO_BRANCH.get(upper)
    if mapped:
        return mapped

    slug = cleaned.lower().replace("-", "_").replace(" ", "_")
    if slug in CANONICAL_BRANCHES:
        return slug
    return None


def parse_legacy_date(value: str | None) -> datetime | None:
    if value is None:
        return None
    cleaned = value.strip()
    if not cleaned:
        return None
    # Accept date-only or ISO datetime prefixes from analyzer uploads.
    if "T" in cleaned:
        cleaned = cleaned.split("T", 1)[0]
    return datetime.strptime(cleaned, "%Y-%m-%d")
