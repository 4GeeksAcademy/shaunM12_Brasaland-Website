"""Persistence helpers for Brasa Points registrations."""

from __future__ import annotations

from sqlalchemy.exc import IntegrityError
from sqlmodel import Session, select

from .models import BrasaPointsRegistrationRow
from .schemas import RegistrationCreateResponse, RegistrationRecord


class DuplicateRegistrationEmailError(Exception):
    """Raised when email already exists."""


def get_by_email(session: Session, email: str) -> BrasaPointsRegistrationRow | None:
    normalized = email.strip().lower()
    statement = select(BrasaPointsRegistrationRow).where(
        BrasaPointsRegistrationRow.email == normalized
    )
    return session.exec(statement).first()


def create_registration(
    session: Session,
    *,
    fields: dict,
) -> RegistrationCreateResponse:
    row = BrasaPointsRegistrationRow(**fields)
    session.add(row)
    try:
        session.commit()
    except IntegrityError as exc:
        session.rollback()
        raise DuplicateRegistrationEmailError from exc
    session.refresh(row)
    return RegistrationCreateResponse(id=row.id, created_at=row.created_at)


def list_registrations(session: Session) -> list[RegistrationRecord]:
    statement = select(BrasaPointsRegistrationRow).order_by(
        BrasaPointsRegistrationRow.created_at.desc()  # type: ignore[attr-defined]
    )
    rows = session.exec(statement).all()
    return [
        RegistrationRecord(
            full_name=row.full_name,
            email=row.email,
            phone=row.phone,
            country=row.country,
            city=row.city,
            favorite_brasaland_location=row.favorite_brasaland_location,
            dietary_preferences=list(row.dietary_preferences or []),
            how_did_you_find_us=row.how_did_you_find_us,
            date_of_birth=row.date_of_birth,
            accepts_program_terms=row.accepts_program_terms,
            wants_email_offers=row.wants_email_offers,
            created_at=row.created_at,
        )
        for row in rows
    ]


def truncate_registrations_for_tests(session: Session) -> None:
    """Delete all registration rows — pytest isolation only (D31)."""
    for row in session.exec(select(BrasaPointsRegistrationRow)).all():
        session.delete(row)
    session.commit()
