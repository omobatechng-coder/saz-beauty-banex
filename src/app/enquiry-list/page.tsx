"use client";

import React, { useState } from "react";
import Link from "next/link";
import { ChevronRight, MessageCircle, Minus, Plus, ShoppingBag, Trash2 } from "lucide-react";
import { useEnquiry } from "@/components/EnquiryProvider";
import { buildConsolidatedEnquiryUrl, formatPhoneDisplay } from "@/lib/whatsapp";

export default function EnquiryListPage() {
  const { items, totalCount, updateQuantity, removeItem, clearList, settings } = useEnquiry();
  const [customerNote, setCustomerNote] = useState("");

  const origin =
    typeof window !== "undefined" ? window.location.origin : "https://sazbeautybanex.com";

  const whatsappUrl = buildConsolidatedEnquiryUrl({
    phone: settings.whatsapp_number,
    items,
    origin,
    customerNote,
  });

  return (
    <>
      <section className="page-banner">
        <div className="container">
          <nav className="breadcrumbs" aria-label="Breadcrumb">
            <Link href="/">Home</Link>
            <ChevronRight size={13} />
            <span style={{ color: "var(--text-charcoal)", fontWeight: 600 }}>
              Product Enquiry List
            </span>
          </nav>
          <span className="eyebrow">Multi-Product WhatsApp Enquiry</span>
          <h1 className="section-title">Your Beauty Enquiry List</h1>
          <p className="section-subtitle">
            Review your selected products, adjust quantities and send one consolidated WhatsApp enquiry directly to Saz Beauty Banex ({formatPhoneDisplay(settings.whatsapp_number)}).
          </p>
        </div>
      </section>

      <section className="section-tight">
        <div className="container">
          {items.length === 0 ? (
            <div className="glass-panel" style={{ padding: "64px 28px", textAlign: "center" }}>
              <ShoppingBag size={42} color="#C78F99" style={{ margin: "0 auto 14px" }} />
              <h2 style={{ fontSize: "30px", marginBottom: "10px" }}>
                Your enquiry list is currently empty
              </h2>
              <p style={{ color: "var(--text-secondary)", maxWidth: "480px", margin: "0 auto 24px" }}>
                Browse our verified makeup, skincare, body care and hair care catalogue and add any products you would like to enquire about together.
              </p>
              <div style={{ display: "flex", justifyContent: "center", gap: "12px", flexWrap: "wrap" }}>
                <Link href="/shop" className="btn btn-primary btn-lg">
                  Explore All Products
                </Link>
                <Link href="/bundles" className="btn btn-outline btn-lg">
                  Browse Curated Bundles
                </Link>
              </div>
            </div>
          ) : (
            <div className="split-editorial" style={{ gridTemplateColumns: "1.45fr 1fr", alignItems: "start" }}>
              {/* Product List */}
              <div style={{ display: "flex", flexDirection: "column", gap: "14px" }}>
                {items.map((item) => (
                  <div
                    key={`${item.productId}-${item.shade || ""}`}
                    className="glass-panel"
                    style={{
                      padding: "16px",
                      borderRadius: "var(--radius-md)",
                      display: "flex",
                      gap: "16px",
                      alignItems: "center",
                    }}
                  >
                    <Link href={`/product/${item.slug}`} style={{ flexShrink: 0 }}>
                      <img
                        src={item.image}
                        alt={item.name}
                        style={{
                          width: "84px",
                          height: "92px",
                          objectFit: "contain",
                          background: "#ffffff",
                          border: "1px solid var(--border-hairline)",
                          borderRadius: "10px",
                          padding: "6px",
                        }}
                      />
                    </Link>

                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div
                        style={{
                          fontSize: "11px",
                          fontWeight: 700,
                          letterSpacing: "0.1em",
                          textTransform: "uppercase",
                          color: "var(--accent-rose-deep)",
                        }}
                      >
                        {item.brandName}
                      </div>
                      <Link
                        href={`/product/${item.slug}`}
                        style={{
                          fontFamily: "var(--font-serif)",
                          fontSize: "22px",
                          fontWeight: 600,
                          lineHeight: 1.2,
                          display: "block",
                        }}
                      >
                        {item.name}
                      </Link>
                      {item.shade && (
                        <div style={{ fontSize: "13px", color: "var(--text-muted)", marginTop: "4px" }}>
                          Shade / Variation: <strong>{item.shade}</strong>
                        </div>
                      )}

                      <div
                        style={{
                          display: "flex",
                          alignItems: "center",
                          gap: "16px",
                          marginTop: "12px",
                          flexWrap: "wrap",
                        }}
                      >
                        <div
                          style={{
                            display: "inline-flex",
                            alignItems: "center",
                            gap: "10px",
                            background: "#ffffff",
                            border: "1px solid var(--border-hairline)",
                            borderRadius: "999px",
                            padding: "4px 12px",
                          }}
                        >
                          <button
                            type="button"
                            aria-label="Decrease quantity"
                            onClick={() => updateQuantity(item.productId, item.shade, item.quantity - 1)}
                            style={{ border: "none", background: "transparent", display: "inline-flex" }}
                          >
                            <Minus size={14} />
                          </button>
                          <span style={{ fontWeight: 700, minWidth: "20px", textAlign: "center" }}>
                            {item.quantity}
                          </span>
                          <button
                            type="button"
                            aria-label="Increase quantity"
                            onClick={() => updateQuantity(item.productId, item.shade, item.quantity + 1)}
                            style={{ border: "none", background: "transparent", display: "inline-flex" }}
                          >
                            <Plus size={14} />
                          </button>
                        </div>

                        <button
                          type="button"
                          onClick={() => removeItem(item.productId, item.shade)}
                          style={{
                            border: "none",
                            background: "transparent",
                            color: "var(--text-muted)",
                            display: "inline-flex",
                            alignItems: "center",
                            gap: "5px",
                            fontSize: "13px",
                          }}
                        >
                          <Trash2 size={14} /> Remove
                        </button>
                      </div>
                    </div>
                  </div>
                ))}

                <div style={{ display: "flex", justifyContent: "space-between", marginTop: "6px" }}>
                  <Link href="/shop" className="btn btn-outline btn-sm">
                    Continue Browsing
                  </Link>
                  <button type="button" className="btn btn-soft btn-sm" onClick={clearList}>
                    Clear Entire List
                  </button>
                </div>
              </div>

              {/* Consolidated WhatsApp Summary Card */}
              <div className="glass-panel" style={{ padding: "28px", position: "sticky", top: "96px" }}>
                <span className="eyebrow">Consolidated Summary</span>
                <h2 style={{ fontSize: "28px", marginBottom: "8px" }}>
                  {totalCount} {totalCount === 1 ? "Product" : "Products"} Ready
                </h2>
                <p style={{ fontSize: "14px", color: "var(--text-secondary)", marginBottom: "18px" }}>
                  Clicking below opens WhatsApp with a cleanly formatted list of all selected products, brands, shades, quantities and links — no online payment or card checkout required.
                </p>

                <div className="form-field" style={{ marginBottom: "18px" }}>
                  <label className="form-label" htmlFor="full-enquiry-note">
                    Additional Notes (Optional)
                  </label>
                  <textarea
                    id="full-enquiry-note"
                    rows={3}
                    className="form-textarea"
                    placeholder="Add shade questions, Abuja delivery/pickup preference, or consultation notes..."
                    value={customerNote}
                    onChange={(e) => setCustomerNote(e.target.value)}
                  />
                </div>

                <a
                  href={whatsappUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn btn-whatsapp btn-lg"
                  style={{ width: "100%" }}
                  id="enquiry-page-send-whatsapp"
                >
                  <MessageCircle size={18} />
                  SEND ENQUIRY ON WHATSAPP
                </a>

                <p style={{ fontSize: "12px", color: "var(--text-muted)", marginTop: "14px", textAlign: "center" }}>
                  Direct to Saz Beauty Banex • {formatPhoneDisplay(settings.whatsapp_number)}
                </p>
              </div>
            </div>
          )}
        </div>
      </section>
    </>
  );
}
