"use client";

import React from "react";
import Link from "next/link";
import { MessageCircle, Plus } from "lucide-react";
import type { Bundle } from "@/lib/types";
import { useEnquiry } from "./EnquiryProvider";
import { buildBundleEnquiryUrl } from "@/lib/whatsapp";

export function BundleCard({ bundle }: { bundle: Bundle }) {
  const { addItem, settings } = useEnquiry();
  const products = bundle.products || [];

  const handleAddAll = () => {
    products.forEach((p) => {
      addItem({
        productId: p.id,
        slug: p.slug,
        name: p.name,
        brandName: p.brand_name,
        image: p.main_image,
        shade: p.shades?.[0]?.name || undefined,
      });
    });
  };

  const handleEnquireBundle = () => {
    const origin =
      typeof window !== "undefined" ? window.location.origin : "https://sazbeautybanex.com";
    const url = buildBundleEnquiryUrl({
      phone: settings.whatsapp_number,
      bundleName: bundle.name,
      products: products.map((p) => ({ name: p.name, brand_name: p.brand_name })),
      bundleUrl: `${origin}/bundles#${bundle.slug}`,
    });
    window.open(url, "_blank", "noopener,noreferrer");
  };

  return (
    <article className="bundle-card" id={bundle.slug}>
      <div className="bundle-header-img">
        <img src={bundle.image_url || "/images/editorial/cat-skincare.jpg"} alt={bundle.name} />
        <span
          className="badge badge-rose"
          style={{ position: "absolute", top: "14px", left: "14px" }}
        >
          {bundle.category_tag}
        </span>
      </div>

      <div className="bundle-body">
        <div style={{ fontSize: "11px", fontWeight: 700, letterSpacing: "0.14em", textTransform: "uppercase", color: "var(--accent-rose-deep)" }}>
          {bundle.tagline}
        </div>
        <h3 style={{ fontSize: "26px", margin: "6px 0 8px", lineHeight: 1.15 }}>
          {bundle.name}
        </h3>
        <p style={{ margin: 0, fontSize: "13.5px", color: "var(--text-secondary)" }}>
          {bundle.description}
        </p>

        <div className="bundle-items-list">
          <div style={{ fontSize: "11px", fontWeight: 700, letterSpacing: "0.12em", textTransform: "uppercase", color: "var(--text-muted)" }}>
            Included Verified Products ({products.length})
          </div>
          {products.map((p) => (
            <Link key={p.id} href={`/product/${p.slug}`} className="bundle-item-row">
              <img src={p.main_image} alt={p.name} className="bundle-item-thumb" />
              <div style={{ minWidth: 0 }}>
                <div style={{ fontSize: "10.5px", fontWeight: 700, color: "var(--accent-rose-deep)", textTransform: "uppercase" }}>
                  {p.brand_name}
                </div>
                <div
                  style={{
                    fontWeight: 600,
                    fontSize: "13px",
                    whiteSpace: "nowrap",
                    overflow: "hidden",
                    textOverflow: "ellipsis",
                  }}
                >
                  {p.name}
                </div>
              </div>
            </Link>
          ))}
        </div>

        <div style={{ marginTop: "auto", display: "flex", flexDirection: "column", gap: "8px" }}>
          <button
            type="button"
            className="btn btn-whatsapp btn-sm"
            style={{ width: "100%" }}
            onClick={handleEnquireBundle}
          >
            <MessageCircle size={15} />
            Enquire Combination on WhatsApp
          </button>
          <button
            type="button"
            className="btn btn-outline btn-sm"
            style={{ width: "100%" }}
            onClick={handleAddAll}
          >
            <Plus size={15} />
            Add All {products.length} Items to Enquiry List
          </button>
        </div>
      </div>
    </article>
  );
}
