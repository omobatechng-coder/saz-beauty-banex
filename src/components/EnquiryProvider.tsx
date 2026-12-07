"use client";

import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import type { EnquiryItem, SiteSettings } from "@/lib/types";

const STORAGE_KEY = "saz_beauty_enquiry_list_v1";

interface EnquiryContextValue {
  items: EnquiryItem[];
  totalCount: number;
  drawerOpen: boolean;
  setDrawerOpen: (open: boolean) => void;
  addItem: (item: Omit<EnquiryItem, "quantity">, qty?: number) => void;
  removeItem: (productId: number, shade?: string) => void;
  updateQuantity: (productId: number, shade: string | undefined, qty: number) => void;
  clearList: () => void;
  settings: SiteSettings;
  toastMessage: string | null;
  bump: boolean;
}

const EnquiryContext = createContext<EnquiryContextValue | null>(null);

export function EnquiryProvider({
  children,
  settings,
}: {
  children: React.ReactNode;
  settings: SiteSettings;
}) {
  const [items, setItems] = useState<EnquiryItem[]>([]);
  const [hydrated, setHydrated] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [bump, setBump] = useState(false);

  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) setItems(parsed);
      }
    } catch {
      // ignore storage errors
    }
    setHydrated(true);

    const onStorage = (e: StorageEvent) => {
      if (e.key === STORAGE_KEY && e.newValue) {
        try {
          const parsed = JSON.parse(e.newValue);
          if (Array.isArray(parsed)) setItems(parsed);
        } catch {
          // ignore
        }
      }
    };
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
    } catch {
      // ignore
    }
  }, [items, hydrated]);

  const showToast = useCallback((msg: string) => {
    setToastMessage(msg);
    setBump(true);
    window.setTimeout(() => setBump(false), 320);
    window.setTimeout(() => {
      setToastMessage((cur) => (cur === msg ? null : cur));
    }, 3000);
  }, []);

  const addItem = useCallback(
    (incoming: Omit<EnquiryItem, "quantity">, qty = 1) => {
      setItems((prev) => {
        const idx = prev.findIndex(
          (i) => i.productId === incoming.productId && (i.shade || "") === (incoming.shade || "")
        );
        if (idx >= 0) {
          const updated = [...prev];
          updated[idx] = { ...updated[idx], quantity: updated[idx].quantity + qty };
          return updated;
        }
        return [...prev, { ...incoming, quantity: Math.max(1, qty) }];
      });
      showToast(`Added "${incoming.name}" to your Enquiry List`);
    },
    [showToast]
  );

  const removeItem = useCallback((productId: number, shade?: string) => {
    setItems((prev) =>
      prev.filter(
        (i) => !(i.productId === productId && (i.shade || "") === (shade || ""))
      )
    );
  }, []);

  const updateQuantity = useCallback(
    (productId: number, shade: string | undefined, qty: number) => {
      if (qty <= 0) {
        removeItem(productId, shade);
        return;
      }
      setItems((prev) =>
        prev.map((i) =>
          i.productId === productId && (i.shade || "") === (shade || "")
            ? { ...i, quantity: Math.min(99, qty) }
            : i
        )
      );
    },
    [removeItem]
  );

  const clearList = useCallback(() => setItems([]), []);

  const totalCount = useMemo(
    () => items.reduce((sum, item) => sum + item.quantity, 0),
    [items]
  );

  return (
    <EnquiryContext.Provider
      value={{
        items,
        totalCount,
        drawerOpen,
        setDrawerOpen,
        addItem,
        removeItem,
        updateQuantity,
        clearList,
        settings,
        toastMessage,
        bump,
      }}
    >
      {children}
      {toastMessage && (
        <div className="saz-toast" role="status" aria-live="polite">
          <span>{toastMessage}</span>
          <button
            type="button"
            className="btn btn-soft btn-sm"
            style={{ padding: "5px 10px" }}
            onClick={() => setDrawerOpen(true)}
          >
            View List
          </button>
        </div>
      )}
    </EnquiryContext.Provider>
  );
}

export function useEnquiry() {
  const ctx = useContext(EnquiryContext);
  if (!ctx) {
    throw new Error("useEnquiry must be used inside EnquiryProvider");
  }
  return ctx;
}
