import React from "react";
import Link from "next/link";
import { ArrowRight, CheckCircle2, MessageCircle, ShieldCheck, Sparkles } from "lucide-react";
import {
  getBrandsWithCounts,
  getBundlesWithProducts,
  getCatalogueStats,
  getCategoriesTree,
  getSiteSettings,
  queryProducts,
} from "@/lib/db";
import { ProductCard } from "@/components/ProductCard";
import { BundleCard } from "@/components/BundleCard";
import { buildWhatsAppUrl, formatPhoneDisplay } from "@/lib/whatsapp";

export const dynamic = "force-dynamic";

export default function HomePage() {
  const settings = getSiteSettings();
  const categories = getCategoriesTree(true);
  const featured = queryProducts({ featured: true, page: 1, pageSize: 8 }).items;
  const newArrivals = queryProducts({ newArrivals: true, page: 1, pageSize: 8 }).items;
  const brands = getBrandsWithCounts(true).slice(0, 12);
  const bundles = getBundlesWithProducts().slice(0, 3);
  const stats = getCatalogueStats();

  const quickSubcategories = categories
    .flatMap((c) => c.subcategories || [])
    .filter((s) => (s.product_count || 0) >= 6)
    .slice(0, 12);

  const whatsappDirectUrl = buildWhatsAppUrl(
    settings.whatsapp_number,
    "Hello Saz Beauty Banex, I would like assistance finding authentic beauty products from your catalogue."
  );

  return (
    <>
      {/* 1. Editorial Campaign Hero */}
      <section className="hero-section" aria-label="Featured Beauty Campaign">
        <img
          src={settings.hero_image || "/images/editorial/hero-campaign.jpg"}
          alt="Saz Beauty Banex — Authentic Makeup and Skincare Editorial"
          className="hero-bg-img"
        />
        <div className="hero-scrim" aria-hidden="true" />
        <div className="container">
          <div className="hero-content">
            <span className="eyebrow">SAZ BEAUTY BANEX • ABUJA</span>
            <h1 className="hero-title">{settings.hero_headline}</h1>
            <p className="hero-sub">{settings.hero_subheadline}</p>

            <div className="hero-cta-row">
              <Link href="/shop" className="btn btn-primary btn-lg">
                Shop Collection
                <ArrowRight size={15} />
              </Link>
              <Link href="/consultation" className="btn btn-outline btn-lg">
                Free Skincare Consultation
              </Link>
            </div>

            <div className="hero-trust-strip">
              <span className="hero-trust-item">
                <ShieldCheck size={16} color="#9C5F6A" />
                {stats.totalProducts.toLocaleString()}+ Verified Authentic Products
              </span>
              <span className="hero-trust-item">
                <CheckCircle2 size={16} color="#9C5F6A" />
                {stats.totalBrands} Trusted Beauty Brands
              </span>
              <span className="hero-trust-item">
                <MessageCircle size={16} color="#1E7E4F" />
                Direct WhatsApp Concierge
              </span>
            </div>
          </div>
        </div>
      </section>

      {/* 2. Featured Categories */}
      <section className="section">
        <div className="container">
          <div className="section-header">
            <div>
              <span className="eyebrow">Curated Departments</span>
              <h2 className="section-title">Shop by Category</h2>
              <p className="section-subtitle">
                Discover original makeup, dermatologist-recommended skincare, body care, hair care and precision beauty tools.
              </p>
            </div>
            <Link href="/shop" className="btn btn-outline btn-sm">
              Explore Full Catalogue
              <ArrowRight size={14} />
            </Link>
          </div>

          <div className="categories-grid">
            {categories.map((cat) => (
              <Link key={cat.slug} href={`/category/${cat.slug}`} className="category-card">
                <div className="category-card-media">
                  <img
                    src={cat.image_url || "/images/editorial/cat-makeup.jpg"}
                    alt={cat.name}
                    loading="lazy"
                  />
                </div>
                <div className="category-card-body">
                  <div>
                    <div className="category-card-title">{cat.name}</div>
                    <div className="category-card-count">
                      {cat.product_count} verified products
                    </div>
                  </div>
                  <ArrowRight size={17} color="#9C5F6A" />
                </div>
              </Link>
            ))}
          </div>

          {quickSubcategories.length > 0 && (
            <div className="subcat-pills" aria-label="Popular subcategories">
              {quickSubcategories.map((sub) => (
                <Link key={sub.slug} href={`/category/${sub.slug}`} className="subcat-pill">
                  <span>{sub.name}</span>
                  <span style={{ fontSize: "11px", color: "var(--text-muted)" }}>
                    ({sub.product_count})
                  </span>
                </Link>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* 3. Featured Products */}
      <section className="section section-blush">
        <div className="container">
          <div className="section-header">
            <div>
              <span className="eyebrow">The Saz Edit</span>
              <h2 className="section-title">Featured Essentials</h2>
              <p className="section-subtitle">
                Iconic beauty favourites selected from our verified catalogue. Enquire individually or add multiple products to your WhatsApp list.
              </p>
            </div>
            <Link href="/shop?sort=featured" className="btn btn-outline btn-sm">
              View All Products
              <ArrowRight size={14} />
            </Link>
          </div>

          <div className="products-grid">
            {featured.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        </div>
      </section>

      {/* 4. Popular Verified Brands */}
      <section className="section">
        <div className="container">
          <div className="section-header">
            <div>
              <span className="eyebrow">Authentic Global Houses</span>
              <h2 className="section-title">Popular Beauty Brands</h2>
              <p className="section-subtitle">
                Every brand listed below is represented by genuine, accurately photographed products in our active catalogue.
              </p>
            </div>
            <Link href="/brands" className="btn btn-outline btn-sm">
              All {stats.totalBrands} Brands
              <ArrowRight size={14} />
            </Link>
          </div>

          <div className="brands-grid">
            {brands.map((brand) => (
              <Link key={brand.slug} href={`/brand/${brand.slug}`} className="brand-card">
                <span className="brand-card-name">{brand.name}</span>
                <span className="brand-card-meta">
                  {brand.product_count} {brand.product_count === 1 ? "product" : "products"}
                </span>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* 5. New Arrivals */}
      <section className="section section-champagne">
        <div className="container">
          <div className="section-header">
            <div>
              <span className="eyebrow">Just Curated</span>
              <h2 className="section-title">New Arrivals</h2>
              <p className="section-subtitle">
                Fresh additions across makeup, skincare, body care and hair essentials ready for WhatsApp enquiry.
              </p>
            </div>
            <Link href="/shop?sort=newest" className="btn btn-outline btn-sm">
              Browse New Arrivals
              <ArrowRight size={14} />
            </Link>
          </div>

          <div className="products-grid">
            {newArrivals.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        </div>
      </section>

      {/* 6. Product Combinations & Bundles */}
      {bundles.length > 0 && (
        <section className="section">
          <div className="container">
            <div className="section-header">
              <div>
                <span className="eyebrow">Thoughtful Pairings</span>
                <h2 className="section-title">Beauty Combinations &amp; Bundles</h2>
                <p className="section-subtitle">
                  Complete skincare routines, makeup edits and body rituals curated exclusively from verified products in our catalogue.
                </p>
              </div>
              <Link href="/bundles" className="btn btn-outline btn-sm">
                Explore All Combinations
                <ArrowRight size={14} />
              </Link>
            </div>

            <div className="bundles-grid">
              {bundles.map((bundle) => (
                <BundleCard key={bundle.id} bundle={bundle} />
              ))}
            </div>
          </div>
        </section>
      )}

      {/* 7. Free Skincare Consultation Spotlight */}
      <section className="section section-blush">
        <div className="container split-editorial">
          <div className="editorial-image-frame">
            <img
              src="/images/editorial/consultation.jpg"
              alt="Saz Beauty Banex Free Skincare Consultation"
              loading="lazy"
            />
          </div>
          <div>
            <span className="eyebrow">Complimentary Guidance</span>
            <h2 className="section-title">Free Personalised Skincare Consultation</h2>
            <p
              style={{
                color: "var(--text-secondary)",
                fontSize: "15.5px",
                margin: "16px 0 22px",
                lineHeight: 1.75,
              }}
            >
              Not sure whether to layer niacinamide, salicylic acid, ceramides, or which foundation undertone suits melanin-rich skin? Share your skin type, concerns and routine with our beauty advisors for tailored recommendations from verified brands.
            </p>
            <div style={{ display: "flex", flexWrap: "wrap", gap: "12px" }}>
              <Link href="/consultation" className="btn btn-rose btn-lg">
                <Sparkles size={15} />
                Start Free Consultation
              </Link>
              <a
                href={whatsappDirectUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="btn btn-outline btn-lg"
              >
                <MessageCircle size={15} />
                Ask on WhatsApp
              </a>
            </div>
          </div>
        </div>
      </section>

      {/* 8. Brand Introduction */}
      <section className="section">
        <div className="container">
          <div className="glass-panel" style={{ padding: "48px 40px" }}>
            <div className="split-editorial" style={{ gap: "36px" }}>
              <div>
                <span className="eyebrow">Our Standard</span>
                <h2 className="section-title">
                  Curated Beauty Retail, Built on Authenticity &amp; Personal Service
                </h2>
              </div>
              <div>
                <p style={{ margin: "0 0 16px", color: "var(--text-secondary)", lineHeight: 1.75 }}>
                  <strong>SAZ BEAUTY BANEX</strong> brings international cosmetics retail standards to Abuja. Every product in our catalogue is presented with its genuine packaging photograph, verified brand specifications and transparent guidance — never stock placeholders or imitation items.
                </p>
                <p style={{ margin: "0 0 22px", color: "var(--text-secondary)", lineHeight: 1.75 }}>
                  Instead of an impersonal checkout cart, our WhatsApp concierge model lets you compile your favourite products, verify shades and skin suitability in real time, and confirm availability directly with our store team.
                </p>
                <Link href="/about" className="btn btn-outline btn-sm">
                  Read Our Story
                  <ArrowRight size={14} />
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 9. WhatsApp Call To Action Band */}
      <section className="section-tight" style={{ paddingTop: 0 }}>
        <div className="container">
          <div className="whatsapp-cta-band">
            <div style={{ maxWidth: "620px" }}>
              <span className="eyebrow">Direct Store Concierge</span>
              <h2 className="section-title" style={{ fontSize: "clamp(1.85rem, 3vw, 2.6rem)" }}>
                Have a Product in Mind? Enquire Directly on WhatsApp
              </h2>
              <p style={{ margin: "10px 0 0", color: "var(--text-secondary)" }}>
                Speak directly with Saz Beauty Banex on{" "}
                <strong>{formatPhoneDisplay(settings.whatsapp_number)}</strong> for product availability, shade matching, curated bundles or bulk beauty enquiries.
              </p>
            </div>
            <div style={{ display: "flex", gap: "12px", flexWrap: "wrap" }}>
              <a
                href={whatsappDirectUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="btn btn-whatsapp btn-lg"
              >
                <MessageCircle size={17} />
                Chat on WhatsApp
              </a>
              <Link href="/enquiry-list" className="btn btn-outline btn-lg">
                Review Enquiry List
              </Link>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
