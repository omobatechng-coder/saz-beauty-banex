"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { Check, MessageCircle, Minus, Plus, ShieldCheck, ZoomIn } from "lucide-react";
import type { Product } from "@/lib/types";
import { useEnquiry } from "./EnquiryProvider";
import { buildProductEnquiryUrl } from "@/lib/whatsapp";
import { trackAnonymousEvent } from "@/lib/analytics-client";

export function ProductDetailClient({ product }: { product: Product }) {
  const { addItem, settings } = useEnquiry();
  const images = [product.main_image, ...(product.gallery_images || [])].filter(Boolean);
  const [activeImage, setActiveImage] = useState(images[0] || "");
  const [zoomed, setZoomed] = useState(false);
  const [selectedShade, setSelectedShade] = useState(product.shades?.[0]?.name || "");
  const [qty, setQty] = useState(1);
  const [addedFeedback, setAddedFeedback] = useState(false);

  useEffect(() => {
    trackAnonymousEvent({
      type: "view",
      productId: product.id,
      categorySlug: product.category_slug,
      brandSlug: product.brand_slug,
    });
  }, [product.id, product.category_slug, product.brand_slug]);

  const handleEnquireWhatsApp = () => {
    trackAnonymousEvent({
      type: "whatsapp_enquiry",
      productId: product.id,
      categorySlug: product.category_slug,
      brandSlug: product.brand_slug,
    });
    const origin =
      typeof window !== "undefined" ? window.location.origin : "https://sazbeautybanex.com";
    const url = buildProductEnquiryUrl({
      phone: settings.whatsapp_number,
      productName: product.name,
      brandName: product.brand_name,
      productUrl: `${origin}/product/${product.slug}`,
      shade: selectedShade || undefined,
      sizeVolume: product.size_volume || undefined,
    });
    window.open(url, "_blank", "noopener,noreferrer");
  };

  const handleAddToEnquiry = () => {
    trackAnonymousEvent({
      type: "add_to_list",
      productId: product.id,
      categorySlug: product.category_slug,
      brandSlug: product.brand_slug,
    });
    addItem(
      {
        productId: product.id,
        slug: product.slug,
        name: product.name,
        brandName: product.brand_name,
        image: product.main_image,
        shade: selectedShade || undefined,
      },
      qty
    );
    setAddedFeedback(true);
    window.setTimeout(() => setAddedFeedback(false), 1800);
  };

  return (
    <div className="pdp-grid">
      {/* Left: Image Gallery with Zoom */}
      <div className="pdp-gallery">
        <div
          className={`pdp-main-frame ${zoomed ? "zoomed" : ""}`}
          onClick={() => setZoomed((z) => !z)}
          role="button"
          tabIndex={0}
          aria-label={zoomed ? "Zoom out product image" : "Zoom in product image"}
          onKeyDown={(e) => {
            if (e.key === "Enter" || e.key === " ") {
              e.preventDefault();
              setZoomed((z) => !z);
            }
          }}
        >
          {activeImage ? (
            <img src={activeImage} alt={`${product.brand_name} ${product.name}`} />
          ) : (
            <div style={{ color: "var(--text-muted)", fontSize: "14px", textAlign: "center" }}>
              Original product photograph pending verification.
            </div>
          )}
          <span
            style={{
              position: "absolute",
              bottom: "14px",
              right: "14px",
              display: "inline-flex",
              alignItems: "center",
              gap: "6px",
              padding: "6px 12px",
              borderRadius: "999px",
              background: "rgba(250, 248, 245, 0.9)",
              border: "1px solid var(--border-hairline)",
              fontSize: "11px",
              color: "var(--text-secondary)",
            }}
          >
            <ZoomIn size={13} />
            {zoomed ? "Click to reset" : "Click to zoom"}
          </span>
        </div>

        {images.length > 1 && (
          <div className="pdp-thumbs">
            {images.map((img, i) => (
              <button
                key={i}
                type="button"
                className={`pdp-thumb ${activeImage === img ? "active" : ""}`}
                onClick={() => {
                  setActiveImage(img);
                  setZoomed(false);
                }}
                aria-label={`View image ${i + 1}`}
              >
                <img src={img} alt={`${product.name} view ${i + 1}`} />
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Right: Product Information & WhatsApp Conversion (ZERO Prices) */}
      <div>
        <Link
          href={`/brand/${product.brand_slug}`}
          className="eyebrow"
          style={{ marginBottom: "4px" }}
        >
          {product.brand_name}
        </Link>

        <h1 className="pdp-title">{product.name}</h1>

        <div className="pdp-meta-row">
          <span className="badge badge-rose">{product.availability_status}</span>
          {product.product_type && (
            <span className="badge badge-champagne">{product.product_type}</span>
          )}
          {product.size_volume && (
            <span className="badge badge-neutral">Size: {product.size_volume}</span>
          )}
          {product.sku && (
            <span className="badge badge-neutral">SKU: {product.sku}</span>
          )}
        </div>

        <p style={{ fontSize: "15.5px", color: "var(--text-secondary)", lineHeight: 1.75, marginBottom: "24px" }}>
          {product.description}
        </p>

        {/* Shade / Variation Selector */}
        {product.shades && product.shades.length > 0 && (
          <div>
            <div style={{ fontSize: "12.5px", fontWeight: 700, letterSpacing: "0.08em", textTransform: "uppercase" }}>
              Available Shades / Variations:{" "}
              <span style={{ color: "var(--accent-rose-deep)", textTransform: "none", letterSpacing: 0 }}>
                {selectedShade || "Select a shade"}
              </span>
            </div>
            <div className="pdp-shades-grid">
              {product.shades.map((shade, idx) => (
                <button
                  key={`${shade.name}-${idx}`}
                  type="button"
                  className={`shade-swatch-btn ${selectedShade === shade.name ? "active" : ""}`}
                  onClick={() => setSelectedShade(shade.name)}
                >
                  <span
                    className="shade-dot"
                    style={{ backgroundColor: shade.hex, width: "16px", height: "16px" }}
                  />
                  <span>{shade.name}</span>
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Quantity + WhatsApp & Enquiry List Buttons */}
        <div
          style={{
            background: "var(--glass-bg-strong)",
            border: "1px solid var(--border-rose)",
            borderRadius: "var(--radius-md)",
            padding: "20px",
            marginTop: "12px",
          }}
        >
          <div
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              flexWrap: "wrap",
              gap: "12px",
              marginBottom: "16px",
            }}
          >
            <div>
              <div style={{ fontSize: "13px", fontWeight: 600, color: "var(--text-charcoal)" }}>
                WhatsApp Concierge Enquiry
              </div>
              <div style={{ fontSize: "12.5px", color: "var(--text-muted)" }}>
                Message our team directly to confirm availability, shade guidance &amp; ordering details.
              </div>
            </div>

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
              <span style={{ fontSize: "12px", color: "var(--text-muted)" }}>Qty</span>
              <button
                type="button"
                aria-label="Decrease quantity"
                onClick={() => setQty((n) => Math.max(1, n - 1))}
                style={{ border: "none", background: "transparent", display: "inline-flex" }}
              >
                <Minus size={14} />
              </button>
              <span style={{ fontWeight: 700, minWidth: "20px", textAlign: "center" }}>{qty}</span>
              <button
                type="button"
                aria-label="Increase quantity"
                onClick={() => setQty((n) => Math.min(99, n + 1))}
                style={{ border: "none", background: "transparent", display: "inline-flex" }}
              >
                <Plus size={14} />
              </button>
            </div>
          </div>

          <div style={{ display: "flex", flexWrap: "wrap", gap: "10px" }}>
            <button
              type="button"
              className="btn btn-whatsapp btn-lg"
              style={{ flex: "1 1 220px" }}
              onClick={handleEnquireWhatsApp}
              id="pdp-whatsapp-btn"
            >
              <MessageCircle size={17} />
              Enquire on WhatsApp
            </button>
            <button
              type="button"
              className="btn btn-primary btn-lg"
              style={{ flex: "1 1 200px" }}
              onClick={handleAddToEnquiry}
              id="pdp-add-enquiry-btn"
            >
              {addedFeedback ? <Check size={16} /> : <Plus size={16} />}
              {addedFeedback ? "Added to Enquiry List" : "Add to Enquiry List"}
            </button>
          </div>

          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: "8px",
              marginTop: "14px",
              fontSize: "12.5px",
              color: "var(--text-secondary)",
            }}
          >
            <ShieldCheck size={16} color="#9C5F6A" />
            <span>100% Authentic Original Product • Verified by Saz Beauty Banex</span>
          </div>
        </div>

        {/* Specifications & Verified Information */}
        <div className="pdp-info-box">
          <h2 style={{ fontSize: "22px", marginBottom: "14px" }}>Product Specifications</h2>
          <div className="pdp-specs-grid">
            <div>
              <div style={{ fontSize: "11px", textTransform: "uppercase", letterSpacing: "0.1em", color: "var(--text-muted)" }}>
                Brand
              </div>
              <div style={{ fontWeight: 600 }}>
                <Link href={`/brand/${product.brand_slug}`} style={{ color: "var(--accent-rose-deep)" }}>
                  {product.brand_name}
                </Link>
              </div>
            </div>
            <div>
              <div style={{ fontSize: "11px", textTransform: "uppercase", letterSpacing: "0.1em", color: "var(--text-muted)" }}>
                Category
              </div>
              <div style={{ fontWeight: 600 }}>
                <Link href={`/category/${product.category_slug}`}>{product.category_name}</Link>
                {product.subcategory_name && (
                  <>
                    {" / "}
                    <Link href={`/category/${product.subcategory_slug}`}>
                      {product.subcategory_name}
                    </Link>
                  </>
                )}
              </div>
            </div>
            {product.product_type && (
              <div>
                <div style={{ fontSize: "11px", textTransform: "uppercase", letterSpacing: "0.1em", color: "var(--text-muted)" }}>
                  Product Type
                </div>
                <div style={{ fontWeight: 600 }}>{product.product_type}</div>
              </div>
            )}
            {product.size_volume && (
              <div>
                <div style={{ fontSize: "11px", textTransform: "uppercase", letterSpacing: "0.1em", color: "var(--text-muted)" }}>
                  Size / Volume
                </div>
                <div style={{ fontWeight: 600 }}>{product.size_volume}</div>
              </div>
            )}
            {product.skin_type && (
              <div>
                <div style={{ fontSize: "11px", textTransform: "uppercase", letterSpacing: "0.1em", color: "var(--text-muted)" }}>
                  Suitable Skin Type
                </div>
                <div style={{ fontWeight: 600 }}>{product.skin_type}</div>
              </div>
            )}
            {product.skin_concern && (
              <div>
                <div style={{ fontSize: "11px", textTransform: "uppercase", letterSpacing: "0.1em", color: "var(--text-muted)" }}>
                  Key Focus
                </div>
                <div style={{ fontWeight: 600 }}>{product.skin_concern}</div>
              </div>
            )}
            <div>
              <div style={{ fontSize: "11px", textTransform: "uppercase", letterSpacing: "0.1em", color: "var(--text-muted)" }}>
                Stock Verification Status
              </div>
              <div
                style={{
                  fontWeight: 600,
                  color:
                    product.stock_status === "confirmed_available"
                      ? "#1B6B42"
                      : "var(--text-charcoal)",
                }}
              >
                {product.availability_status}
              </div>
            </div>
            {product.source_name && (
              <div>
                <div style={{ fontSize: "11px", textTransform: "uppercase", letterSpacing: "0.1em", color: "var(--text-muted)" }}>
                  Catalogue Record Source
                </div>
                <div style={{ fontWeight: 500, fontSize: "13px", color: "var(--text-secondary)" }}>
                  {product.source_name}
                </div>
              </div>
            )}
          </div>
        </div>

        {product.ingredients && (
          <div className="pdp-info-box">
            <h2 style={{ fontSize: "22px", marginBottom: "8px" }}>Verified Ingredients</h2>
            <p style={{ margin: 0, fontSize: "13.5px", color: "var(--text-secondary)", lineHeight: 1.7 }}>
              {product.ingredients}
            </p>
          </div>
        )}

        {product.usage_instructions && (
          <div className="pdp-info-box">
            <h2 style={{ fontSize: "22px", marginBottom: "8px" }}>How to Use</h2>
            <p style={{ margin: 0, fontSize: "14px", color: "var(--text-secondary)", lineHeight: 1.7 }}>
              {product.usage_instructions}
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
