"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";

import {
  cartItemCount,
  mergeCartLine,
  readStoredCart,
  writeStoredCart,
  type PickupCartLine,
} from "@/lib/pickup-cart";

interface PickupCartContextValue {
  items: PickupCartLine[];
  itemCount: number;
  addItem: (line: PickupCartLine) => void;
  removeItem: (id: string) => void;
  setQuantity: (id: string, quantity: number) => void;
  clearCart: () => void;
}

const PickupCartContext = createContext<PickupCartContextValue | null>(null);

export function PickupCartProvider({
  children,
}: {
  children: React.ReactNode;
}): React.JSX.Element {
  const [items, setItems] = useState<PickupCartLine[]>([]);
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    setItems(readStoredCart());
    setHydrated(true);
  }, []);

  useEffect(() => {
    if (!hydrated) {
      return;
    }
    writeStoredCart(items);
  }, [hydrated, items]);

  const addItem = useCallback((line: PickupCartLine) => {
    setItems((current) => mergeCartLine(current, line));
  }, []);

  const removeItem = useCallback((id: string) => {
    setItems((current) => current.filter((line) => line.id !== id));
  }, []);

  const setQuantity = useCallback((id: string, quantity: number) => {
    setItems((current) => {
      if (quantity <= 0) {
        return current.filter((line) => line.id !== id);
      }
      return current.map((line) =>
        line.id === id ? { ...line, quantity } : line,
      );
    });
  }, []);

  const clearCart = useCallback(() => {
    setItems([]);
  }, []);

  const value = useMemo(
    () => ({
      items,
      itemCount: cartItemCount(items),
      addItem,
      removeItem,
      setQuantity,
      clearCart,
    }),
    [addItem, clearCart, items, removeItem, setQuantity],
  );

  return (
    <PickupCartContext.Provider value={value}>
      {children}
    </PickupCartContext.Provider>
  );
}

export function usePickupCart(): PickupCartContextValue {
  const context = useContext(PickupCartContext);
  if (!context) {
    throw new Error("usePickupCart must be used within PickupCartProvider");
  }
  return context;
}
