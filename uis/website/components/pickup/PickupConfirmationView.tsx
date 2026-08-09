"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";

import type { SupportedLanguage } from "@/lib/home-content";
import { localizeCartLines } from "@/lib/pickup-cart";
import { pickupContent } from "@/lib/pickup-content";
import { readLastPickupOrder, type PickupOrderRecord } from "@/lib/pickup-order";

interface PickupConfirmationViewProps {
  language: SupportedLanguage;
}

export function PickupConfirmationView({
  language,
}: PickupConfirmationViewProps): React.JSX.Element {
  const copy = pickupContent[language];
  const [order, setOrder] = useState<PickupOrderRecord | null>(null);

  useEffect(() => {
    setOrder(readLastPickupOrder());
  }, []);

  const localizedItems = useMemo(
    () => (order ? localizeCartLines(order.items, language) : []),
    [order, language],
  );

  if (!order) {
    return (
      <section className="pickup-panel pickup-empty">
        <h1 className="pickup-title brand-display uppercase">{copy.confirmTitle}</h1>
        <p className="pickup-lead">{copy.cartEmptyBody}</p>
        <Link href="/menu" className="button-primary mt-6 inline-flex">
          {copy.confirmBackMenu}
          <span aria-hidden="true">→</span>
        </Link>
      </section>
    );
  }

  return (
    <section className="pickup-panel pickup-confirm">
      <p className="pickup-confirm-badge">{copy.confirmTitle}</p>
      <h1 className="pickup-title brand-display uppercase">
        {copy.confirmOrderId}
        {order.orderId}
      </h1>
      <p className="pickup-lead">{copy.confirmBody}</p>

      <dl className="pickup-confirm-meta">
        <div>
          <dt>{copy.confirmPickupAt}</dt>
          <dd>{order.locationName}</dd>
        </div>
        <div>
          <dt>{copy.checkoutName}</dt>
          <dd>{order.guestName}</dd>
        </div>
        <div>
          <dt>{copy.checkoutEmail}</dt>
          <dd>{order.email}</dd>
        </div>
      </dl>

      <div className="pickup-confirm-items">
        <h2 className="pickup-confirm-items-title">{copy.confirmItems}</h2>
        <ul className="pickup-line-list">
          {localizedItems.map((line) => (
            <li key={line.id} className="pickup-line-row">
              <div className="pickup-line-copy">
                <p className="pickup-line-name">
                  {line.quantity}× {line.name}
                </p>
                <p className="pickup-line-price">{line.priceLabel}</p>
              </div>
            </li>
          ))}
        </ul>
      </div>

      <p className="pickup-notice">{copy.confirmMockReminder}</p>

      <div className="pickup-actions">
        <Link href="/menu" className="button-secondary">
          {copy.confirmBackMenu}
        </Link>
        <Link href="/menu" className="button-primary">
          {copy.confirmNewOrder}
          <span aria-hidden="true">→</span>
        </Link>
      </div>
    </section>
  );
}
