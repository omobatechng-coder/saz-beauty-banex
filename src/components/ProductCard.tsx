"use client";

import React from "react";
import Link from "next/link";
import { MessageCircle, Plus } from "lucide-react";
import type { Product } from "@/lib/types";
import { useEnquiry } from "./EnquiryProvider";
import { buildProductEnquiryUrl } from "@/lib/whatsapp";
import { trackAnonymousEvent } from "@/lib/analytics-client";

export function ProductCard({ product }: { product: Product }) {
  const { addItem, settings } = useEnquiry();

  const handleEnquireNow = () => {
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
      sizeVolume: product.size_volume || undefined,
    });
    window.open(url, "_blank", "noopener,noreferrer");
  };

  const handleAddToList = () => {
    trackAnonymousEvent({
      type: "add_to_list",
      productId: product.id,
      categorySlug: product.category_slug,
      brandSlug: product.brand_slug,
    });
    addItem({
      productId: product.id,
      slug: product.slug,
      name: product.name,
      brandName: product.brand_name,
      image: product.main_image,
      shade: product.shades?.[0]?.name || undefined,
    });
  };

  return (
    <article className="product-card">
      <Link href={`/product/${product.slug}`} className="product-card-media">
        <div className="product-badges">
          {product.stock_status === "confirmed_available" && (
            <span
              className="badge"
              style={{
                background: "rgba(232, 246, 238, 0.94)",
                color: "#1B6B42",
                border: "1px solid rgba(30, 126, 79, 0.3)",
              }}
            >
              Confirmed Available
            </span>
          )}
          {product.stock_status === "restocking_needed" && (
            <span className="badge badge-champagne">Restocking Soon</span>
          )}
          {product.stock_status === "discontinued" && (
            <span className="badge badge-neutral">Discontinued</span>
          )}
          {product.is_new_arrival === 1 && product.stock_status === "confirmation_required" && (
            <span className="badge badge-rose">New Arrival</span>
          )}
          {product.is_featured === 1 &&
            product.is_new_arrival === 0 &&
            product.stock_status === "confirmation_required" && (
              <span className="badge badge-champagne">Featured</span>
            )}
        </div>

        {product.main_image ? (
          <img
            src={product.main_image}
            alt={`${product.brand_name} ${product.name}`}
            loading="lazy"
          />
        ) : (
          <div
            style={{
              width: "100%",
              height: "100%",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              textAlign: "center",
              padding: "16px",
              color: "var(--text-muted)",
              fontSize: "12px",
              background: "var(--bg-ivory)",
              borderRadius: "10px",
            }}
          >
            Original photograph pending verification
          </div>
        )}
      </Link>

      <div className="product-card-body">
        <Link href={`/brand/${product.brand_slug}`} className="product-card-brand">
          {product.brand_name}
        </Link>

        <Link href={`/product/${product.slug}`} className="product-card-title">
          {product.name}
        </Link>

        <p className="product-card-desc">
          {product.short_description || product.description}
        </p>

        <div className="shade-preview-row">
          {product.shades && product.shades.length > 0 ? (
            <>
              {product.shades.slice(0, 6).map((shade, idx) => (
                <span
                  key={idx}
                  className="shade-dot"
                  title={shade.name}
                  style={{ backgroundColor: shade.hex }}
                />
              ))}
              {product.shades.length > 6 && (
                <span className="shade-more">+{product.shades.length - 6} shades</span>
              )}
            </>
          ) : product.size_volume ? (
            <span style={{ fontSize: "11.5px", color: "var(--text-muted)" }}>
              {product.product_type} • {product.size_volume}
            </span>
          ) : (
            <span style={{ fontSize: "11.5px", color: "var(--text-muted)" }}>
              {product.product_type || product.category_name}
            </span>
          )}
        </div>

        <div className="product-card-actions">
          <button
            type="button"
            className="btn btn-whatsapp"
            onClick={handleEnquireNow}
            aria-label={`Enquire on WhatsApp about ${product.brand_name} ${product.name}`}
          >
            <MessageCircle size={14} />
            Enquire on WhatsApp
          </button>
          <button
            type="button"
            className="btn btn-outline"
            onClick={handleAddToList}
            aria-label={`Add ${product.name} to Enquiry List`}
          >
            <Plus size={14} />
            Add to Enquiry List
          </button>
        </div>
      </div>
    </article>
  );
}
