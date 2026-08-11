"""Pytest for Brasa Points registration validators (context-31 D19)."""

from __future__ import annotations

import json
from datetime import datetime, timezone
from pathlib import Path

import pytest

from registrations.validators import validate_registration_payload

_FIXTURE_PATH = (
    Path(__file__).resolve().parents[3] / "data/eval/brasa-points-validation-cases.json"
)


def _load_cases() -> list[dict]:
    data = json.loads(_FIXTURE_PATH.read_text(encoding="utf-8"))
    reference_date = datetime.fromisoformat(
        data["referenceDate"].replace("Z", "+00:00")
    )
    cases = []
    for case in data["cases"]:
        cases.append(
            {
                "id": case["id"],
                "payload": case["payload"],
                "expected_valid": case["expectedValid"],
                "expected_errors": case["expectedErrors"],
                "reference_date": reference_date,
            }
        )
    return cases


@pytest.mark.parametrize("case", _load_cases(), ids=lambda case: case["id"])
def test_validation_fixture_parity(case: dict) -> None:
    result = validate_registration_payload(
        case["payload"],
        reference_date=case["reference_date"],
    )
    assert result.valid is case["expected_valid"]
    for field, message in case["expected_errors"].items():
        assert result.errors.get(field) == message
    if case["expected_valid"]:
        assert result.errors == {}
