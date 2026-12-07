import React from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { CheckCircle2, ChevronRight, ShieldCheck, Sparkles } from "lucide-react";
import { queryProducts } from "@/lib/db";
import { ConsultationClient } from "@/components/ConsultationClient";
import { ProductCard } from "@/components/ProductCard";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Free Skincare Consultation",
  description:
    "Receive a complimentary personalised skincare consultation from Saz Beauty Banex. Share your skin type and goals for verified routine recommendations on WhatsApp.",
};

export default function ConsultationPage() {
  const skincareHighlights = queryProducts({
    category: "skincare",
    page: 1,
    pageSize: 4,
  }).items;

  return (
    <>
      <section className="page-banner">
        <div className="container">
          <nav className="breadcrumbs" aria-label="Breadcrumb">
            <Link href="/">Home</Link>
            <ChevronRight size={13} />
            <span style={{ color: "var(--text-charcoal)", fontWeight: 600 }}>
              Free Skincare Consultation
            </span>
          </nav>
          <span className="eyebrow">Complimentary Advisory</span>
          <h1 className="section-title">Free Skincare Consultation</h1>
          <p className="section-subtitle">
            Build an effective, authentic routine without guesswork. Tell us your skin profile and receive personalised recommendations from our Saz Beauty Banex specialists.
          </p>
        </div>
      </section>

      <section className="section-tight">
        <div className="container split-editorial" style={{ alignItems: "start" }}>
          <ConsultationClient />

          <div style={{ display: "flex", flexDirection: "column", gap: "20px" }}>
            <div className="editorial-image-frame">
              <img
                src="/images/editorial/consultation.jpg"
                alt="Saz Beauty Banex Skincare Advisory"
              />
            </div>

            <div className="glass-panel" style={{ padding: "26px" }}>
              <h2 style={{ fontSize: "26px", marginBottom: "14px" }}>
                What to Expect From Your Consultation
              </h2>
              <div style={{ display: "flex", flexDirection: "column", gap: "14px", fontSize: "14px", color: "var(--text-secondary)" }}>
                <div style={{ display: "flex", gap: "10px", alignItems: "flex-start" }}>
                  <Sparkles size={18} color="#9C5F6A" style={{ flexShrink: 0, marginTop: "2px" }} />
                  <div>
                    <strong style={{ color: "var(--text-charcoal)" }}>Tailored Morning &amp; Evening Steps</strong>
                    <div>Practical cleanser, treatment, moisturiser and SPF pairings suited to Nigeria&apos;s climate.</div>
                  </div>
                </div>
                <div style={{ display: "flex", gap: "10px", alignItems: "flex-start" }}>
                  <ShieldCheck size={18} color="#9C5F6A" style={{ flexShrink: 0, marginTop: "2px" }} />
                  <div>
                    <strong style={{ color: "var(--text-charcoal)" }}>Verified Dermatological Brands Only</strong>
                    <div>Recommendations drawn strictly from genuine brands in our active catalogue (CeraVe, The Ordinary, La Roche-Posay, Neutrogena, Cetaphil &amp; more).</div>
                  </div>
                </div>
                <div style={{ display: "flex", gap: "10px", alignItems: "flex-start" }}>
                  <CheckCircle2 size={18} color="#1E7E4F" style={{ flexShrink: 0, marginTop: "2px" }} />
                  <div>
                    <strong style={{ color: "var(--text-charcoal)" }}>Direct Follow-Up on WhatsApp</strong>
                    <div>Continue the conversation easily, ask ingredient questions, or adjust recommendations anytime.</div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {skincareHighlights.length > 0 && (
        <section className="section section-blush">
          <div className="container">
            <div className="section-header">
              <div>
                <span className="eyebrow">Verified Skincare</span>
                <h2 className="section-title">Popular Skincare Essentials</h2>
              </div>
              <Link href="/category/skincare" className="btn btn-outline btn-sm">
                Explore All Skincare
              </Link>
            </div>
            <div className="products-grid">
              {skincareHighlights.map((p) => (
                <ProductCard key={p.id} product={p} />
              ))}
            </div>
          </div>
        </section>
      )}
    </>
  );
}
