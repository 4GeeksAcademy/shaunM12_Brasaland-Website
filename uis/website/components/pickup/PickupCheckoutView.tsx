"use client";

import { FormEvent, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";

import { usePickupCart } from "@/context/PickupCartProvider";
import {
  resolvePickupCheckoutFieldsCompleted,
  usePickupCheckoutAbandonment,
} from "@/hooks/usePickupCheckoutAbandonment";
import type { SupportedLanguage } from "@/lib/home-content";
import { cartItemCount } from "@/lib/pickup-cart";
import { pickupContent } from "@/lib/pickup-content";
import {
  createDemoOrderId,
  writeLastPickupOrder,
  type PickupOrderRecord,
} from "@/lib/pickup-order";
import { RESTAURANT_LOCATIONS } from "@/lib/restaurant-locations";
import { currentPagePath, track } from "@/lib/telemetry";

interface PickupCheckoutViewProps {
  language: SupportedLanguage;
}

export function PickupCheckoutView({
  language,
}: PickupCheckoutViewProps): React.JSX.Element {
  const router = useRouter();
  const { items, clearCart } = usePickupCart();
  const copy = pickupContent[language];
  const checkoutStartedRef = useRef(false);
  const [guestName, setGuestName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [locationId, setLocationId] = useState("");
  const [notes, setNotes] = useState("");

  const lineCount = items.length;
  const unitCount = useMemo(() => cartItemCount(items), [items]);
  const fieldsCompleted = useMemo(
    () =>
      resolvePickupCheckoutFieldsCompleted({
        guestName,
        email,
        phone,
        locationId,
        notes,
      }),
    [email, guestName, locationId, notes, phone],
  );

  usePickupCheckoutAbandonment({
    language,
    itemCount: lineCount,
    unitCount,
    fieldsCompleted,
    active: lineCount > 0,
  });

  useEffect(() => {
    if (lineCount === 0 || checkoutStartedRef.current) {
      return;
    }
    checkoutStartedRef.current = true;
    track("pickup_checkout_started", {
      page_path: currentPagePath(),
      language,
      item_count: lineCount,
      unit_count: unitCount,
    });
  }, [language, lineCount, unitCount]);

  const locationOptions = useMemo(
    () =>
      RESTAURANT_LOCATIONS.map((location) => ({
        value: String(location.id),
        label: `${location.name} · ${location.city}`,
      })),
    [],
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

  function handleSubmit(event: FormEvent<HTMLFormElement>): void {
    event.preventDefault();
    const selectedLocation = RESTAURANT_LOCATIONS.find(
      (location) => location.id === Number.parseInt(locationId, 10),
    );
    if (!selectedLocation || !guestName.trim() || !email.trim()) {
      return;
    }

    const order: PickupOrderRecord = {
      orderId: createDemoOrderId(),
      guestName: guestName.trim(),
      email: email.trim(),
      phone: phone.trim(),
      locationId: selectedLocation.id,
      locationName: selectedLocation.name,
      notes: notes.trim(),
      items: items.map((line) => ({ ...line })),
      placedAt: new Date().toISOString(),
    };

    writeLastPickupOrder(order);
    track("pickup_order_placed", {
      page_path: currentPagePath(),
      language,
      order_id: order.orderId,
      location_id: selectedLocation.id,
      item_count: lineCount,
      unit_count: unitCount,
      is_demo: true,
    });
    clearCart();
    router.push("/pickup/confirmation");
  }

  return (
    <section className="pickup-panel">
      <h1 className="pickup-title brand-display uppercase">{copy.checkoutTitle}</h1>
      <p className="pickup-notice">{copy.checkoutMockNotice}</p>

      <form className="pickup-form" onSubmit={handleSubmit}>
        <label className="pickup-field">
          <span>{copy.checkoutName}</span>
          <input
            required
            value={guestName}
            onChange={(event) => setGuestName(event.target.value)}
            autoComplete="name"
          />
        </label>

        <label className="pickup-field">
          <span>{copy.checkoutEmail}</span>
          <input
            required
            type="email"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            autoComplete="email"
          />
        </label>

        <label className="pickup-field">
          <span>{copy.checkoutPhone}</span>
          <input
            type="tel"
            value={phone}
            onChange={(event) => setPhone(event.target.value)}
            autoComplete="tel"
          />
        </label>

        <label className="pickup-field">
          <span>{copy.checkoutLocation}</span>
          <select
            required
            value={locationId}
            onChange={(event) => setLocationId(event.target.value)}
          >
            <option value="">{copy.checkoutLocationPlaceholder}</option>
            {locationOptions.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        </label>

        <label className="pickup-field">
          <span>{copy.checkoutNotes}</span>
          <textarea
            rows={3}
            value={notes}
            onChange={(event) => setNotes(event.target.value)}
            placeholder={copy.checkoutNotesPlaceholder}
          />
        </label>

        <div className="pickup-actions">
          <Link href="/pickup" className="button-secondary">
            {copy.checkoutBackCart}
          </Link>
          <button type="submit" className="button-primary">
            {copy.checkoutSubmit}
            <span aria-hidden="true">→</span>
          </button>
        </div>
      </form>
    </section>
  );
}
