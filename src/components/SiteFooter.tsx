import React from "react";
import Link from "next/link";
import { Clock, Mail, MapPin, MessageCircle, Phone } from "lucide-react";
import type { Category, SiteSettings } from "@/lib/types";
import { BrandLogo } from "./BrandLogo";
import { buildWhatsAppUrl, formatPhoneDisplay } from "@/lib/whatsapp";

export function SiteFooter({
  categories,
  settings,
}: {
  categories: Category[];
  settings: SiteSettings;
}) {
  const whatsappHref = buildWhatsAppUrl(
    settings.whatsapp_number,
    "Hello Saz Beauty Banex, I would like to enquire about your products."
  );

  return (
    <>
      <footer className="site-footer">
        <div className="container">
          <div className="footer-grid">
            <div>
              <Link href="/" aria-label="SAZ BEAUTY BANEX">
                <BrandLogo />
              </Link>
              <p
                style={{
                  marginTop: "16px",
                  color: "var(--text-secondary)",
                  fontSize: "14px",
                  maxWidth: "330px",
                  lineHeight: 1.7,
                }}
              >
                Your destination for authentic makeup, dermatologist-trusted skincare, nourishing body care and hair essentials. Browse our curated catalogue and connect directly with our specialists on WhatsApp.
              </p>
              <div style={{ display: "flex", gap: "10px", marginTop: "18px", flexWrap: "wrap" }}>
                <a
                  href={whatsappHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn btn-whatsapp btn-sm"
                >
                  <MessageCircle size={14} />
                  WhatsApp Concierge
                </a>
                <Link href="/consultation" className="btn btn-outline btn-sm">
                  Free Consultation
                </Link>
              </div>
            </div>

            <div>
              <h3 className="footer-heading">Explore</h3>
              <ul className="footer-links">
                <li><Link href="/shop">Shop All Products</Link></li>
                <li><Link href="/brands">Brands Directory</Link></li>
                <li><Link href="/bundles">Beauty Combinations &amp; Bundles</Link></li>
                <li><Link href="/consultation">Free Skincare Consultation</Link></li>
                <li><Link href="/enquiry-list">My Enquiry List</Link></li>
                <li><Link href="/about">About Saz Beauty Banex</Link></li>
                <li><Link href="/faq">Frequently Asked Questions</Link></li>
                <li><Link href="/contact">Contact Us</Link></li>
              </ul>
            </div>

            <div>
              <h3 className="footer-heading">Categories</h3>
              <ul className="footer-links">
                {categories.map((cat) => (
                  <li key={cat.slug}>
                    <Link href={`/category/${cat.slug}`}>
                      {cat.name} ({cat.product_count})
                    </Link>
                  </li>
                ))}
              </ul>
            </div>

            <div>
              <h3 className="footer-heading">Store &amp; Enquiries</h3>
              <ul className="footer-links">
                <li style={{ display: "flex", alignItems: "flex-start", gap: "8px" }}>
                  <MessageCircle size={16} color="#1E7E4F" style={{ marginTop: "3px", flexShrink: 0 }} />
                  <a href={whatsappHref} target="_blank" rel="noopener noreferrer">
                    WhatsApp: {formatPhoneDisplay(settings.whatsapp_number)}
                  </a>
                </li>
                {settings.phone_number && (
                  <li style={{ display: "flex", alignItems: "flex-start", gap: "8px" }}>
                    <Phone size={15} color="#9C5F6A" style={{ marginTop: "3px", flexShrink: 0 }} />
                    <a href={`tel:${settings.phone_number}`}>
                      Call: {formatPhoneDisplay(settings.phone_number)}
                    </a>
                  </li>
                )}
                {settings.store_address && (
                  <li style={{ display: "flex", alignItems: "flex-start", gap: "8px" }}>
                    <MapPin size={15} color="#9C5F6A" style={{ marginTop: "3px", flexShrink: 0 }} />
                    <span>{settings.store_address}</span>
                  </li>
                )}
                {settings.opening_hours && (
                  <li style={{ display: "flex", alignItems: "flex-start", gap: "8px" }}>
                    <Clock size={15} color="#9C5F6A" style={{ marginTop: "3px", flexShrink: 0 }} />
                    <span>{settings.opening_hours}</span>
                  </li>
                )}
                {settings.email && (
                  <li style={{ display: "flex", alignItems: "flex-start", gap: "8px" }}>
                    <Mail size={15} color="#9C5F6A" style={{ marginTop: "3px", flexShrink: 0 }} />
                    <a href={`mailto:${settings.email}`}>{settings.email}</a>
                  </li>
                )}
              </ul>

              {(settings.instagram_url || settings.tiktok_url || settings.facebook_url) && (
                <div style={{ display: "flex", gap: "12px", marginTop: "16px", fontSize: "13px" }}>
                  {settings.instagram_url && (
                    <a href={settings.instagram_url} target="_blank" rel="noopener noreferrer">
                      Instagram
                    </a>
                  )}
                  {settings.tiktok_url && (
                    <a href={settings.tiktok_url} target="_blank" rel="noopener noreferrer">
                      TikTok
                    </a>
                  )}
                  {settings.facebook_url && (
                    <a href={settings.facebook_url} target="_blank" rel="noopener noreferrer">
                      Facebook
                    </a>
                  )}
                </div>
              )}
            </div>
          </div>

          <div className="footer-bottom">
            <div>
              &copy; {new Date().getFullYear()} {settings.business_name}. All rights reserved.
            </div>
            <div style={{ display: "flex", alignItems: "center", gap: "18px", flexWrap: "wrap" }}>
              <Link href="/privacy">Privacy Policy</Link>
              <Link href="/terms">Terms &amp; Conditions</Link>
              <Link href="/admin" style={{ opacity: 0.72 }}>
                Catalogue Admin
              </Link>
              <span style={{ opacity: 0.85 }}>Designed by @omobatechng</span>
            </div>
          </div>
        </div>
      </footer>

      {/* Discreet Floating WhatsApp Concierge Button */}
      <a
        href={whatsappHref}
        target="_blank"
        rel="noopener noreferrer"
        className="floating-whatsapp"
        aria-label="Chat with Saz Beauty Banex on WhatsApp"
      >
        <MessageCircle size={19} />
        <span>WhatsApp Enquiry</span>
      </a>
    </>
  );
}
