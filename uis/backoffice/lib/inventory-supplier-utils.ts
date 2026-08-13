import { ProductCountry } from "@/types/inventory";
import { Supplier, SupplierCategory, SupplierCountry } from "@/types/suppliers";

const INVENTORY_TO_SUPPLIER_CATEGORY: Record<string, SupplierCategory> = {
  meat: "meat",
  seafood: "seafood",
  produce: "vegetables_and_greens",
  sauce: "sauces_and_seasonings",
  beverage: "beverages",
  packaging: "packaging",
  cleaning: "cleaning_products",
};

/** Draft beer / wine / cocktail batches — inventory category stays beverage. */
const ALCOHOL_INVENTORY_SKUS = new Set([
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
]);

export function locationToSupplierCountry(locationId: number): SupplierCountry {
  return locationId <= 7 ? "Colombia" : "USA";
}

export function inventoryCategoryToSupplierCategory(
  category: string,
  sku?: string | null,
): SupplierCategory | undefined {
  if (sku && ALCOHOL_INVENTORY_SKUS.has(sku)) {
    return "alcohol";
  }
  return INVENTORY_TO_SUPPLIER_CATEGORY[category];
}

export function filterSuppliersForInbound(
  suppliers: Supplier[],
  category: string,
  locationId: number,
  sku?: string | null,
): Supplier[] {
  const country = locationToSupplierCountry(locationId);
  const supplierCategory = inventoryCategoryToSupplierCategory(category, sku);
  return suppliers.filter((supplier) => {
    if (supplier.country !== country || supplier.status !== "active") {
      return false;
    }
    if (supplierCategory === undefined) {
      return true;
    }
    return supplier.categories.includes(supplierCategory);
  });
}

export function pickDefaultSupplier(
  suppliers: Supplier[],
  category: string,
  locationId: number,
  sku?: string | null,
): Supplier | undefined {
  const matches = filterSuppliersForInbound(suppliers, category, locationId, sku);
  return matches[0];
}

export function productCountryToSupplierCountry(
  country: ProductCountry | string,
): SupplierCountry {
  return country === "US" ? "USA" : "Colombia";
}
