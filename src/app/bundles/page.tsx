import React from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { ChevronRight, MessageCircle } from "lucide-react";
import { getBundlesWithProducts, getSiteSettings } from "@/lib/db";
import { BundleCard } from "@/components/BundleCard";
import { buildWhatsAppUrl } from "@/lib/whatsapp";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Beauty Combinations & Bundles",
  description:
    "Discover curated skincare routines, makeup edits, lip combinations, body care rituals and hair kits built from verified authentic products at Saz Beauty Banex.",
};

export default function BundlesPage() {
  const bundles = getBundlesWithProducts();
  const settings = getSiteSettings();
  const customBundleWhatsapp = buildWhatsAppUrl(
    settings.whatsapp_number,
    "Hello Saz Beauty Banex, I would like help building a custom beauty bundle or gift set."
  );

  return (
    <>
      <section className="page-banner">
        <div className="container">
          <nav className="breadcrumbs" aria-label="Breadcrumb">
            <Link href="/">Home</Link>
            <ChevronRight size={13} />
            <span style={{ color: "var(--text-charcoal)", fontWeight: 600 }}>
              Combinations &amp; Bundles
            </span>
          </nav>
          <span className="eyebrow">Curated Beauty Routines</span>
          <h1 className="section-title">Product Combinations &amp; Bundles</h1>
          <p className="section-subtitle">
            Thoughtfully paired skincare routines, makeup essentials, lip combinations, body care rituals and hair kits — every item is a verified product from our catalogue.
          </p>
        </div>
      </section>

      <section className="section-tight">
        <div className="container">
          <div className="bundles-grid">
            {bundles.map((bundle) => (
              <BundleCard key={bundle.id} bundle={bundle} />
            ))}
          </div>

          <div className="whatsapp-cta-band" style={{ marginTop: "56px" }}>
            <div style={{ maxWidth: "580px" }}>
              <span className="eyebrow">Bespoke Curation</span>
              <h2 className="section-title" style={{ fontSize: "clamp(1.7rem, 2.8vw, 2.35rem)" }}>
                Need a Custom Routine or Bridal / Gift Combination?
              </h2>
              <p style={{ margin: "8px 0 0", color: "var(--text-secondary)" }}>
                Tell our specialists your skin type, shade undertones or occasion and we will assemble a personalised product set for you on WhatsApp.
              </p>
            </div>
            <a
              href={customBundleWhatsapp}
              target="_blank"
              rel="noopener noreferrer"
              className="btn btn-whatsapp btn-lg"
            >
              <MessageCircle size={17} />
              Request Custom Bundle
            </a>
          </div>
        </div>
      </section>
    </>
  );
}
