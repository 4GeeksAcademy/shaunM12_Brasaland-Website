"""Promote validated analyzer rows into the centralized incident manager."""

from __future__ import annotations

from dataclasses import dataclass

from sqlmodel import Session

from incidents import repository
from incidents.constants import CATEGORY_LABELS
from incidents.schemas import IncidentCreate
from incident_analyzer.schemas import NormalizedIncidentRecord
from packages.shared.incidents_validation import (
    normalize_legacy_category,
    normalize_legacy_status,
    parse_legacy_date,
)


@dataclass
class ImportStats:
    inserted: int = 0
    skipped_duplicates: int = 0
    failed: int = 0


def _title_from_description(category: str, description: str) -> str:
    cleaned = " ".join(description.split())
    if cleaned:
        if len(cleaned) <= 72:
            return cleaned[0].upper() + cleaned[1:] if cleaned else cleaned
        return cleaned[:69].rstrip() + "…"
    return CATEGORY_LABELS.get(category, "Incident")


def _source_key(record: NormalizedIncidentRecord, index: int) -> str:
    incident_id = (record.get("incidentId") or "").strip()
    if incident_id:
        return f"legacy_incident:{incident_id}"
    return f"legacy_import_row:{index}"


def _to_create_payload(record: NormalizedIncidentRecord) -> IncidentCreate:
    description = (record.get("description") or "").strip()
    if len(description) < 5:
        raise ValueError("description is required")

    category = normalize_legacy_category(record.get("category"))
    if not category:
        raise ValueError("category is required")

    status = normalize_legacy_status(record.get("status")) or "open"
    branch = (record.get("locationId") or "").strip()
    if not branch:
        raise ValueError("location is required")

    created_at = parse_legacy_date(record.get("reportedAt"))
    title = _title_from_description(category, description)

    return IncidentCreate(
        title=title,
        description=description,
        category=category,  # type: ignore[arg-type]
        status=status,  # type: ignore[arg-type]
        origin="customer",
        branch=branch,  # type: ignore[arg-type]
        created_at=created_at,
    )


def import_valid_records(
    session: Session,
    records: list[NormalizedIncidentRecord],
) -> ImportStats:
    """Insert analyzer-valid rows; skip rows already keyed (idempotent)."""
    stats = ImportStats()
    for index, record in enumerate(records, start=1):
        source_key = _source_key(record, index)
        if repository.has_seed_key(session, source_key):
            stats.skipped_duplicates += 1
            continue
        try:
            payload = _to_create_payload(record)
            repository.create_seeded_incident(session, payload, source_key=source_key)
            stats.inserted += 1
        except Exception:  # noqa: BLE001 — count and continue
            stats.failed += 1
    return stats
