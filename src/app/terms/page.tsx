import React from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { ChevronRight } from "lucide-react";
import { getSiteSettings } from "@/lib/db";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Terms & Conditions",
  description: "Terms and Conditions for browsing and enquiring on Saz Beauty Banex.",
};

export default function TermsPage() {
  const settings = getSiteSettings();
  return (
    <>
      <section className="page-banner">
        <div className="container">
          <nav className="breadcrumbs" aria-label="Breadcrumb">
            <Link href="/">Home</Link>
            <ChevronRight size={13} />
            <span style={{ color: "var(--text-charcoal)", fontWeight: 600 }}>Terms &amp; Conditions</span>
          </nav>
          <h1 className="section-title">Terms &amp; Conditions</h1>
        </div>
      </section>

      <section className="section-tight">
        <div className="container" style={{ maxWidth: "820px" }}>
          <div className="glass-panel" style={{ padding: "36px", lineHeight: 1.8, color: "var(--text-secondary)" }}>
            <h2 style={{ fontSize: "26px", marginBottom: "10px" }}>1. Product Discovery &amp; Enquiry Platform</h2>
            <p>
              This website serves as an online product discovery catalogue for <strong>{settings.business_name}</strong>. No online card checkout or automated payment processing takes place on this platform. All product availability, shade confirmations and purchase arrangements are confirmed directly through our official WhatsApp concierge.
            </p>

            <h2 style={{ fontSize: "26px", margin: "24px 0 10px" }}>2. Product Information &amp; Packaging</h2>
            <p>
              We take utmost care to present genuine product photographs, accurate brand names and verified descriptions. Manufacturers occasionally update product packaging or formulations; please review the physical packaging upon receipt and always patch-test new skincare items.
            </p>

            <h2 style={{ fontSize: "26px", margin: "24px 0 10px" }}>3. Skincare Consultation Guidance</h2>
            <p style={{ marginBottom: 0 }}>
              Our complimentary skincare consultation provides cosmetic product selection guidance and does not replace medical advice from a licensed dermatologist.
            </p>
          </div>
        </div>
      </section>
    </>
  );
}
