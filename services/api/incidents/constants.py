"""Canonical incident-domain constants for Brasaland."""

from __future__ import annotations

import sys
from collections.abc import Iterable
from pathlib import Path


def _ensure_repo_root_on_path() -> None:
    current = Path(__file__).resolve()
    for candidate in (current.parent, *current.parents):
        if (candidate / "packages" / "shared" / "incidents_validation.py").exists():
            if str(candidate) not in sys.path:
                sys.path.insert(0, str(candidate))
            return
    # Docker bind-mount fallback: packages live under /app/packages.
    if str(Path("/app")) not in sys.path and (
        Path("/app/packages/shared/incidents_validation.py").exists()
    ):
        sys.path.insert(0, "/app")


_ensure_repo_root_on_path()

from packages.shared.incidents_validation import LEGACY_CATEGORY_MAP, LEGACY_STATUS_MAP

# Aligns with packages/shared/restaurant_locations.py (ids 1–14).
BRANCH_VALUES: tuple[str, ...] = (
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
)

BRANCH_LABELS: dict[str, str] = {
    "medellin_centro": "Brasaland Medellín Centro",
    "medellin_laureles": "Brasaland Medellín Laureles",
    "medellin_envigado": "Brasaland Medellín Envigado",
    "bogota_chapinero": "Brasaland Bogotá Chapinero",
    "bogota_usaquen": "Brasaland Bogotá Usaquén",
    "cali_granada": "Brasaland Cali Granada",
    "barranquilla_norte": "Brasaland Barranquilla Norte",
    "miami_beach": "Brasaland Miami Beach",
    "miami_brickell": "Brasaland Miami Brickell",
    "fort_lauderdale": "Brasaland Fort Lauderdale",
    "orlando_idrive": "Brasaland Orlando I-Drive",
    "tampa_bay": "Brasaland Tampa Bay",
    "west_palm_beach": "Brasaland West Palm Beach",
    "jacksonville": "Brasaland Jacksonville",
}

CATEGORY_VALUES: tuple[str, ...] = (
    "equipment_failure",
    "supply_issue",
    "customer_complaint",
    "staff_issue",
    "facility_issue",
    "pos_system",
    "delivery_issue",
    "other",
)

CATEGORY_LABELS: dict[str, str] = {
    "equipment_failure": "Equipment failure",
    "supply_issue": "Supply issue",
    "customer_complaint": "Customer complaint",
    "staff_issue": "Staff issue",
    "facility_issue": "Facility issue",
    "pos_system": "POS system",
    "delivery_issue": "Delivery issue",
    "other": "Other",
}

STATUS_VALUES: tuple[str, ...] = (
    "open",
    "in_progress",
    "resolved",
    "discarded",
)

ORIGIN_VALUES: tuple[str, ...] = (
    "customer",
    "branch",
    "internal",
)

STATUS_TRANSITIONS: dict[str, tuple[str, ...]] = {
    "open": ("in_progress", "discarded"),
    "in_progress": ("resolved", "discarded"),
    "resolved": (),
    "discarded": (),
}


def is_allowed(value: str, allowed: Iterable[str]) -> bool:
    return value in set(allowed)
