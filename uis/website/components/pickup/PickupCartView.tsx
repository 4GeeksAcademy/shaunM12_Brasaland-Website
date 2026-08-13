"use client";

import Link from "next/link";
import { useMemo } from "react";

import { usePickupCart } from "@/context/PickupCartProvider";
import type { SupportedLanguage } from "@/lib/home-content";
import { localizeCartLines } from "@/lib/pickup-cart";
import { pickupContent } from "@/lib/pickup-content";

interface PickupCartViewProps {
  language: SupportedLanguage;
}

export function PickupCartView({ language }: PickupCartViewProps): React.JSX.Element {
  const { items, removeItem, setQuantity, clearCart } = usePickupCart();
  const copy = pickupContent[language];
  const localizedItems = useMemo(
    () => localizeCartLines(items, language),
    [items, language],
  );

  if (items.length === 0) {
    return (
      <section className="pickup-panel pickup-empty">
        <h1 className="pickup-title brand-display uppercase">{copy.cartEmptyTitle}</h1>
        <p className="pickup-lead">{copy.cartEmptyBody}</p>
        <Link href="/menu" className="button-primary mt-6 inline-flex">
          {copy.cartBrowseMenu}
          <span aria-hidden="true">→</span>
        </Link>
      </section>
    );
  }

  return (
    <section className="pickup-panel">
      <h1 className="pickup-title brand-display uppercase">{copy.cartTitle}</h1>
      <p className="pickup-lead">{copy.cartSubtotalNote}</p>

      <ul className="pickup-line-list">
        {localizedItems.map((line) => (
          <li key={line.id} className="pickup-line-row">
            <div className="pickup-line-copy">
              <h2 className="pickup-line-name">{line.name}</h2>
              <p className="pickup-line-price">{line.priceLabel}</p>
            </div>
            <div className="pickup-line-actions">
              <label className="pickup-qty-label">
                <span className="sr-only">{copy.cartQuantity}</span>
                <input
                  className="pickup-qty-input"
                  type="number"
                  min={1}
                  max={99}
                  value={line.quantity}
                  onChange={(event) =>
                    setQuantity(line.id, Number.parseInt(event.target.value, 10) || 1)
                  }
                  aria-label={`${copy.cartQuantity} ${line.name}`}
                />
              </label>
              <button
                type="button"
                className="pickup-remove-btn"
                onClick={() => removeItem(line.id)}
              >
                {copy.cartRemove}
              </button>
            </div>
          </li>
        ))}
      </ul>

      <div className="pickup-actions">
        <button type="button" className="button-secondary" onClick={() => clearCart()}>
          {copy.cartClear}
        </button>
        <Link href="/menu" className="button-secondary">
          {copy.cartBrowseMenu}
        </Link>
        <Link href="/pickup/checkout" className="button-primary">
          {copy.cartProceedCheckout}
          <span aria-hidden="true">→</span>
        </Link>
      </div>
    </section>
  );
}
