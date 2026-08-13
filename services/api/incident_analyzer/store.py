"""In-memory store for the last CSV analysis (summary + importable rows)."""

from __future__ import annotations

from .schemas import AnalysisResult, NormalizedIncidentRecord

_last_result: AnalysisResult | None = None
_last_valid_records: list[NormalizedIncidentRecord] = []


def save_result(
    result: AnalysisResult,
    valid_records: list[NormalizedIncidentRecord] | None = None,
) -> None:
    global _last_result, _last_valid_records
    _last_result = result
    _last_valid_records = list(valid_records or [])


def get_result() -> AnalysisResult | None:
    return _last_result


def get_valid_records() -> list[NormalizedIncidentRecord]:
    return list(_last_valid_records)


def clear_analysis() -> None:
    global _last_result, _last_valid_records
    _last_result = None
    _last_valid_records = []
