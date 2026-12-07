import React from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { ChevronRight, Clock, Mail, MapPin, MessageCircle, Phone } from "lucide-react";
import { getSiteSettings } from "@/lib/db";
import { buildWhatsAppUrl, formatPhoneDisplay } from "@/lib/whatsapp";
import { ContactFormClient } from "@/components/ContactFormClient";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Contact Us",
  description:
    "Contact Saz Beauty Banex via WhatsApp, telephone or our enquiry form for authentic cosmetics, makeup and skincare availability.",
};

export default function ContactPage() {
  const settings = getSiteSettings();
  const whatsappUrl = buildWhatsAppUrl(
    settings.whatsapp_number,
    "Hello Saz Beauty Banex, I am reaching out from your website contact page."
  );

  return (
    <>
      <section className="page-banner">
        <div className="container">
          <nav className="breadcrumbs" aria-label="Breadcrumb">
            <Link href="/">Home</Link>
            <ChevronRight size={13} />
            <span style={{ color: "var(--text-charcoal)", fontWeight: 600 }}>Contact Us</span>
          </nav>
          <span className="eyebrow">We Are Here to Help</span>
          <h1 className="section-title">Contact Saz Beauty Banex</h1>
          <p className="section-subtitle">
            For the quickest response on product availability, shade matching or curated bundles, message our official WhatsApp line directly.
          </p>
        </div>
      </section>

      <section className="section-tight">
        <div className="container split-editorial" style={{ alignItems: "start" }}>
          <div style={{ display: "flex", flexDirection: "column", gap: "18px" }}>
            <div className="glass-panel" style={{ padding: "28px" }}>
              <span className="eyebrow">Store Details</span>
              <h2 style={{ fontSize: "28px", marginBottom: "18px" }}>
                {settings.business_name}
              </h2>

              <div style={{ display: "flex", flexDirection: "column", gap: "16px", fontSize: "14.5px" }}>
                <div style={{ display: "flex", gap: "12px", alignItems: "flex-start" }}>
                  <MessageCircle size={19} color="#1E7E4F" style={{ marginTop: "3px", flexShrink: 0 }} />
                  <div>
                    <div style={{ fontSize: "11.5px", textTransform: "uppercase", letterSpacing: "0.1em", color: "var(--text-muted)" }}>
                      Official WhatsApp Enquiries
                    </div>
                    <a
                      href={whatsappUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      style={{ fontWeight: 600, color: "var(--accent-whatsapp)" }}
                    >
                      {formatPhoneDisplay(settings.whatsapp_number)}
                    </a>
                  </div>
                </div>

                {settings.phone_number && (
                  <div style={{ display: "flex", gap: "12px", alignItems: "flex-start" }}>
                    <Phone size={18} color="#9C5F6A" style={{ marginTop: "3px", flexShrink: 0 }} />
                    <div>
                      <div style={{ fontSize: "11.5px", textTransform: "uppercase", letterSpacing: "0.1em", color: "var(--text-muted)" }}>
                        Telephone
                      </div>
                      <a href={`tel:${settings.phone_number}`} style={{ fontWeight: 600 }}>
                        {formatPhoneDisplay(settings.phone_number)}
                      </a>
                    </div>
                  </div>
                )}

                {settings.store_address && (
                  <div style={{ display: "flex", gap: "12px", alignItems: "flex-start" }}>
                    <MapPin size={18} color="#9C5F6A" style={{ marginTop: "3px", flexShrink: 0 }} />
                    <div>
                      <div style={{ fontSize: "11.5px", textTransform: "uppercase", letterSpacing: "0.1em", color: "var(--text-muted)" }}>
                        Store Location
                      </div>
                      <div style={{ fontWeight: 500 }}>{settings.store_address}</div>
                    </div>
                  </div>
                )}

                {settings.opening_hours && (
                  <div style={{ display: "flex", gap: "12px", alignItems: "flex-start" }}>
                    <Clock size={18} color="#9C5F6A" style={{ marginTop: "3px", flexShrink: 0 }} />
                    <div>
                      <div style={{ fontSize: "11.5px", textTransform: "uppercase", letterSpacing: "0.1em", color: "var(--text-muted)" }}>
                        Business Hours
                      </div>
                      <div style={{ fontWeight: 500 }}>{settings.opening_hours}</div>
                    </div>
                  </div>
                )}

                {settings.email && (
                  <div style={{ display: "flex", gap: "12px", alignItems: "flex-start" }}>
                    <Mail size={18} color="#9C5F6A" style={{ marginTop: "3px", flexShrink: 0 }} />
                    <div>
                      <div style={{ fontSize: "11.5px", textTransform: "uppercase", letterSpacing: "0.1em", color: "var(--text-muted)" }}>
                        Email
                      </div>
                      <a href={`mailto:${settings.email}`} style={{ fontWeight: 500 }}>
                        {settings.email}
                      </a>
                    </div>
                  </div>
                )}
              </div>

              <div style={{ marginTop: "24px" }}>
                <a
                  href={whatsappUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn btn-whatsapp btn-lg"
                  style={{ width: "100%" }}
                >
                  <MessageCircle size={17} />
                  Start WhatsApp Chat Now
                </a>
              </div>
            </div>

            {settings.map_embed_url && (
              <div className="glass-panel" style={{ overflow: "hidden", height: "280px" }}>
                <iframe
                  src={settings.map_embed_url}
                  width="100%"
                  height="100%"
                  style={{ border: 0 }}
                  loading="lazy"
                  title="Saz Beauty Banex Location Map"
                />
              </div>
            )}
          </div>

          <ContactFormClient />
        </div>
      </section>
    </>
  );
}
