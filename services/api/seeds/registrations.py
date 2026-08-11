"""Optional dev seed for Brasa Points registrations (context-31 D14 — manual run only)."""

from __future__ import annotations

from sqlmodel import Session

import config
from database import get_engine
from registrations.models import ensure_registrations_schema
from registrations.repository import create_registration, get_by_email


def _sample_fields(email: str) -> dict:
    return {
        "full_name": "Dev Sample User",
        "email": email.strip().lower(),
        "phone": "+57 300 111 2222",
        "country": "Colombia",
        "city": "Medellín",
        "favorite_brasaland_location": "Brasaland Medellín Centro",
        "dietary_preferences": ["No restrictions"],
        "how_did_you_find_us": "Social media",
        "date_of_birth": __import__("datetime").date(1990, 1, 15),
        "accepts_program_terms": True,
        "wants_email_offers": False,
    }


def seed_dev_registration(*, email: str = "dev.sample@example.com") -> None:
    if not config.DATABASE_URL:
        raise RuntimeError("DATABASE_URL must be set to seed registrations")

    normalized = email.strip().lower()
    with Session(get_engine()) as session:
        ensure_registrations_schema(session)
        if get_by_email(session, normalized) is not None:
            print(f"Registration already exists for {normalized}; skipping seed.")
            return
        create_registration(session, fields=_sample_fields(normalized))
        print(f"Seeded Brasa Points registration for {normalized}")


if __name__ == "__main__":
    seed_dev_registration()
