"use client";

import Link from "next/link";

import { usePickupCart } from "@/context/PickupCartProvider";
import type { SupportedLanguage } from "@/lib/home-content";
import { pickupContent } from "@/lib/pickup-content";

interface PickupCartBarProps {
  language: SupportedLanguage;
}

export function PickupCartBar({ language }: PickupCartBarProps): React.JSX.Element | null {
  const { itemCount, clearCart } = usePickupCart();
  const copy = pickupContent[language];

  if (itemCount === 0) {
    return null;
  }

  return (
    <aside className="pickup-cart-bar" aria-label={copy.cartBarLabel}>
      <div className="site-container pickup-cart-bar-inner">
        <p className="pickup-cart-bar-copy">
          <span className="pickup-cart-bar-count">{itemCount}</span>
          {language === "en"
            ? ` item${itemCount === 1 ? "" : "s"} in demo cart`
            : ` plato${itemCount === 1 ? "" : "s"} en carrito demo`}
        </p>
        <div className="pickup-cart-bar-actions">
          <button
            type="button"
            className="button-secondary pickup-cart-bar-clear"
            onClick={() => clearCart()}
          >
            {copy.cartBarClear}
          </button>
          <Link href="/pickup" className="button-primary pickup-cart-bar-cta">
            {copy.cartBarCheckout}
            <span aria-hidden="true">→</span>
          </Link>
        </div>
      </div>
    </aside>
  );
}
