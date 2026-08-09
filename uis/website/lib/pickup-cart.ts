import {
  brasalandMenu,
  getMenuPrice,
  type MenuItem,
} from "@/lib/brasaland-menu";
import type { SupportedLanguage } from "@/lib/home-content";

export const PICKUP_CART_STORAGE_KEY = "brasaland_pickup_cart";

export interface PickupCartLine {
  id: string;
  sectionIndex: number;
  itemIndex: number;
  quantity: number;
  /** Legacy rows persisted before locale-aware cart keys. */
  name?: string;
  priceLabel?: string;
  sectionId?: string;
}

export interface LocalizedCartLine extends PickupCartLine {
  name: string;
  priceLabel: string;
}

export function stableMenuItemId(sectionIndex: number, itemIndex: number): string {
  return `s${sectionIndex}:i${itemIndex}`;
}

export function resolveMenuItem(
  sectionIndex: number,
  itemIndex: number,
  language: SupportedLanguage,
): MenuItem | undefined {
  return brasalandMenu[language].sections[sectionIndex]?.items[itemIndex];
}

export function lineFromMenuItem(
  sectionIndex: number,
  itemIndex: number,
  language: SupportedLanguage,
): PickupCartLine {
  return {
    id: stableMenuItemId(sectionIndex, itemIndex),
    sectionIndex,
    itemIndex,
    quantity: 1,
  };
}

export function localizeCartLine(
  line: PickupCartLine,
  language: SupportedLanguage,
): LocalizedCartLine {
  const item = resolveMenuItem(line.sectionIndex, line.itemIndex, language);
  if (item) {
    return {
      ...line,
      name: item.name,
      priceLabel: getMenuPrice(item, language),
    };
  }

  return {
    ...line,
    name: line.name ?? "Menu item",
    priceLabel: line.priceLabel ?? "",
  };
}

export function localizeCartLines(
  lines: PickupCartLine[],
  language: SupportedLanguage,
): LocalizedCartLine[] {
  return lines.map((line) => localizeCartLine(line, language));
}

export function readStoredCart(): PickupCartLine[] {
  if (typeof window === "undefined") {
    return [];
  }
  try {
    const raw = window.localStorage.getItem(PICKUP_CART_STORAGE_KEY);
    if (!raw) {
      return [];
    }
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) {
      return [];
    }
    return parsed.filter(isPickupCartLine).map(migrateLegacyCartLine).filter(Boolean) as PickupCartLine[];
  } catch {
    return [];
  }
}

export function writeStoredCart(lines: PickupCartLine[]): void {
  window.localStorage.setItem(PICKUP_CART_STORAGE_KEY, JSON.stringify(lines));
}

function migrateLegacyCartLine(line: PickupCartLine): PickupCartLine | null {
  if (
    typeof line.sectionIndex === "number" &&
    typeof line.itemIndex === "number" &&
    line.sectionIndex >= 0 &&
    line.itemIndex >= 0
  ) {
    return line;
  }

  if (!line.sectionId || !line.name) {
    return null;
  }

  const sectionIndex = brasalandMenu.en.sections.findIndex(
    (section) => section.id === line.sectionId,
  );
  if (sectionIndex < 0) {
    return null;
  }

  const itemIndex = brasalandMenu.en.sections[sectionIndex]?.items.findIndex(
    (item) => item.name === line.name,
  );
  if (itemIndex == null || itemIndex < 0) {
    return null;
  }

  return {
    id: stableMenuItemId(sectionIndex, itemIndex),
    sectionIndex,
    itemIndex,
    quantity: line.quantity,
  };
}

function isPickupCartLine(value: unknown): value is PickupCartLine {
  if (!value || typeof value !== "object") {
    return false;
  }
  const line = value as PickupCartLine;
  const hasStableKey =
    typeof line.sectionIndex === "number" &&
    typeof line.itemIndex === "number" &&
    line.sectionIndex >= 0 &&
    line.itemIndex >= 0;
  const hasLegacyKey =
    typeof line.name === "string" &&
    typeof line.priceLabel === "string" &&
    typeof line.sectionId === "string";
  return (
    typeof line.id === "string" &&
    typeof line.quantity === "number" &&
    line.quantity > 0 &&
    (hasStableKey || hasLegacyKey)
  );
}

export function cartItemCount(lines: PickupCartLine[]): number {
  return lines.reduce((total, line) => total + line.quantity, 0);
}

export function mergeCartLine(
  lines: PickupCartLine[],
  incoming: PickupCartLine,
): PickupCartLine[] {
  const existing = lines.find((line) => line.id === incoming.id);
  if (!existing) {
    return [...lines, incoming];
  }
  return lines.map((line) =>
    line.id === incoming.id
      ? { ...line, quantity: line.quantity + incoming.quantity }
      : line,
  );
}
