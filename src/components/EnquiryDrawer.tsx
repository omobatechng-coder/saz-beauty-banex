"use client";

import React, { useState } from "react";
import Link from "next/link";
import { MessageCircle, Minus, Plus, ShoppingBag, Trash2, X } from "lucide-react";
import { useEnquiry } from "./EnquiryProvider";
import { buildConsolidatedEnquiryUrl } from "@/lib/whatsapp";

export function EnquiryDrawer() {
  const {
    items,
    totalCount,
    drawerOpen,
    setDrawerOpen,
    updateQuantity,
    removeItem,
    clearList,
    settings,
  } = useEnquiry();
  const [note, setNote] = useState("");

  if (!drawerOpen) return null;

  const origin = typeof window !== "undefined" ? window.location.origin : "https://sazbeautybanex.com";
  const whatsappUrl = buildConsolidatedEnquiryUrl({
    phone: settings.whatsapp_number,
    items,
    origin,
    customerNote: note,
  });

  return (
    <>
      <div
        className="drawer-backdrop"
        onClick={() => setDrawerOpen(false)}
        aria-hidden="true"
      />
      <aside className="enquiry-drawer" role="dialog" aria-label="Product Enquiry List">
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            padding: "20px 22px",
            borderBottom: "1px solid var(--border-hairline)",
            background: "var(--glass-bg-strong)",
          }}
        >
          <div>
            <h2 style={{ fontSize: "24px", fontWeight: 600 }}>Your Enquiry List</h2>
            <p style={{ margin: "2px 0 0", fontSize: "12.5px", color: "var(--text-muted)" }}>
              {totalCount} {totalCount === 1 ? "item" : "items"} selected for WhatsApp enquiry
            </p>
          </div>
          <button
            type="button"
            className="icon-pill-btn"
            style={{ padding: "0 10px", height: "36px" }}
            onClick={() => setDrawerOpen(false)}
            aria-label="Close enquiry list"
          >
            <X size={18} />
          </button>
        </div>

        <div style={{ flex: 1, overflowY: "auto", padding: "18px 22px" }}>
          {items.length === 0 ? (
            <div style={{ textAlign: "center", padding: "54px 16px" }}>
              <ShoppingBag size={36} color="#C78F99" style={{ margin: "0 auto 14px" }} />
              <h3 style={{ fontSize: "24px", marginBottom: "8px" }}>
                Your enquiry list is empty
              </h3>
              <p style={{ fontSize: "14px", color: "var(--text-secondary)", marginBottom: "22px" }}>
                Browse our authentic beauty catalogue and add products to send one consolidated WhatsApp enquiry.
              </p>
              <Link
                href="/shop"
                className="btn btn-primary btn-sm"
                onClick={() => setDrawerOpen(false)}
              >
                Explore Products
              </Link>
            </div>
          ) : (
            <div style={{ display: "flex", flexDirection: "column", gap: "14px" }}>
              {items.map((item) => (
                <div
                  key={`${item.productId}-${item.shade || ""}`}
                  style={{
                    display: "flex",
                    gap: "12px",
                    padding: "12px",
                    background: "#ffffff",
                    border: "1px solid var(--border-hairline)",
                    borderRadius: "12px",
                  }}
                >
                  <Link
                    href={`/product/${item.slug}`}
                    onClick={() => setDrawerOpen(false)}
                    style={{ flexShrink: 0 }}
                  >
                    <img
                      src={item.image}
                      alt={item.name}
                      style={{
                        width: "68px",
                        height: "76px",
                        objectFit: "contain",
                        background: "#ffffff",
                        border: "1px solid var(--border-hairline)",
                        borderRadius: "8px",
                        padding: "4px",
                      }}
                    />
                  </Link>

                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div
                      style={{
                        fontSize: "10.5px",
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
                      onClick={() => setDrawerOpen(false)}
                      style={{
                        fontFamily: "var(--font-serif)",
                        fontSize: "17px",
                        fontWeight: 600,
                        lineHeight: 1.2,
                        display: "block",
                        marginBottom: "4px",
                      }}
                    >
                      {item.name}
                    </Link>
                    {item.shade && (
                      <div style={{ fontSize: "12px", color: "var(--text-muted)", marginBottom: "8px" }}>
                        Shade: {item.shade}
                      </div>
                    )}

                    <div
                      style={{
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "space-between",
                        marginTop: "8px",
                      }}
                    >
                      <div
                        style={{
                          display: "inline-flex",
                          alignItems: "center",
                          gap: "8px",
                          border: "1px solid var(--border-hairline)",
                          borderRadius: "999px",
                          padding: "3px 8px",
                        }}
                      >
                        <button
                          type="button"
                          aria-label="Decrease quantity"
                          onClick={() => updateQuantity(item.productId, item.shade, item.quantity - 1)}
                          style={{ border: "none", background: "transparent", display: "inline-flex" }}
                        >
                          <Minus size={13} />
                        </button>
                        <span style={{ fontSize: "13px", fontWeight: 600, minWidth: "18px", textAlign: "center" }}>
                          {item.quantity}
                        </span>
                        <button
                          type="button"
                          aria-label="Increase quantity"
                          onClick={() => updateQuantity(item.productId, item.shade, item.quantity + 1)}
                          style={{ border: "none", background: "transparent", display: "inline-flex" }}
                        >
                          <Plus size={13} />
                        </button>
                      </div>

                      <button
                        type="button"
                        onClick={() => removeItem(item.productId, item.shade)}
                        aria-label={`Remove ${item.name}`}
                        style={{
                          border: "none",
                          background: "transparent",
                          color: "var(--text-muted)",
                          display: "inline-flex",
                          alignItems: "center",
                          gap: "4px",
                          fontSize: "12px",
                        }}
                      >
                        <Trash2 size={14} /> Remove
                      </button>
                    </div>
                  </div>
                </div>
              ))}

              <div style={{ marginTop: "6px" }}>
                <label className="form-label" htmlFor="drawer-enquiry-note">
                  Optional Note (shade preferences, skin type, or delivery question)
                </label>
                <textarea
                  id="drawer-enquiry-note"
                  rows={2}
                  className="form-textarea"
                  placeholder="E.g. Please confirm availability for pickup at Banex Plaza..."
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  style={{ marginTop: "6px" }}
                />
              </div>
            </div>
          )}
        </div>

        {items.length > 0 && (
          <div
            style={{
              padding: "18px 22px",
              borderTop: "1px solid var(--border-hairline)",
              background: "var(--glass-bg-strong)",
              display: "flex",
              flexDirection: "column",
              gap: "10px",
            }}
          >
            <a
              href={whatsappUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="btn btn-whatsapp"
              style={{ width: "100%" }}
              id="drawer-send-whatsapp-btn"
            >
              <MessageCircle size={17} />
              SEND ENQUIRY ON WHATSAPP
            </a>
            <div style={{ display: "flex", gap: "8px" }}>
              <Link
                href="/enquiry-list"
                className="btn btn-outline btn-sm"
                style={{ flex: 1 }}
                onClick={() => setDrawerOpen(false)}
              >
                Full Review Page
              </Link>
              <button
                type="button"
                className="btn btn-soft btn-sm"
                onClick={clearList}
              >
                Clear All
              </button>
            </div>
          </div>
        )}
      </aside>
    </>
  );
}
