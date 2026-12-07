import React from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, CheckCircle2, ChevronRight, HeartHandshake, MessageCircle, ShieldCheck, Sparkles } from "lucide-react";
import { getCatalogueStats, getSiteSettings } from "@/lib/db";
import { buildWhatsAppUrl } from "@/lib/whatsapp";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "About Us",
  description:
    "Discover Saz Beauty Banex — Abuja's trusted destination for authentic international cosmetics, makeup, skincare, body care and hair essentials.",
};

export default function AboutPage() {
  const stats = getCatalogueStats();
  const settings = getSiteSettings();
  const whatsappUrl = buildWhatsAppUrl(
    settings.whatsapp_number,
    "Hello Saz Beauty Banex, I would love to learn more about your store and product range."
  );

  return (
    <>
      <section className="page-banner">
        <div className="container">
          <nav className="breadcrumbs" aria-label="Breadcrumb">
            <Link href="/">Home</Link>
            <ChevronRight size={13} />
            <span style={{ color: "var(--text-charcoal)", fontWeight: 600 }}>About Us</span>
          </nav>
          <span className="eyebrow">Our Story &amp; Standards</span>
          <h1 className="section-title">About Saz Beauty Banex</h1>
          <p className="section-subtitle">
            Combining international cosmetics retail standards with personal, trustworthy guidance right here in Abuja.
          </p>
        </div>
      </section>

      <section className="section">
        <div className="container split-editorial">
          <div className="editorial-image-frame">
            <img
              src="/images/editorial/hero-campaign.jpg"
              alt="Saz Beauty Banex Editorial"
            />
          </div>
          <div>
            <span className="eyebrow">Who We Are</span>
            <h2 className="section-title">Beauty Retail Rooted in Trust &amp; Authenticity</h2>
            <p style={{ color: "var(--text-secondary)", marginTop: "16px", lineHeight: 1.8 }}>
              <strong>SAZ BEAUTY BANEX</strong> was built around a clear promise: every makeup essential, skincare treatment, body ritual and hair care formula you explore with us is authentic, accurately documented and backed by real human beauty expertise.
            </p>
            <p style={{ color: "var(--text-secondary)", marginTop: "14px", lineHeight: 1.8 }}>
              In a market where counterfeit packaging and mismatched product photos are far too common, we enforce strict visual and product-data integrity across our entire catalogue — showcasing original packaging photographs, genuine shade ranges and verified ingredient listings.
            </p>
            <div style={{ display: "flex", gap: "12px", marginTop: "24px", flexWrap: "wrap" }}>
              <Link href="/shop" className="btn btn-primary btn-sm">
                Explore {stats.totalProducts.toLocaleString()}+ Products
                <ArrowRight size={14} />
              </Link>
              <Link href="/consultation" className="btn btn-outline btn-sm">
                Free Skincare Consultation
              </Link>
            </div>
          </div>
        </div>
      </section>

      <section className="section section-blush">
        <div className="container">
          <div className="section-header">
            <div>
              <span className="eyebrow">Why Choose Us</span>
              <h2 className="section-title">The Saz Beauty Banex Difference</h2>
            </div>
          </div>

          <div className="bundles-grid">
            <div className="glass-panel" style={{ padding: "28px" }}>
              <ShieldCheck size={28} color="#9C5F6A" style={{ marginBottom: "14px" }} />
              <h3 style={{ fontSize: "25px", marginBottom: "8px" }}>Verified Originals Only</h3>
              <p style={{ margin: 0, color: "var(--text-secondary)", fontSize: "14px", lineHeight: 1.7 }}>
                We never substitute generic stock photos or fabricated descriptions. Every product listing represents a genuine brand formula and original packaging.
              </p>
            </div>

            <div className="glass-panel" style={{ padding: "28px" }}>
              <HeartHandshake size={28} color="#9C5F6A" style={{ marginBottom: "14px" }} />
              <h3 style={{ fontSize: "25px", marginBottom: "8px" }}>WhatsApp Concierge Model</h3>
              <p style={{ margin: 0, color: "var(--text-secondary)", fontSize: "14px", lineHeight: 1.7 }}>
                Rather than forcing impersonal checkout carts, our WhatsApp enquiry model lets you verify exact shade matches, live stock availability and routine pairings with a real specialist.
              </p>
            </div>

            <div className="glass-panel" style={{ padding: "28px" }}>
              <Sparkles size={28} color="#9C5F6A" style={{ marginBottom: "14px" }} />
              <h3 style={{ fontSize: "25px", marginBottom: "8px" }}>Complimentary Skin Advice</h3>
              <p style={{ margin: 0, color: "var(--text-secondary)", fontSize: "14px", lineHeight: 1.7 }}>
                Every client enjoys access to our free skincare consultation — helping you pair cleansers, serums, moisturisers and SPF confidently for melanin-rich and diverse skin types.
              </p>
            </div>
          </div>
        </div>
      </section>

      <section className="section-tight">
        <div className="container">
          <div className="whatsapp-cta-band">
            <div>
              <span className="eyebrow">Visit or Message Us</span>
              <h2 className="section-title" style={{ fontSize: "clamp(1.8rem, 3vw, 2.5rem)" }}>
                Ready to Discover Your Next Beauty Staple?
              </h2>
              <p style={{ margin: "8px 0 0", color: "var(--text-secondary)" }}>
                <CheckCircle2 size={15} style={{ display: "inline", verticalAlign: "middle", marginRight: "6px" }} color="#1E7E4F" />
                {settings.store_address || "Abuja, Nigeria"} • Direct WhatsApp Support
              </p>
            </div>
            <a
              href={whatsappUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="btn btn-whatsapp btn-lg"
            >
              <MessageCircle size={17} />
              Connect on WhatsApp
            </a>
          </div>
        </div>
      </section>
    </>
  );
}
