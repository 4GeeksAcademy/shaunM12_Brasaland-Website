import { describe, expect, it } from "vitest";
import {
  filterSuppliersForInbound,
  inventoryCategoryToSupplierCategory,
} from "@/lib/inventory-supplier-utils";
import { Supplier } from "@/types/suppliers";

function supplier(
  partial: Partial<Supplier> & Pick<Supplier, "id" | "name" | "country" | "categories">,
): Supplier {
  return {
    rate_per_unit: 1,
    currency: partial.country === "USA" ? "USD" : "COP",
    rate_updated_at: "2026-01-01T00:00:00+00:00",
    status: "active",
    ...partial,
  };
}

describe("inventory-supplier-utils", () => {
  it("maps seafood inventory to seafood suppliers", () => {
    expect(inventoryCategoryToSupplierCategory("seafood")).toBe("seafood");
  });

  it("maps alcohol beverage SKUs to alcohol suppliers", () => {
    expect(inventoryCategoryToSupplierCategory("beverage", "BRS-BEV-016")).toBe(
      "alcohol",
    );
    expect(inventoryCategoryToSupplierCategory("beverage", "BRS-BEV-001")).toBe(
      "beverages",
    );
  });

  it("filters inbound suppliers by country, status, and mapped category", () => {
    const suppliers = [
      supplier({
        id: 1,
        name: "Florida Gulf Seafood Co.",
        country: "USA",
        categories: ["seafood"],
      }),
      supplier({
        id: 2,
        name: "MiamiMeat Co.",
        country: "USA",
        categories: ["meat"],
      }),
      supplier({
        id: 3,
        name: "Florida Craft Distributing",
        country: "USA",
        categories: ["alcohol"],
      }),
      supplier({
        id: 4,
        name: "Pacífico Seafood S.A.",
        country: "Colombia",
        categories: ["seafood"],
      }),
    ];

    const seafoodUs = filterSuppliersForInbound(suppliers, "seafood", 8);
    expect(seafoodUs.map((row) => row.name)).toEqual(["Florida Gulf Seafood Co."]);

    const alcoholUs = filterSuppliersForInbound(
      suppliers,
      "beverage",
      8,
      "BRS-BEV-020",
    );
    expect(alcoholUs.map((row) => row.name)).toEqual(["Florida Craft Distributing"]);
  });
});
