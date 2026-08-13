import { describe, expect, it } from "vitest";
import {
  catalogFiltersAreActive,
  filterCatalogProducts,
  groupCatalogByCategory,
  matchesStockFilter,
  paginateGroupedProducts,
  summarizeStock,
  DEFAULT_STOCK_FILTER,
} from "@/lib/inventory-catalog";
import { parseInventoryLocationId } from "@/lib/query-params";
import { Product } from "@/types/inventory";

function product(partial: Partial<Product> & Pick<Product, "id" | "name" | "sku">): Product {
  return {
    unit: "kg",
    category: "meat",
    country: "CO",
    is_active: true,
    current_stock: 20,
    min_stock_threshold: 10,
    ...partial,
  };
}

describe("inventory-catalog", () => {
  const catalog = [
    product({ id: 1, name: "Chicken", sku: "BRS-CHK-001", current_stock: 40 }),
    product({
      id: 2,
      name: "House lager",
      sku: "BRS-BEV-016",
      category: "beverage",
      unit: "litre",
      current_stock: 5,
      min_stock_threshold: 10,
    }),
    product({
      id: 3,
      name: "Shrimp",
      sku: "BRS-SEA-001",
      category: "seafood",
      current_stock: 0,
    }),
  ];

  it("summarizes stock levels for the selected restaurant", () => {
    expect(summarizeStock(catalog)).toEqual({
      healthy: 1,
      low: 1,
      out: 1,
      total: 3,
    });
  });

  it("defaults needs attention and sorts out before low", () => {
    expect(DEFAULT_STOCK_FILTER).toBe("needs_attention");
    const rows = filterCatalogProducts(catalog, {
      query: "",
      category: "",
      stockFilter: "needs_attention",
    });
    expect(rows.map((row) => row.sku)).toEqual(["BRS-SEA-001", "BRS-BEV-016"]);
  });

  it("supports optional name or sku search", () => {
    const byName = filterCatalogProducts(catalog, {
      query: "lager",
      category: "",
      stockFilter: "all",
    });
    expect(byName).toHaveLength(1);
    expect(byName[0]?.sku).toBe("BRS-BEV-016");

    const bySku = filterCatalogProducts(catalog, {
      query: "sea",
      category: "seafood",
      stockFilter: "all",
    });
    expect(bySku).toHaveLength(1);
  });

  it("paginates grouped products in display order", () => {
    const grouped = groupCatalogByCategory(catalog);
    const page1 = paginateGroupedProducts(grouped, 1, 2);
    expect(page1.total).toBe(3);
    expect(page1.totalPages).toBe(2);
    expect(page1.pageGroups.flatMap((group) => group.items)).toHaveLength(2);
  });

  it("matches stock filter modes", () => {
    expect(matchesStockFilter("out", "needs_attention")).toBe(true);
    expect(matchesStockFilter("healthy", "needs_attention")).toBe(false);
    expect(matchesStockFilter("low", "low")).toBe(true);
  });

  it("treats default needs-attention as inactive filters", () => {
    expect(
      catalogFiltersAreActive({
        query: "",
        category: "",
        stockFilter: DEFAULT_STOCK_FILTER,
      }),
    ).toBe(false);
    expect(
      catalogFiltersAreActive({
        query: "chicken",
        category: "",
        stockFilter: DEFAULT_STOCK_FILTER,
      }),
    ).toBe(true);
  });
});

describe("parseInventoryLocationId", () => {
  it("parses valid restaurant ids and falls back otherwise", () => {
    expect(parseInventoryLocationId("3")).toBe(3);
    expect(parseInventoryLocationId("99")).toBe(1);
    expect(parseInventoryLocationId(null, 8)).toBe(8);
  });
});
