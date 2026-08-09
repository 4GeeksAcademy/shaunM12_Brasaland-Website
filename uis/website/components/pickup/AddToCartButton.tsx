"use client";

import { useEffect, useState } from "react";

import { usePickupCart } from "@/context/PickupCartProvider";
import { lineFromMenuItem } from "@/lib/pickup-cart";
import type { MenuItem } from "@/lib/brasaland-menu";
import type { SupportedLanguage } from "@/lib/home-content";
import { pickupContent } from "@/lib/pickup-content";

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
  const { addItem } = usePickupCart();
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
    addItem(lineFromMenuItem(sectionIndex, itemIndex, language));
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
