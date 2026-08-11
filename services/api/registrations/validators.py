"""Server-side Brasa Points registration validation (mirrors src/utils/validations.ts)."""

from __future__ import annotations

import re
from dataclasses import dataclass, field
from datetime import date, datetime, timezone
from typing import Any

from .constants import (
    ALLOWED_DIETARY_PREFERENCES,
    ALLOWED_DISCOVERY_CHANNELS,
    LOCATIONS_BY_COUNTRY_AND_CITY,
    EMAIL_REGEX,
    PHONE_REGEX,
)


@dataclass
class ValidationResult:
    valid: bool
    errors: dict[str, str] = field(default_factory=dict)


def normalize_email(raw: str) -> str:
    return raw.strip().lower()


def _has_at_least_two_words(full_name: str) -> bool:
    parts = [part for part in full_name.strip().split() if part]
    return len(parts) >= 2


def _is_valid_email(email: str) -> bool:
    return bool(re.match(EMAIL_REGEX, email.strip()))


def _is_phone_format_valid(phone: str) -> bool:
    return bool(re.match(PHONE_REGEX, phone.strip()))


def _has_correct_country_code(phone: str, country: str) -> bool:
    normalized = phone.strip()
    if country == "Colombia":
        return normalized.startswith("+57")
    return normalized.startswith("+1")


def _validate_phone_for_country(phone: str, country: str) -> bool:
    if not country or not _is_phone_format_valid(phone) or not _has_correct_country_code(
        phone, country
    ):
        return False
    digits = re.sub(r"\D", "", phone)
    dial_code = "57" if country == "Colombia" else "1"
    national_digits = digits[len(dial_code) :] if digits.startswith(dial_code) else digits
    return len(national_digits) >= 10


def _parse_date_of_birth(raw: str) -> date | None:
    if not raw or not raw.strip():
        return None
    try:
        if "T" in raw:
            parsed = datetime.fromisoformat(raw.replace("Z", "+00:00"))
            return parsed.date()
        return date.fromisoformat(raw.strip())
    except ValueError:
        return None


def calculate_age(date_of_birth: date, reference_date: datetime | None = None) -> int:
    ref = reference_date or datetime.now(timezone.utc)
    age = ref.year - date_of_birth.year
    if (ref.month, ref.day) < (date_of_birth.month, date_of_birth.day):
        age -= 1
    return age


def resolve_city_for_favorite_location(country: str, location_name: str) -> str | None:
    """Derive city from a canonical restaurant name for the given country."""
    normalized = location_name.strip()
    if not normalized or country not in LOCATIONS_BY_COUNTRY_AND_CITY:
        return None
    for city, locations in LOCATIONS_BY_COUNTRY_AND_CITY[country].items():
        if normalized in locations:
            return city
    return None


def validate_registration_payload(
    payload: dict[str, Any],
    *,
    reference_date: datetime | None = None,
) -> ValidationResult:
    """Return field-keyed errors using camelCase keys (context-31 D5/D18)."""
    errors: dict[str, str] = {}

    full_name = str(payload.get("fullName") or "").strip()
    email_raw = str(payload.get("email") or "")
    phone = str(payload.get("phone") or "").strip()
    country = str(payload.get("country") or "").strip()
    city = str(payload.get("city") or "").strip()
    favorite = payload.get("favoriteBrasalandLocation")
    favorite_location = (
        None if favorite is None or str(favorite).strip() == "" else str(favorite).strip()
    )
    dietary_raw = payload.get("dietaryPreferences")
    dietary_preferences = (
        list(dietary_raw) if isinstance(dietary_raw, list) else []
    )
    how_did_you_find_us = str(payload.get("howDidYouFindUs") or "").strip()
    date_of_birth_raw = str(payload.get("dateOfBirth") or "")
    accepts_terms = bool(payload.get("acceptsProgramTerms"))

    if not _has_at_least_two_words(full_name):
        errors["fullName"] = "Enter your full name (first and last name)"

    if not _is_valid_email(email_raw):
        errors["email"] = "Enter a valid email (example: <name@email.com>)"

    if not _validate_phone_for_country(phone, country):
        errors["phone"] = "Enter a valid phone number for the selected country"

    if not country:
        errors["country"] = "Select your country"

    if not favorite_location:
        errors["favoriteBrasalandLocation"] = "Select your favorite Brasaland location"
    elif country in LOCATIONS_BY_COUNTRY_AND_CITY:
        resolved_city = resolve_city_for_favorite_location(country, favorite_location)
        if not resolved_city:
            errors["favoriteBrasalandLocation"] = (
                "Select a valid Brasaland location for your country"
            )
        elif city and city != resolved_city:
            errors["favoriteBrasalandLocation"] = (
                "Select a valid Brasaland location for your country"
            )

    if how_did_you_find_us and how_did_you_find_us not in ALLOWED_DISCOVERY_CHANNELS:
        errors["howDidYouFindUs"] = "Select a valid option for how you found Brasaland"

    birth_date = _parse_date_of_birth(date_of_birth_raw)
    ref = reference_date or datetime.now(timezone.utc)
    if birth_date is None or calculate_age(birth_date, ref) < 18:
        errors["dateOfBirth"] = "You must be 18 or older to register for Brasa Points"

    if not accepts_terms:
        errors["acceptsProgramTerms"] = (
            "You must accept the Brasa Points program terms to continue"
        )

    for preference in dietary_preferences:
        if preference not in ALLOWED_DIETARY_PREFERENCES:
            errors["dietaryPreferences"] = "Select valid dietary preferences"
            break

    return ValidationResult(valid=len(errors) == 0, errors=errors)


def normalized_registration_fields(payload: dict[str, Any]) -> dict[str, Any]:
    """Extract normalized fields after validation succeeds."""
    dietary_raw = payload.get("dietaryPreferences")
    dietary_preferences = (
        [str(item) for item in dietary_raw] if isinstance(dietary_raw, list) else []
    )
    birth_date = _parse_date_of_birth(str(payload.get("dateOfBirth") or ""))
    if birth_date is None:
        raise ValueError("dateOfBirth is required")

    country = str(payload.get("country") or "").strip()
    favorite = payload.get("favoriteBrasalandLocation")
    favorite_location = (
        None if favorite is None or str(favorite).strip() == "" else str(favorite).strip()
    )
    resolved_city = (
        resolve_city_for_favorite_location(country, favorite_location)
        if favorite_location
        else None
    )
    if resolved_city is None:
        raise ValueError("favoriteBrasalandLocation is required")

    return {
        "full_name": str(payload.get("fullName") or "").strip(),
        "email": normalize_email(str(payload.get("email") or "")),
        "phone": str(payload.get("phone") or "").strip(),
        "country": country,
        "city": resolved_city,
        "favorite_brasaland_location": favorite_location,
        "dietary_preferences": dietary_preferences,
        "how_did_you_find_us": str(payload.get("howDidYouFindUs") or "").strip(),
        "date_of_birth": birth_date,
        "accepts_program_terms": bool(payload.get("acceptsProgramTerms")),
        "wants_email_offers": bool(payload.get("wantsEmailOffers")),
    }
