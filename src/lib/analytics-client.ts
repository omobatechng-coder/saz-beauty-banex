"use client";

export function trackAnonymousEvent(payload: {
  type: "view" | "whatsapp_enquiry" | "add_to_list" | "category_view" | "brand_view" | "search";
  productId?: number;
  categorySlug?: string;
  brandSlug?: string;
  query?: string;
  resultsCount?: number;
}) {
  if (typeof window === "undefined") return;
  try {
    const body = JSON.stringify(payload);
    if (navigator.sendBeacon) {
      const blob = new Blob([body], { type: "application/json" });
      navigator.sendBeacon("/api/analytics/track", blob);
    } else {
      fetch("/api/analytics/track", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body,
        keepalive: true,
      }).catch(() => {});
    }
  } catch {
    // non-blocking
  }
}
