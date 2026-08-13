import {
  Supplier,
  SupplierCategory,
  SupplierCountry,
  SupplierCreateInput,
  SupplierCurrency,
  SupplierStatus,
} from "@/types/suppliers";

export const SUPPLIER_CATEGORIES: SupplierCategory[] = [
  "meat",
  "seafood",
  "vegetables_and_greens",
  "sauces_and_seasonings",
  "beverages",
  "alcohol",
  "packaging",
  "cleaning_products",
  "dairy",
  "carbon_and_fuel",
];

export const CATEGORY_LABELS: Record<SupplierCategory, string> = {
  meat: "Meat",
  seafood: "Seafood",
  vegetables_and_greens: "Vegetables & greens",
  sauces_and_seasonings: "Sauces & seasonings",
  beverages: "Beverages",
  alcohol: "Alcohol",
  packaging: "Packaging",
  cleaning_products: "Cleaning products",
  dairy: "Dairy",
  carbon_and_fuel: "Charcoal & fuel",
};

/** Display-only unit for contract rates (API still stores rate_per_unit). */
export const CATEGORY_RATE_UNIT: Record<SupplierCategory, string> = {
  meat: "kg",
  seafood: "kg",
  vegetables_and_greens: "kg",
  sauces_and_seasonings: "kg",
  beverages: "L",
  alcohol: "L",
  packaging: "unit",
  cleaning_products: "unit",
  dairy: "L",
  carbon_and_fuel: "bag",
};

export const COUNTRY_OPTIONS: SupplierCountry[] = ["Colombia", "USA"];

export const MARKET_TABS: { id: SupplierCountry; label: string }[] = [
  { id: "Colombia", label: "Colombia" },
  { id: "USA", label: "United States" },
];

export const STATUS_LABELS: Record<SupplierStatus, string> = {
  active: "Active",
  suspended: "Suspended",
};

export function currencyForCountry(country: SupplierCountry): SupplierCurrency {
  return country === "Colombia" ? "COP" : "USD";
}

export function rateUnitForCategories(categories: SupplierCategory[]): string {
  const primary = categories[0];
  if (!primary) {
    return "unit";
  }
  return CATEGORY_RATE_UNIT[primary] ?? "unit";
}

export function formatSupplierRate(rate: number, currency: SupplierCurrency): string {
  if (currency === "USD") {
    return new Intl.NumberFormat("en-US", {
      style: "currency",
      currency: "USD",
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }).format(rate);
  }

  return `${new Intl.NumberFormat("es-CO", { maximumFractionDigits: 0 }).format(rate)} COP`;
}

export function formatContractRate(
  rate: number,
  currency: SupplierCurrency,
  categories: SupplierCategory[],
): string {
  const money = formatSupplierRate(rate, currency);
  const unit = rateUnitForCategories(categories);
  return `${money} / ${unit}`;
}

export function formatCategoryList(categories: SupplierCategory[]): string {
  return categories
    .map((category) => CATEGORY_LABELS[category] ?? category.replaceAll("_", " "))
    .join(", ");
}

export function emptySupplierFormForCountry(
  country: SupplierCountry,
): SupplierCreateInput {
  return {
    name: "",
    country,
    categories: ["meat"],
    rate_per_unit: 0,
    currency: currencyForCountry(country),
    status: "active",
    contact_email: "",
    notes: "",
  };
}

export const EMPTY_SUPPLIER_FORM: SupplierCreateInput =
  emptySupplierFormForCountry("Colombia");

export type { Supplier, SupplierCreateInput };
