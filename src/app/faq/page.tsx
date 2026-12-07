import React from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { ChevronDown, ChevronRight, MessageCircle } from "lucide-react";
import { getSiteSettings } from "@/lib/db";
import { buildWhatsAppUrl, formatPhoneDisplay } from "@/lib/whatsapp";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Frequently Asked Questions",
  description:
    "Answers to common questions about ordering via WhatsApp, product authenticity, shade matching and free skincare consultations at Saz Beauty Banex.",
};

const FAQS = [
  {
    q: "How do I enquire about or order products on this website?",
    a: "Every product features an 'Enquire on WhatsApp' button that opens a prefilled WhatsApp message identifying the exact product, brand, shade and page link. You can also add multiple products to your Enquiry List and send one consolidated WhatsApp message to our store team.",
  },
  {
    q: "Why are product prices not displayed on the website?",
    a: "Saz Beauty Banex operates on a personalised WhatsApp concierge model rather than an automated online checkout. Because international beauty imports, shade availability and curated bundle offers update frequently, our team confirms current availability and full details directly with you on WhatsApp.",
  },
  {
    q: "Are all products sold by Saz Beauty Banex authentic?",
    a: "Yes. Authenticity is non-negotiable for us. Every product in our catalogue is represented by its real packaging photograph, accurate brand name and genuine product details.",
  },
  {
    q: "Can I ask about several products at the same time?",
    a: "Absolutely. Tap 'Add to Enquiry List' on as many products or curated bundles as you like. Your Enquiry List stays saved as you browse, lets you adjust quantities, and compiles every item into a single formatted WhatsApp message.",
  },
  {
    q: "How does the Free Skincare Consultation work?",
    a: "Visit our Free Skincare Consultation page, select your skin type, primary concerns and current routine, and send your profile to our specialists. We will recommend a tailored morning and evening routine using genuine products from our catalogue.",
  },
  {
    q: "Can you help me match my foundation or concealer shade?",
    a: "Yes! On any product with shade variations, select your preferred shade before enquiring, or let our beauty advisors know your skin undertone on WhatsApp for tailored shade guidance.",
  },
  {
    q: "Do you handle bridal, makeup artist or bulk orders?",
    a: "Yes. Makeup artists, salons and gift shoppers can build a multi-item Enquiry List with desired quantities or reach out directly via WhatsApp for bulk availability.",
  },
];

export default function FaqPage() {
  const settings = getSiteSettings();
  const whatsappUrl = buildWhatsAppUrl(
    settings.whatsapp_number,
    "Hello Saz Beauty Banex, I have a question about your products and ordering process."
  );

  return (
    <>
      <section className="page-banner">
        <div className="container">
          <nav className="breadcrumbs" aria-label="Breadcrumb">
            <Link href="/">Home</Link>
            <ChevronRight size={13} />
            <span style={{ color: "var(--text-charcoal)", fontWeight: 600 }}>FAQ</span>
          </nav>
          <span className="eyebrow">Helpful Answers</span>
          <h1 className="section-title">Frequently Asked Questions</h1>
          <p className="section-subtitle">
            Everything you need to know about browsing our catalogue, product authenticity and enquiring on WhatsApp.
          </p>
        </div>
      </section>

      <section className="section-tight">
        <div className="container" style={{ maxWidth: "860px" }}>
          {FAQS.map((item, idx) => (
            <details className="faq-item" key={idx} open={idx === 0}>
              <summary>
                <span>{item.q}</span>
                <ChevronDown size={18} color="#9C5F6A" />
              </summary>
              <div className="faq-answer">{item.a}</div>
            </details>
          ))}

          <div className="whatsapp-cta-band" style={{ marginTop: "40px" }}>
            <div>
              <h2 className="section-title" style={{ fontSize: "28px" }}>
                Still have a question?
              </h2>
              <p style={{ margin: "6px 0 0", color: "var(--text-secondary)" }}>
                Chat directly with Saz Beauty Banex on {formatPhoneDisplay(settings.whatsapp_number)}.
              </p>
            </div>
            <a
              href={whatsappUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="btn btn-whatsapp"
            >
              <MessageCircle size={16} />
              Ask on WhatsApp
            </a>
          </div>
        </div>
      </section>
    </>
  );
}
