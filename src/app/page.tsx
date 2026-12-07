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

  // COSMETICS, SKINCARE, BODY CARE, HAIR CARE & FRAGRANCES FIRST
  const featuredCosmetics = queryProducts({
    featured: true,
    excludeCategory: "makeup",
    page: 1,
    pageSize: 8,
  }).items;

  const newArrivalsCosmetics = queryProducts({
    newArrivals: true,
    excludeCategory: "makeup",
    page: 1,
    pageSize: 8,
  }).items;

  // MAKEUP SECONDARY
  const secondaryMakeup = queryProducts({
    category: "makeup",
    sort: "trending",
    page: 1,
    pageSize: 4,
  }).items;

  const brands = getBrandsWithCounts(true).slice(0, 12);
  const bundles = getBundlesWithProducts().slice(0, 3);
  const stats = getCatalogueStats();

  // Prioritize Skincare, Body Care, Hair Care & Fragrance subcategories in quick pills
  const quickSubcategories = categories
    .filter((c) => c.slug !== "makeup")
    .flatMap((c) => c.subcategories || [])
    .filter((s) => (s.product_count || 0) >= 8)
    .slice(0, 12);

  const whatsappDirectUrl = buildWhatsAppUrl(
    settings.whatsapp_number,
    "Hello Saz Beauty Banex, I would like assistance finding authentic skincare, body care, cosmetics or beauty products from your catalogue."
  );

  return (
    <>
      {/* 1. Editorial Campaign Hero */}
      <section className="hero-section" aria-label="Featured Beauty Campaign">
        <img
          src={settings.hero_image || "/images/editorial/hero-campaign.jpg"}
          alt="Saz Beauty Banex — Authentic Skincare, Cosmetics & Beauty Editorial"
          className="hero-bg-img"
        />
        <div className="hero-scrim" aria-hidden="true" />
        <div className="container">
          <div className="hero-content">
            <span className="eyebrow">SAZ BEAUTY BANEX • ABUJA, NIGERIA</span>
            <h1 className="hero-title">{settings.hero_headline}</h1>
            <p className="hero-sub">{settings.hero_subheadline}</p>

            <div className="hero-cta-row">
              <Link href="/category/skincare" className="btn btn-primary btn-lg">
                Explore Skincare &amp; Beauty
                <ArrowRight size={15} />
              </Link>
              <Link href="/consultation" className="btn btn-outline btn-lg">
                Free Skincare Consultation
              </Link>
            </div>

            <div className="hero-trust-strip">
              <span className="hero-trust-item">
                <ShieldCheck size={16} color="#9C5F6A" />
                {stats.totalProducts.toLocaleString()}+ Verified Beauty Products
              </span>
              <span className="hero-trust-item">
                <CheckCircle2 size={16} color="#9C5F6A" />
                {stats.totalBrands} Trusted Brands
              </span>
              <span className="hero-trust-item">
                <MessageCircle size={16} color="#1E7E4F" />
                Direct WhatsApp Stock Confirmation
              </span>
            </div>
          </div>
        </div>
      </section>

      {/* 2. Featured Categories — Cosmetics, Skincare, Body Care, Hair Care & Fragrances FIRST; Makeup Secondary */}
      <section className="section">
        <div className="container">
          <div className="section-header">
            <div>
              <span className="eyebrow">Cosmetics &amp; Beauty First</span>
              <h2 className="section-title">Shop by Department</h2>
              <p className="section-subtitle">
                Start with dermatologist-trusted skincare, nourishing body care, restorative hair care, authentic fragrances and beauty tools — plus our curated makeup collection.
              </p>
            </div>
            <Link href="/shop" className="btn btn-outline btn-sm">
              Explore All {stats.totalProducts.toLocaleString()} Products
              <ArrowRight size={14} />
            </Link>
          </div>

          <div className="categories-grid">
            {categories.map((cat) => (
              <Link key={cat.slug} href={`/category/${cat.slug}`} className="category-card">
                <div className="category-card-media">
                  <img
                    src={cat.image_url || "/images/editorial/cat-skincare.jpg"}
                    alt={cat.name}
                    loading="lazy"
                  />
                </div>
                <div className="category-card-body">
                  <div>
                    <div className="category-card-title">{cat.name}</div>
                    <div className="category-card-count">
                      {cat.product_count?.toLocaleString()} verified products
                    </div>
                  </div>
                  <ArrowRight size={17} color="#9C5F6A" />
                </div>
              </Link>
            ))}
          </div>

          {quickSubcategories.length > 0 && (
            <div className="subcat-pills" aria-label="Popular skincare and beauty categories">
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

      {/* 3. Featured Skincare, Body Care, Hair Care & Fragrances (Primary Focus) */}
      <section className="section section-blush">
        <div className="container">
          <div className="section-header">
            <div>
              <span className="eyebrow">The Saz Cosmetics Edit</span>
              <h2 className="section-title">Featured Skincare, Body &amp; Beauty</h2>
              <p className="section-subtitle">
                High-demand skincare treatments, body lotions, hair care and fragrances curated for Nigerian beauty shoppers. Confirm availability directly on WhatsApp.
              </p>
            </div>
            <Link href="/category/skincare" className="btn btn-outline btn-sm">
              Browse Skincare
              <ArrowRight size={14} />
            </Link>
          </div>

          <div className="products-grid">
            {featuredCosmetics.map((product) => (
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
              <span className="eyebrow">Authentic Global &amp; Nigerian-Market Houses</span>
              <h2 className="section-title">Popular Beauty Brands</h2>
              <p className="section-subtitle">
                Every brand below is backed by genuine, accurately photographed products in our verified catalogue.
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

      {/* 5. New Cosmetics & Skincare Arrivals */}
      <section className="section section-champagne">
        <div className="container">
          <div className="section-header">
            <div>
              <span className="eyebrow">Latest Additions</span>
              <h2 className="section-title">New Cosmetics &amp; Skincare Arrivals</h2>
              <p className="section-subtitle">
                Newly documented serums, body washes, hair treatments and fragrances ready for WhatsApp stock confirmation.
              </p>
            </div>
            <Link href="/shop?sort=newest" className="btn btn-outline btn-sm">
              View New Arrivals
              <ArrowRight size={14} />
            </Link>
          </div>

          <div className="products-grid">
            {newArrivalsCosmetics.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        </div>
      </section>

      {/* 6. Product Combinations & Bundles (Skincare, Body Care & Fragrance First) */}
      {bundles.length > 0 && (
        <section className="section">
          <div className="container">
            <div className="section-header">
              <div>
                <span className="eyebrow">Complete Daily Rituals</span>
                <h2 className="section-title">Beauty Combinations &amp; Bundles</h2>
                <p className="section-subtitle">
                  Skincare routines, velvet body care sets and signature fragrance pairings built strictly from verified catalogue products.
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
              Looking for the right non-white-cast SPF, dark-spot serum, oil-control moisturiser or acne cleanser for Nigeria&apos;s climate? Share your skin type and goals with our advisors for tailored routine recommendations.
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

      {/* 8. Secondary Category Spotlight: Makeup Collection */}
      {secondaryMakeup.length > 0 && (
        <section className="section">
          <div className="container">
            <div className="section-header">
              <div>
                <span className="eyebrow">Secondary Collection</span>
                <h2 className="section-title">Makeup Essentials</h2>
                <p className="section-subtitle">
                  Complement your skincare routine with authentic foundations, concealers, powders, lipsticks and eye makeup.
                </p>
              </div>
              <Link href="/category/makeup" className="btn btn-outline btn-sm">
                Explore Makeup Collection
                <ArrowRight size={14} />
              </Link>
            </div>

            <div className="products-grid">
              {secondaryMakeup.map((product) => (
                <ProductCard key={product.id} product={product} />
              ))}
            </div>
          </div>
        </section>
      )}

      {/* 9. Brand Introduction */}
      <section className="section section-champagne">
        <div className="container">
          <div className="glass-panel" style={{ padding: "48px 40px" }}>
            <div className="split-editorial" style={{ gap: "36px" }}>
              <div>
                <span className="eyebrow">Our Standard</span>
                <h2 className="section-title">
                  Nigeria&apos;s Comprehensive Beauty Discovery Catalogue — Verified Before Every Order
                </h2>
              </div>
              <div>
                <p style={{ margin: "0 0 16px", color: "var(--text-secondary)", lineHeight: 1.75 }}>
                  <strong>SAZ BEAUTY BANEX</strong> combines extensive Nigerian beauty market research with strict authenticity controls. Every listed skincare, body care, hair care, fragrance and makeup item is presented with its genuine photograph and transparent stock confirmation status.
                </p>
                <p style={{ margin: "0 0 22px", color: "var(--text-secondary)", lineHeight: 1.75 }}>
                  Compile your favourite products into one Enquiry List and connect directly with our store specialists on WhatsApp to confirm real-time stock, batch authenticity and routine suitability.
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

      {/* 10. WhatsApp Call To Action Band */}
      <section className="section-tight">
        <div className="container">
          <div className="whatsapp-cta-band">
            <div style={{ maxWidth: "620px" }}>
              <span className="eyebrow">Direct Store Concierge</span>
              <h2 className="section-title" style={{ fontSize: "clamp(1.85rem, 3vw, 2.6rem)" }}>
                Confirm Product Availability Directly on WhatsApp
              </h2>
              <p style={{ margin: "10px 0 0", color: "var(--text-secondary)" }}>
                Message Saz Beauty Banex on{" "}
                <strong>{formatPhoneDisplay(settings.whatsapp_number)}</strong> for live stock confirmation, skincare routine advice, fragrance recommendations or bulk enquiries.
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
