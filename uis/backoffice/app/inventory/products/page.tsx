"use client";

import { useCallback, useEffect, useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import InventoryPageShell from "@/components/inventory/InventoryPageShell";
import ProductCatalog from "@/components/inventory/ProductCatalog";
import { useApiState } from "@/hooks/useApiState";
import { fetchProducts } from "@/lib/inventory";
import {
  INVENTORY_PREFILL_PARAMS,
  parseInventoryLocationId,
} from "@/lib/query-params";
import { track, rememberLastLocationId } from "@/lib/telemetry";
import { Product } from "@/types/inventory";

export default function InventoryProductsPage(): React.JSX.Element {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const locationFromUrl = parseInventoryLocationId(
    searchParams.get(INVENTORY_PREFILL_PARAMS.locationId),
  );

  const [locationId, setLocationId] = useState(locationFromUrl);
  const [includeInactive, setIncludeInactive] = useState(false);
  const { data, state, error, execute } = useApiState<Product[]>([]);
  const products = data ?? [];
  const loading = state === "idle" || state === "loading";

  useEffect(() => {
    setLocationId(locationFromUrl);
  }, [locationFromUrl]);

  useEffect(() => {
    if (searchParams.get(INVENTORY_PREFILL_PARAMS.locationId)) {
      return;
    }
    const params = new URLSearchParams(searchParams.toString());
    params.set(INVENTORY_PREFILL_PARAMS.locationId, String(locationId));
    router.replace(`${pathname}?${params.toString()}`, { scroll: false });
  }, [locationId, pathname, router, searchParams]);

  const loadProducts = useCallback(async () => {
    try {
      await execute(() =>
        fetchProducts({ locationId, includeInactive }),
      );
    } catch {
      // useApiState captures the error for ProductCatalog.
    }
  }, [execute, includeInactive, locationId]);

  useEffect(() => {
    void loadProducts();
  }, [loadProducts]);

  useEffect(() => {
    rememberLastLocationId(locationId);
  }, [locationId]);

  const handleLocationChange = useCallback(
    (nextLocationId: number) => {
      if (nextLocationId !== locationId) {
        track("location_filter_applied", {
          location_id: nextLocationId,
          previous_location_id: locationId,
          page_path: "/inventory/products",
        });
      }
      setLocationId(nextLocationId);
      const params = new URLSearchParams(searchParams.toString());
      params.set(INVENTORY_PREFILL_PARAMS.locationId, String(nextLocationId));
      router.replace(`${pathname}?${params.toString()}`, { scroll: false });
    },
    [locationId, pathname, router, searchParams],
  );

  useEffect(() => {
    if (loading || error) {
      return;
    }
    track("ingredient_list_viewed", {
      location_id: locationId,
      product_count: products.length,
      view_source: "backoffice",
    });
  }, [error, loading, locationId, products.length]);

  return (
    <InventoryPageShell
      eyebrow="Inventory"
      title="Stock Control"
      description="Browse ingredients by restaurant, spot low and out-of-stock items, and jump to inbound or outbound when you need to adjust levels."
    >
      <ProductCatalog
        products={products}
        loading={loading}
        error={error || null}
        locationId={locationId}
        includeInactive={includeInactive}
        onLocationChange={handleLocationChange}
        onIncludeInactiveChange={setIncludeInactive}
        onRetry={loadProducts}
        onRefresh={loadProducts}
      />
    </InventoryPageShell>
  );
}
