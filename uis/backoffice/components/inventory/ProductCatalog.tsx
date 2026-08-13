"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import AddProductModal from "@/components/inventory/AddProductModal";
import ErrorState from "@/components/ui/ErrorState";
import {
  CATALOG_PAGE_SIZE,
  DEFAULT_STOCK_FILTER,
  StockFilter,
  catalogFiltersAreActive,
  filterCatalogProducts,
  groupCatalogByCategory,
  paginateGroupedProducts,
  summarizeStock,
} from "@/lib/inventory-catalog";
import {
  CATEGORY_LABELS,
  CATEGORY_ORDER,
  COUNTRY_LABELS,
  INPUT_CLASS,
  LABEL_CLASS,
  RESTAURANT_LOCATIONS,
  formatLocationLabel,
  getLocationsForCountry,
} from "@/lib/inventory-constants";
import { updateProductActive } from "@/lib/inventory";
import {
  StockLevel,
  getStockLevel,
  STOCK_LEVEL_CLASSES,
  STOCK_LEVEL_LABELS,
} from "@/lib/inventory-stock";
import { inventoryOrderPrefillHref } from "@/lib/query-params";
import { Product, ProductCountry } from "@/types/inventory";

interface ProductCatalogProps {
  products: Product[];
  loading: boolean;
  error: string | null;
  locationId: number;
  includeInactive: boolean;
  onLocationChange: (locationId: number) => void;
  onIncludeInactiveChange: (include: boolean) => void;
  onRetry: () => void;
  onRefresh: () => void;
}

const STOCK_FILTERS: { id: StockFilter; label: string }[] = [
  { id: "out", label: "Out" },
  { id: "low", label: "Low" },
  { id: "needs_attention", label: "Needs attention" },
  { id: "healthy", label: "Healthy" },
  { id: "all", label: "All stock" },
];

function formatStock(value: number, unit: string): string {
  const formatted = Number.isInteger(value) ? String(value) : value.toFixed(1);
  return `${formatted} ${unit}`;
}

function chipClass(active: boolean): string {
  return active
    ? "rounded-full border border-[color:var(--bo-accent)] bg-[color:var(--bo-tab-active-bg)] px-3 py-1.5 text-xs font-semibold uppercase tracking-[0.08em] text-[color:var(--bo-heading)]"
    : "rounded-full border border-[color:var(--bo-tab-idle-border)] px-3 py-1.5 text-xs font-semibold uppercase tracking-[0.08em] bo-muted hover:border-[color:var(--bo-accent-border)]";
}

function primaryActionForLevel(level: StockLevel): {
  orderType: "inbound" | "outbound";
  label: string;
} {
  if (level === "healthy") {
    return { orderType: "outbound", label: "Log usage" };
  }
  return { orderType: "inbound", label: "Restock" };
}

