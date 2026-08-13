"""Resolve and validate supplier directory references for inbound orders."""

from __future__ import annotations

from suppliers import repository as suppliers_repository
from suppliers.models import SupplierResponse

from .constants import country_for_location
from .schemas import InboundOrderCreate

INVENTORY_TO_SUPPLIER_CATEGORY: dict[str, str] = {
    "meat": "meat",
    "seafood": "seafood",
    "produce": "vegetables_and_greens",
    "sauce": "sauces_and_seasonings",
    "beverage": "beverages",
    "packaging": "packaging",
    "cleaning": "cleaning_products",
}

LOCATION_TO_SUPPLIER_COUNTRY = {
    "CO": "Colombia",
    "US": "USA",
}

# Legacy spreadsheet labels → preferred inventory-aligned directory names.
SUPPLIER_NAME_ALIASES: dict[str, str] = {
    "Carnes del Valle S.A.S.": "Carnes del Valle S.A.",
    "Miami Meat Distributors LLC": "MiamiMeat Co.",
    "Miami Meat Co.": "MiamiMeat Co.",
    "Condimentos El Sabor": "Salsas Artesanales Ltda.",
    "Frigorífico Antioqueño": "Pacífico Seafood S.A.",
    "Empaques y Más": "Empaques Andinos Ltda.",
    "Verduras La Cosecha": "Frutas del Campo Ltda.",
    "Sunshine Produce FL": "Sunrise Produce Co.",
    "Latin Flavors Inc.": "Gulf Coast Flavors Inc.",
    "Distribuidora RefriCol": "Bebidas Andinas S.A.",
    "US Prime Meats LLC": "MiamiMeat Co.",
}

# Inventory beverage SKUs that procure from alcohol distributors (draft / wine / cocktails).
ALCOHOL_INVENTORY_SKUS: frozenset[str] = frozenset(
    {
        "BRS-BEV-016",
        "BRS-BEV-017",
        "BRS-BEV-018",
        "BRS-BEV-019",
        "BRS-BEV-020",
        "BRS-BEV-021",
        "BRS-BEV-022",
        "BRS-BEV-023",
        "BRS-BEV-024",
        "BRS-BEV-025",
        "BRS-BEV-026",
    }
)


def mapped_supplier_category(
    ingredient_category: str,
    *,
    ingredient_sku: str | None = None,
) -> str | None:
    """Map inventory category (and optional SKU) to a supplier directory category."""
    if ingredient_sku and ingredient_sku in ALCOHOL_INVENTORY_SKUS:
        return "alcohol"
    return INVENTORY_TO_SUPPLIER_CATEGORY.get(ingredient_category)


class SupplierNotFoundError(ValueError):
    """Raised when ``supplier_id`` or legacy name does not match the directory."""


class SupplierInactiveError(ValueError):
    """Raised when the supplier exists but is suspended."""


class SupplierCountryMismatchError(ValueError):
    """Raised when supplier country does not match the receiving location."""


def supplier_country_for_location(location_id: int) -> str:
    return LOCATION_TO_SUPPLIER_COUNTRY[country_for_location(location_id)]


def _normalize_name(value: str) -> str:
    return "".join(ch for ch in value.lower() if ch.isalnum())


def _supplier_matches_name(supplier: SupplierResponse, raw_name: str) -> bool:
    canonical = SUPPLIER_NAME_ALIASES.get(raw_name, raw_name)
    return _normalize_name(supplier.name) == _normalize_name(canonical) or (
        _normalize_name(canonical) in _normalize_name(supplier.name)
    )


def find_supplier_id_by_name(name: str, location_id: int) -> SupplierResponse | None:
    """Best-effort lookup for seed data and legacy inbound payloads."""
    country = supplier_country_for_location(location_id)
    for supplier in suppliers_repository.list_suppliers(country=country):
        if _supplier_matches_name(supplier, name):
            return supplier
    return None


def _validate_supplier_record(
    supplier: SupplierResponse,
    location_id: int,
    ingredient_category: str | None = None,
    *,
    ingredient_sku: str | None = None,
) -> None:
    expected_country = supplier_country_for_location(location_id)
    if supplier.country != expected_country:
        raise SupplierCountryMismatchError(
            f"Supplier '{supplier.name}' operates in {supplier.country}, "
            f"but location {location_id} requires {expected_country}."
        )
    if supplier.status != "active":
        raise SupplierInactiveError(
            f"Supplier '{supplier.name}' is {supplier.status} and cannot receive orders."
        )
    if ingredient_category is not None:
        mapped = mapped_supplier_category(
            ingredient_category,
            ingredient_sku=ingredient_sku,
        )
        if mapped is not None and mapped not in supplier.categories:
            raise SupplierNotFoundError(
                f"Supplier '{supplier.name}' does not supply category '{ingredient_category}'."
            )


def resolve_inbound_supplier(
    payload: InboundOrderCreate,
    *,
    ingredient_category: str | None = None,
    ingredient_sku: str | None = None,
) -> tuple[int, str]:
    """Return validated ``(supplier_id, supplier_name_snapshot)`` for a SupplyOrder."""
    supplier: SupplierResponse | None = None

    if payload.supplier_id is not None:
        supplier = suppliers_repository.get_supplier(payload.supplier_id)

    if supplier is None and payload.supplier_name:
        supplier = find_supplier_id_by_name(payload.supplier_name, payload.location_id)

    if supplier is None:
        raise SupplierNotFoundError("Supplier not found in directory.")

    _validate_supplier_record(
        supplier,
        payload.location_id,
        ingredient_category=ingredient_category,
        ingredient_sku=ingredient_sku,
    )
    return supplier.id, supplier.name
