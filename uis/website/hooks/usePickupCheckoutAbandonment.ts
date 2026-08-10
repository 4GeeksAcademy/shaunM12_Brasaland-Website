"use client";

import { useEffect, useRef } from "react";

import type { SupportedLanguage } from "@/lib/home-content";
import { currentPagePath, track } from "@/lib/telemetry";

const IDLE_MS = 120_000;

const CHECKOUT_FIELD_NAMES = [
  "guest_name",
  "email",
  "phone",
  "location_id",
  "notes",
] as const;

export type PickupCheckoutFieldName = (typeof CHECKOUT_FIELD_NAMES)[number];

interface UsePickupCheckoutAbandonmentOptions {
  language: SupportedLanguage;
  itemCount: number;
  unitCount: number;
  fieldsCompleted: PickupCheckoutFieldName[];
  active: boolean;
}

export function usePickupCheckoutAbandonment({
  language,
  itemCount,
  unitCount,
  fieldsCompleted,
  active,
}: UsePickupCheckoutAbandonmentOptions): void {
  const emittedRef = useRef(false);

  useEffect(() => {
    emittedRef.current = false;
  }, [itemCount, unitCount]);

  useEffect(() => {
    if (!active || itemCount === 0 || fieldsCompleted.length === 0) {
      return;
    }

    const timer = window.setTimeout(() => {
      if (emittedRef.current) {
        return;
      }
      emittedRef.current = true;
      track("pickup_checkout_abandoned", {
        page_path: currentPagePath(),
        language,
        item_count: itemCount,
        unit_count: unitCount,
        fields_completed: fieldsCompleted,
      });
    }, IDLE_MS);

    return () => {
      window.clearTimeout(timer);
    };
  }, [active, fieldsCompleted, itemCount, language, unitCount]);
}

export function resolvePickupCheckoutFieldsCompleted(input: {
  guestName: string;
  email: string;
  phone: string;
  locationId: string;
  notes: string;
}): PickupCheckoutFieldName[] {
  const completed: PickupCheckoutFieldName[] = [];
  if (input.guestName.trim()) {
    completed.push("guest_name");
  }
  if (input.email.trim()) {
    completed.push("email");
  }
  if (input.phone.trim()) {
    completed.push("phone");
  }
  if (input.locationId.trim()) {
    completed.push("location_id");
  }
  if (input.notes.trim()) {
    completed.push("notes");
  }
  return completed;
}