export default function ProductCatalog({
  products,
  loading,
  error,
  locationId,
  includeInactive,
  onLocationChange,
  onIncludeInactiveChange,
  onRetry,
  onRefresh,
}: ProductCatalogProps): React.JSX.Element {
  const [addModalOpen, setAddModalOpen] = useState(false);
  const [togglingId, setTogglingId] = useState<number | null>(null);
  const [toggleError, setToggleError] = useState<string | null>(null);
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("");
  const [stockFilter, setStockFilter] = useState<StockFilter>(DEFAULT_STOCK_FILTER);
  const [page, setPage] = useState(1);

  const selectedLocation = RESTAURANT_LOCATIONS.find(
    (location) => location.id === locationId,
  );
  const filters = useMemo(
    () => ({ query, category, stockFilter }),
    [category, query, stockFilter],
  );
  const filtersActive = catalogFiltersAreActive(filters);
  const summary = useMemo(() => summarizeStock(products), [products]);
  const filtered = useMemo(
    () => filterCatalogProducts(products, filters),
    [filters, products],
  );
  const grouped = useMemo(() => groupCatalogByCategory(filtered), [filtered]);
  const { pageGroups, total, totalPages, safePage } = useMemo(
    () => paginateGroupedProducts(grouped, page, CATALOG_PAGE_SIZE),
    [grouped, page],
  );

  useEffect(() => {
    setPage(1);
  }, [locationId, includeInactive, query, category, stockFilter]);

  useEffect(() => {
    if (page !== safePage) {
      setPage(safePage);
    }
  }, [page, safePage]);

  const clearFilters = (): void => {
    setQuery("");
    setCategory("");
    setStockFilter(DEFAULT_STOCK_FILTER);
  };

  const handleToggleActive = async (product: Product): Promise<void> => {
    setToggleError(null);
    setTogglingId(product.id);
    try {
      await updateProductActive(product.id, !product.is_active, locationId);
      onRefresh();
    } catch (caught) {
      setToggleError(
        caught instanceof Error ? caught.message : "Could not update catalogue status.",
      );
    } finally {
      setTogglingId(null);
    }
  };

  if (error) {
    return <ErrorState message={error} onRetry={onRetry} showHomeLink={false} />;
  }

  const rangeStart = total === 0 ? 0 : (safePage - 1) * CATALOG_PAGE_SIZE + 1;
  const rangeEnd = Math.min(safePage * CATALOG_PAGE_SIZE, total);

  return (
    <>
      <section className="space-y-4">
        <div className="flex flex-col gap-4 sm:flex-row sm:flex-wrap sm:items-end sm:justify-between">
          <label className="block w-full sm:max-w-md">
            <span className={LABEL_CLASS}>Restaurant</span>
            <select
              value={locationId}
              onChange={(event) => onLocationChange(Number(event.target.value))}
              className={INPUT_CLASS}
            >
              {(["CO", "US"] as ProductCountry[]).map((country) => (
                <optgroup key={country} label={COUNTRY_LABELS[country]}>
                  {getLocationsForCountry(country).map((location) => (
                    <option key={location.id} value={location.id}>
                      {location.name} — {location.city}
                    </option>
                  ))}
                </optgroup>
              ))}
            </select>
          </label>

          <div className="flex flex-wrap items-center gap-3">
            <label className="flex cursor-pointer items-center gap-2 text-sm bo-muted">
              <input
                type="checkbox"
                checked={includeInactive}
                onChange={(event) => onIncludeInactiveChange(event.target.checked)}
                className="rounded border-[color:var(--bo-input-border)] bg-[color:var(--bo-card)] text-[color:var(--bo-heading)] focus:ring-[color:var(--bo-focus-border)]"
              />
              Show discontinued
            </label>
            <button
              type="button"
              onClick={() => setAddModalOpen(true)}
              className="bo-btn-primary px-4 py-2 text-sm normal-case tracking-normal"
            >
              Add product
            </button>
          </div>
        </div>

        <div className="grid gap-3 sm:grid-cols-3">
          <button
            type="button"
            onClick={() => setStockFilter("out")}
            className={`rounded-xl border bg-[color:var(--bo-card)] px-4 py-3 text-left transition hover:border-[color:var(--bo-accent-border)] ${
              stockFilter === "out"
                ? "border-[color:var(--bo-accent)]"
                : "border-[color:var(--bo-card-border)]"
            }`}
          >
            <p className="text-xs uppercase tracking-[0.1em] bo-muted">Out of stock</p>
            <p className="mt-1 text-2xl font-semibold text-[color:var(--bo-heading)]">
              {loading ? "—" : summary.out}
            </p>
          </button>
          <button
            type="button"
            onClick={() => setStockFilter("low")}
            className={`rounded-xl border bg-[color:var(--bo-card)] px-4 py-3 text-left transition hover:border-[color:var(--bo-accent-border)] ${
              stockFilter === "low"
                ? "border-[color:var(--bo-accent)]"
                : "border-[color:var(--bo-card-border)]"
            }`}
          >
            <p className="text-xs uppercase tracking-[0.1em] bo-muted">Low stock</p>
            <p className="mt-1 text-2xl font-semibold text-[color:var(--bo-heading)]">
              {loading ? "—" : summary.low}
            </p>
          </button>
          <button
            type="button"
            onClick={() => setStockFilter(DEFAULT_STOCK_FILTER)}
            className={`rounded-xl border bg-[color:var(--bo-card)] px-4 py-3 text-left transition hover:border-[color:var(--bo-accent-border)] ${
              stockFilter === "needs_attention"
                ? "border-[color:var(--bo-accent)]"
                : "border-[color:var(--bo-card-border)]"
            }`}
          >
            <p className="text-xs uppercase tracking-[0.1em] bo-muted">Needs attention</p>
            <p className="mt-1 text-2xl font-semibold text-[color:var(--bo-heading)]">
              {loading ? "—" : summary.low + summary.out}
            </p>
            <p className="mt-1 text-xs bo-muted">
              {loading ? "…" : `${summary.out} out · ${summary.low} low`}
            </p>
          </button>
        </div>

        <div className="space-y-3 rounded-xl border border-[color:var(--bo-card-border)] bg-[color:var(--bo-card)] p-4">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
            <label className="block w-full sm:max-w-md">
              <span className={LABEL_CLASS}>Search</span>
              <input
                type="search"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="Name or SKU — optional"
                className={INPUT_CLASS}
              />
            </label>
            {filtersActive ? (
              <button
                type="button"
                onClick={clearFilters}
                className="bo-btn-secondary px-3 py-2 text-xs normal-case tracking-normal"
              >
                Clear filters
              </button>
            ) : null}
          </div>

          <div className="flex flex-wrap gap-2" role="group" aria-label="Stock filter">
            {STOCK_FILTERS.map((filter) => (
              <button
                key={filter.id}
                type="button"
                onClick={() => setStockFilter(filter.id)}
                className={chipClass(stockFilter === filter.id)}
              >
                {filter.label}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap gap-2" role="group" aria-label="Category filter">
            <button
              type="button"
              onClick={() => setCategory("")}
              className={chipClass(category === "")}
            >
              All categories
            </button>
            {CATEGORY_ORDER.map((item) => (
              <button
                key={item}
                type="button"
                onClick={() => setCategory(item === category ? "" : item)}
                className={chipClass(category === item)}
              >
                {CATEGORY_LABELS[item] ?? item}
              </button>
            ))}
          </div>
        </div>

        <div className="overflow-hidden rounded-xl border border-[color:var(--bo-card-border)] bg-[color:var(--bo-card)]">
          <div className="border-b border-[color:var(--bo-panel-border)] px-4 py-3 text-xs bo-muted">
            {loading
              ? "Loading products..."
              : selectedLocation
                ? `${total} match${total === 1 ? "" : "es"} · ${summary.total} at ${formatLocationLabel(locationId)} · showing ${rangeStart}–${rangeEnd}`
                : `${total} match${total === 1 ? "" : "es"} · showing ${rangeStart}–${rangeEnd}`}
          </div>

          {toggleError ? (
            <p className="border-b border-[color:var(--bo-error-border)] bg-[color:var(--bo-error-bg)] px-4 py-2 text-sm text-[color:var(--bo-error-fg)]">
              {toggleError}
            </p>
          ) : null}

          {loading ? (
            <p className="px-4 py-8 text-sm bo-muted">
              Fetching live stock for this restaurant…
            </p>
          ) : total === 0 ? (
            <div className="space-y-3 px-4 py-8 text-sm bo-muted">
              <p>
                {stockFilter === DEFAULT_STOCK_FILTER && !query.trim() && !category
                  ? "Nothing needs attention at this restaurant."
                  : "No products match these filters."}
                {includeInactive
                  ? ""
                  : " Try showing discontinued items if expected SKUs are missing."}
              </p>
              <button
                type="button"
                onClick={() => {
                  setQuery("");
                  setCategory("");
                  setStockFilter("all");
                }}
                className="bo-btn-secondary px-3 py-1.5 text-xs normal-case tracking-normal"
              >
                Show all stock
              </button>
            </div>
          ) : (
            <div className="overflow-x-auto">
              {pageGroups.map(({ category: groupCategory, items }) => (
                <div key={groupCategory}>
                  {!category ? (
                    <div className="bg-[color:var(--bo-input-bg)] px-4 py-2 text-xs font-semibold uppercase tracking-[0.1em] text-[color:var(--bo-accent-muted)]/80">
                      {CATEGORY_LABELS[groupCategory] ?? groupCategory}
                    </div>
                  ) : null}
                  <table className="bo-table">
                    <thead className="bg-[color:var(--bo-row-bg)] text-xs uppercase tracking-[0.08em] bo-muted">
                      <tr>
                        <th className="px-4 py-2 font-semibold">Product</th>
                        <th className="px-4 py-2 font-semibold">SKU</th>
                        <th className="px-4 py-2 font-semibold">Stock @ site</th>
                        <th className="px-4 py-2 font-semibold">Stock level</th>
                        <th className="px-4 py-2 font-semibold">Catalog</th>
                        <th className="px-4 py-2 font-semibold">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[color:var(--bo-row-border)]">
                      {items.map((product) => {
                        const level = getStockLevel(
                          product.current_stock,
                          product.min_stock_threshold,
                        );
                        const action = primaryActionForLevel(level);
                        return (
                          <tr
                            key={product.id}
                            className={`bo-fg-secondary ${!product.is_active ? "opacity-70" : ""}`}
                          >
                            <td className="px-4 py-3 font-medium text-[color:var(--bo-heading)]">
                              {product.name}
                            </td>
                            <td className="px-4 py-3 font-mono text-xs bo-muted">
                              {product.sku}
                            </td>
                            <td className="px-4 py-3 font-semibold text-[color:var(--bo-heading)]">
                              {formatStock(product.current_stock, product.unit)}
                            </td>
                            <td className="px-4 py-3">
                              <span
                                className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-semibold uppercase tracking-wide ${STOCK_LEVEL_CLASSES[level]}`}
                              >
                                {STOCK_LEVEL_LABELS[level]}
                              </span>
                            </td>
                            <td className="px-4 py-3">
                              <button
                                type="button"
                                disabled={togglingId === product.id}
                                onClick={() => void handleToggleActive(product)}
                                className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-semibold uppercase tracking-wide transition disabled:opacity-50 ${
                                  product.is_active
                                    ? "bo-badge-healthy hover:opacity-90"
                                    : "bg-[color:var(--bo-row-bg)] bo-muted ring-1 ring-[color:var(--bo-row-border)] hover:opacity-90"
                                }`}
                              >
                                {product.is_active ? "Active" : "Discontinued"}
                              </button>
                            </td>
                            <td className="px-4 py-3">
                              <Link
                                href={inventoryOrderPrefillHref(
                                  action.orderType,
                                  product.id,
                                  locationId,
                                )}
                                className={
                                  action.orderType === "inbound"
                                    ? "bo-btn-secondary border-[color:var(--bo-badge-healthy-ring)] text-[color:var(--bo-badge-healthy-fg)] normal-case tracking-normal"
                                    : "bo-btn-secondary normal-case tracking-normal"
                                }
                              >
                                {action.label}
                              </Link>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              ))}
            </div>
          )}

          {!loading && total > CATALOG_PAGE_SIZE ? (
            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[color:var(--bo-panel-border)] px-4 py-3">
              <p className="text-xs bo-muted">
                Page {safePage} of {totalPages}
              </p>
              <div className="flex gap-2">
                <button
                  type="button"
                  disabled={safePage <= 1}
                  onClick={() => setPage((current) => Math.max(1, current - 1))}
                  className="bo-btn-secondary px-3 py-1.5 text-xs normal-case tracking-normal disabled:opacity-50"
                >
                  Previous
                </button>
                <button
                  type="button"
                  disabled={safePage >= totalPages}
                  onClick={() => setPage((current) => Math.min(totalPages, current + 1))}
                  className="bo-btn-secondary px-3 py-1.5 text-xs normal-case tracking-normal disabled:opacity-50"
                >
                  Next
                </button>
              </div>
            </div>
          ) : null}
        </div>
      </section>

      <AddProductModal
        open={addModalOpen}
        onClose={() => setAddModalOpen(false)}
        onCreated={onRefresh}
      />
    </>
  );
}
