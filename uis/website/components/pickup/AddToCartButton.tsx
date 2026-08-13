"use client";

import { useEffect, useState } from "react";

import { usePickupCart } from "@/context/PickupCartProvider";
import { lineFromMenuItem, stableMenuItemId } from "@/lib/pickup-cart";
import type { MenuItem } from "@/lib/brasaland-menu";
import type { SupportedLanguage } from "@/lib/home-content";
import { pickupContent } from "@/lib/pickup-content";
import { currentPagePath, track } from "@/lib/telemetry";

interface AddToCartButtonProps {
  sectionIndex: number;
  itemIndex: number;
  item: MenuItem;
  language: SupportedLanguage;
}

export function AddToCartButton({
  sectionIndex,
  itemIndex,
  item,
  language,
}: AddToCartButtonProps): React.JSX.Element {
  const { addItem, items } = usePickupCart();
  const copy = pickupContent[language];
  const [justAdded, setJustAdded] = useState(false);

  useEffect(() => {
    if (!justAdded) {
      return;
    }
    const timer = window.setTimeout(() => setJustAdded(false), 1400);
    return () => window.clearTimeout(timer);
  }, [justAdded]);

  function handleAdd(): void {
    const line = lineFromMenuItem(sectionIndex, itemIndex, language);
    const existing = items.find((cartLine) => cartLine.id === line.id);
    const quantityAfter = (existing?.quantity ?? 0) + line.quantity;
    addItem(line);
    track("pickup_cart_item_added", {
      page_path: currentPagePath(),
      language,
      product_key: stableMenuItemId(sectionIndex, itemIndex),
      section_index: sectionIndex,
      item_index: itemIndex,
      quantity_after: quantityAfter,
    });
    setJustAdded(true);
  }

  return (
    <button
      type="button"
      className={justAdded ? "pickup-add-btn pickup-add-btn-added" : "pickup-add-btn"}
      onClick={handleAdd}
      aria-label={`${copy.addToCart}: ${item.name}`}
    >
      {justAdded ? copy.addedToCart : copy.addToCart}
    </button>
  );
}
