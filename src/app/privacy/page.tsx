import React from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { ChevronRight } from "lucide-react";
import { getSiteSettings } from "@/lib/db";
import { formatPhoneDisplay } from "@/lib/whatsapp";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Privacy Policy",
  description: "Privacy Policy for Saz Beauty Banex product catalogue and WhatsApp enquiry platform.",
};

export default function PrivacyPage() {
  const settings = getSiteSettings();
  return (
    <>
      <section className="page-banner">
        <div className="container">
          <nav className="breadcrumbs" aria-label="Breadcrumb">
            <Link href="/">Home</Link>
            <ChevronRight size={13} />
            <span style={{ color: "var(--text-charcoal)", fontWeight: 600 }}>Privacy Policy</span>
          </nav>
          <h1 className="section-title">Privacy Policy</h1>
        </div>
      </section>

      <section className="section-tight">
        <div className="container" style={{ maxWidth: "820px" }}>
          <div className="glass-panel" style={{ padding: "36px", lineHeight: 1.8, color: "var(--text-secondary)" }}>
            <h2 style={{ fontSize: "26px", marginBottom: "10px" }}>1. Information You Provide</h2>
            <p>
              When you browse <strong>{settings.business_name}</strong>, no account creation or payment card details are collected on this website. Information is only collected when you voluntarily submit our Free Skincare Consultation form, Contact Us form, or initiate a conversation with us on WhatsApp.
            </p>

            <h2 style={{ fontSize: "26px", margin: "24px 0 10px" }}>2. Local Browser Storage</h2>
            <p>
              Your multi-product Enquiry List is stored locally in your own browser storage so your selected products remain available between page visits. You may clear your list at any time.
            </p>

            <h2 style={{ fontSize: "26px", margin: "24px 0 10px" }}>3. How We Use Your Details</h2>
            <p>
              Details submitted through consultation or contact forms are used strictly to respond to your beauty enquiry, recommend suitable skincare or cosmetic products, and confirm store availability. We never sell or rent customer contact details to third parties.
            </p>

            <h2 style={{ fontSize: "26px", margin: "24px 0 10px" }}>4. Contact</h2>
            <p style={{ marginBottom: 0 }}>
              For privacy questions or to request removal of a submitted consultation or contact record, reach us via WhatsApp at {formatPhoneDisplay(settings.whatsapp_number)}.
            </p>
          </div>
        </div>
      </section>
    </>
  );
}
