import type { PickupCartLine } from "@/lib/pickup-cart";

export const PICKUP_LAST_ORDER_KEY = "brasaland_pickup_last_order";

export interface PickupOrderRecord {
  orderId: string;
  guestName: string;
  email: string;
  phone: string;
  locationId: number;
  locationName: string;
  notes: string;
  items: PickupCartLine[];
  placedAt: string;
}

export function createDemoOrderId(): string {
  return `DEMO-${Date.now().toString(36).toUpperCase()}`;
}

export function readLastPickupOrder(): PickupOrderRecord | null {
  if (typeof window === "undefined") {
    return null;
  }
  try {
    const raw = window.sessionStorage.getItem(PICKUP_LAST_ORDER_KEY);
    if (!raw) {
      return null;
    }
    const parsed: unknown = JSON.parse(raw);
    return isPickupOrderRecord(parsed) ? parsed : null;
  } catch {
    return null;
  }
}

export function writeLastPickupOrder(order: PickupOrderRecord): void {
  window.sessionStorage.setItem(PICKUP_LAST_ORDER_KEY, JSON.stringify(order));
}

function isPickupOrderRecord(value: unknown): value is PickupOrderRecord {
  if (!value || typeof value !== "object") {
    return false;
  }
  const order = value as PickupOrderRecord;
  return (
    typeof order.orderId === "string" &&
    typeof order.guestName === "string" &&
    typeof order.email === "string" &&
    typeof order.locationId === "number" &&
    typeof order.locationName === "string" &&
    Array.isArray(order.items)
  );
}
