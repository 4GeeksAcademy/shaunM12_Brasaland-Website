import { CATEGORY_ORDER } from "@/lib/inventory-constants";
import {
  getStockLevel,
  StockLevel,
} from "@/lib/inventory-stock";
import { Product } from "@/types/inventory";

export type StockFilter = "all" | "needs_attention" | "healthy" | "low" | "out";

export const DEFAULT_STOCK_FILTER: StockFilter = "needs_attention";

export const CATALOG_PAGE_SIZE = 25;

const STOCK_SEVERITY_RANK: Record<StockLevel, number> = {
  out: 0,
  low: 1,
  healthy: 2,
};

export interface StockSummary {
  healthy: number;
  low: number;
  out: number;
  total: number;
}

export interface CatalogFilters {
  query: string;
  category: string;
  stockFilter: StockFilter;
}

export function summarizeStock(products: Product[]): StockSummary {
  const summary: StockSummary = { healthy: 0, low: 0, out: 0, total: products.length };
  for (const product of products) {
    const level = getStockLevel(product.current_stock, product.min_stock_threshold);
    summary[level] += 1;
  }
  return summary;
}

export function matchesStockFilter(level: StockLevel, filter: StockFilter): boolean {
  if (filter === "all") {
    return true;
  }
  if (filter === "needs_attention") {
    return level === "low" || level === "out";
  }
  return level === filter;
}

export function catalogFiltersAreActive(filters: CatalogFilters): boolean {
  return (
    filters.query.trim() !== "" ||
    filters.category !== "" ||
    filters.stockFilter !== DEFAULT_STOCK_FILTER
  );
}

export function sortProductsByStockSeverity(products: Product[]): Product[] {
  return [...products].sort((a, b) => {
    const rankA = STOCK_SEVERITY_RANK[
      getStockLevel(a.current_stock, a.min_stock_threshold)
    ];
    const rankB = STOCK_SEVERITY_RANK[
      getStockLevel(b.current_stock, b.min_stock_threshold)
    ];
    if (rankA !== rankB) {
      return rankA - rankB;
    }
    return a.sku.localeCompare(b.sku);
  });
}

export function filterCatalogProducts(
  products: Product[],
  filters: CatalogFilters,
): Product[] {
  const needle = filters.query.trim().toLowerCase();
  const matched = products.filter((product) => {
    if (filters.category && product.category !== filters.category) {
      return false;
    }
    const level = getStockLevel(product.current_stock, product.min_stock_threshold);
    if (!matchesStockFilter(level, filters.stockFilter)) {
      return false;
    }
    if (!needle) {
      return true;
    }
    return (
      product.name.toLowerCase().includes(needle) ||
      product.sku.toLowerCase().includes(needle)
    );
  });

  if (filters.stockFilter === "all" || filters.stockFilter === "healthy") {
    return matched;
  }
  return sortProductsByStockSeverity(matched);
}

export function groupCatalogByCategory(
  products: Product[],
): { category: string; items: Product[] }[] {
  const byCategory = new Map<string, Product[]>();
  for (const product of products) {
    const list = byCategory.get(product.category) ?? [];
    list.push(product);
    byCategory.set(product.category, list);
  }

  const ordered: { category: string; items: Product[] }[] = [];
  for (const category of CATEGORY_ORDER) {
    const items = byCategory.get(category);
    if (!items?.length) {
      continue;
    }
    // Preserve severity order already applied to the filtered list.
    ordered.push({ category, items: [...items] });
    byCategory.delete(category);
  }

  for (const [category, items] of byCategory) {
    ordered.push({ category, items: [...items] });
  }

  return ordered;
}

/** Flatten grouped products in display order, then slice for pagination. */
export function paginateGroupedProducts(
  grouped: { category: string; items: Product[] }[],
  page: number,
  pageSize: number = CATALOG_PAGE_SIZE,
): {
  pageGroups: { category: string; items: Product[] }[];
  total: number;
  totalPages: number;
  safePage: number;
} {
  const flat = grouped.flatMap((group) =>
    group.items.map((item) => ({ category: group.category, item })),
  );
  const total = flat.length;
  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  const safePage = Math.min(Math.max(1, page), totalPages);
  const start = (safePage - 1) * pageSize;
  const slice = flat.slice(start, start + pageSize);

  const pageGroups: { category: string; items: Product[] }[] = [];
  for (const row of slice) {
    const last = pageGroups[pageGroups.length - 1];
    if (last && last.category === row.category) {
      last.items.push(row.item);
    } else {
      pageGroups.push({ category: row.category, items: [row.item] });
    }
  }

  return { pageGroups, total, totalPages, safePage };
}
