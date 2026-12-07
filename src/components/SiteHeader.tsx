"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  ChevronDown,
  Menu,
  MessageCircle,
  Search,
  ShoppingBag,
  X,
} from "lucide-react";
import type { Category, Product, SiteSettings } from "@/lib/types";
import { BrandLogo } from "./BrandLogo";
import { useEnquiry } from "./EnquiryProvider";
import { buildWhatsAppUrl } from "@/lib/whatsapp";

interface SuggestionsPayload {
  products: Product[];
  brands: { slug: string; name: string; product_count: number }[];
  categories: { slug: string; name: string; product_count: number }[];
}

export function SiteHeader({
  categories,
  settings,
}: {
  categories: Category[];
  settings: SiteSettings;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const { totalCount, setDrawerOpen, bump } = useEnquiry();

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [mobileSearchOpen, setMobileSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [suggestions, setSuggestions] = useState<SuggestionsPayload | null>(null);
  const [isSearching, setIsSearching] = useState(false);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const searchWrapRef = useRef<HTMLDivElement>(null);

  const primaryCats = ["makeup", "skincare", "body-care", "hair-care"];
  const catMap = new Map(categories.map((c) => [c.slug, c]));

  useEffect(() => {
    setMobileMenuOpen(false);
    setMobileSearchOpen(false);
    setShowSuggestions(false);
  }, [pathname]);

  useEffect(() => {
    const q = searchQuery.trim();
    if (q.length < 2) {
      setSuggestions(null);
      setIsSearching(false);
      return;
    }
    const controller = new AbortController();
    setIsSearching(true);
    const timer = window.setTimeout(async () => {
      try {
        const res = await fetch(`/api/search/suggestions?q=${encodeURIComponent(q)}`, {
          cache: "no-store",
          signal: controller.signal,
        });
        if (res.ok) {
          const data = (await res.json()) as SuggestionsPayload;
          setSuggestions(data);
        }
      } catch {
        // ignore abort or transient error
      } finally {
        if (!controller.signal.aborted) {
          setIsSearching(false);
        }
      }
    }, 140);
    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [searchQuery]);

  useEffect(() => {
    const handleOutside = (e: MouseEvent) => {
      if (searchWrapRef.current && !searchWrapRef.current.contains(e.target as Node)) {
        setShowSuggestions(false);
      }
    };
    document.addEventListener("mousedown", handleOutside);
    return () => document.removeEventListener("mousedown", handleOutside);
  }, []);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const q = searchQuery.trim();
    setShowSuggestions(false);
    setMobileSearchOpen(false);
    if (q) {
      router.push(`/shop?q=${encodeURIComponent(q)}`);
    } else {
      router.push("/shop");
    }
  };

  const whatsappShortcut = buildWhatsAppUrl(
    settings.whatsapp_number,
    "Hello Saz Beauty Banex, I would like to enquire about your beauty products."
  );

  const announcements =
    settings.announcements?.length > 0
      ? settings.announcements
      : ["WELCOME TO SAZ BEAUTY BANEX — AUTHENTIC BEAUTY & COSMETICS"];

  const hasSuggestions =
    suggestions &&
    (suggestions.products.length > 0 ||
      suggestions.brands.length > 0 ||
      suggestions.categories.length > 0);

  return (
    <>
      {/* Scrolling Light Editorial Announcement Bar */}
      <div className="announcement-bar" role="region" aria-label="Store announcements">
        <div className="announcement-track">
          {[...announcements, ...announcements].map((msg, idx) => (
            <span key={idx}>
              {msg}
              <span className="announcement-dot" aria-hidden="true" />
            </span>
          ))}
        </div>
      </div>

      {/* Sticky Light Glass Header */}
      <header className="site-header">
        <div className="container header-inner">
          {/* Mobile Hamburger */}
          <button
            type="button"
            className="icon-pill-btn mobile-only"
            style={{ padding: "0 11px" }}
            aria-label="Open navigation menu"
            onClick={() => setMobileMenuOpen(true)}
          >
            <Menu size={19} />
          </button>

          <Link href="/" aria-label="SAZ BEAUTY BANEX Home">
            <BrandLogo />
          </Link>

          {/* Desktop Primary Navigation */}
          <nav className="desktop-nav" aria-label="Primary Navigation">
            <div className="nav-item">
              <Link href="/" className={`nav-link ${pathname === "/" ? "active" : ""}`}>
                Home
              </Link>
            </div>
            <div className="nav-item">
              <Link
                href="/shop"
                className={`nav-link ${pathname === "/shop" ? "active" : ""}`}
              >
                Shop All
              </Link>
            </div>

            {primaryCats.map((slug) => {
              const cat = catMap.get(slug);
              if (!cat) return null;
              return (
                <div className="nav-item" key={slug}>
                  <Link
                    href={`/category/${cat.slug}`}
                    className={`nav-link ${pathname === `/category/${cat.slug}` ? "active" : ""}`}
                  >
                    {cat.name}
                    {cat.subcategories && cat.subcategories.length > 0 && (
                      <ChevronDown size={13} />
                    )}
                  </Link>
                  {cat.subcategories && cat.subcategories.length > 0 && (
                    <div className="nav-dropdown" role="menu">
                      <Link
                        href={`/category/${cat.slug}`}
                        className="nav-dropdown-link"
                        style={{ fontWeight: 600 }}
                      >
                        <span>All {cat.name}</span>
                        <span className="nav-dropdown-count">{cat.product_count}</span>
                      </Link>
                      {cat.subcategories.map((sub) => (
                        <Link
                          key={sub.slug}
                          href={`/category/${sub.slug}`}
                          className="nav-dropdown-link"
                        >
                          <span>{sub.name}</span>
                          <span className="nav-dropdown-count">{sub.product_count}</span>
                        </Link>
                      ))}
                    </div>
                  )}
                </div>
              );
            })}

            <div className="nav-item">
              <Link
                href="/brands"
                className={`nav-link ${pathname.startsWith("/brand") ? "active" : ""}`}
              >
                Brands
              </Link>
            </div>
            <div className="nav-item">
              <Link
                href="/bundles"
                className={`nav-link ${pathname === "/bundles" ? "active" : ""}`}
              >
                Bundles
              </Link>
            </div>
            <div className="nav-item">
              <Link
                href="/consultation"
                className={`nav-link ${pathname === "/consultation" ? "active" : ""}`}
              >
                Consultation
              </Link>
            </div>
          </nav>

          {/* Header Actions */}
          <div className="header-actions">
            {/* Desktop Live Search */}
            <div className="header-search" ref={searchWrapRef}>
              <form onSubmit={handleSearchSubmit} className="search-input-wrap" role="search">
                <Search size={15} color="#7A6E70" />
                <input
                  type="search"
                  className="search-input"
                  placeholder="Search products, brands..."
                  value={searchQuery}
                  onFocus={() => setShowSuggestions(true)}
                  onChange={(e) => {
                    setSearchQuery(e.target.value);
                    setShowSuggestions(true);
                  }}
                  aria-label="Search beauty catalogue"
                />
                {searchQuery && (
                  <button
                    type="button"
                    className="search-clear-btn"
                    aria-label="Clear search"
                    onClick={() => {
                      setSearchQuery("");
                      setSuggestions(null);
                    }}
                  >
                    <X size={14} />
                  </button>
                )}
              </form>

              {showSuggestions && searchQuery.trim().length >= 2 && (
                <div className="search-suggestions" role="listbox">
                  {hasSuggestions ? (
                    <>
                      {suggestions.products.length > 0 && (
                        <div>
                          <div className="suggestion-group-title">Products</div>
                          {suggestions.products.map((p) => (
                            <Link
                              key={p.id}
                              href={`/product/${p.slug}`}
                              className="suggestion-product"
                              onClick={() => setShowSuggestions(false)}
                            >
                              <img
                                src={p.main_image}
                                alt={p.name}
                                className="suggestion-thumb"
                              />
                              <div style={{ minWidth: 0 }}>
                                <div
                                  style={{
                                    fontSize: "10.5px",
                                    fontWeight: 700,
                                    letterSpacing: "0.08em",
                                    textTransform: "uppercase",
                                    color: "var(--accent-rose-deep)",
                                  }}
                                >
                                  {p.brand_name}
                                </div>
                                <div
                                  style={{
                                    fontSize: "13.5px",
                                    fontWeight: 600,
                                    whiteSpace: "nowrap",
                                    overflow: "hidden",
                                    textOverflow: "ellipsis",
                                  }}
                                >
                                  {p.name}
                                </div>
                              </div>
                            </Link>
                          ))}
                        </div>
                      )}

                      {suggestions.brands.length > 0 && (
                        <div>
                          <div className="suggestion-group-title">Brands</div>
                          <div style={{ display: "flex", flexWrap: "wrap", gap: "6px", padding: "4px 6px" }}>
                            {suggestions.brands.map((b) => (
                              <Link
                                key={b.slug}
                                href={`/brand/${b.slug}`}
                                className="subcat-pill"
                                style={{ padding: "5px 12px", fontSize: "12px" }}
                                onClick={() => setShowSuggestions(false)}
                              >
                                {b.name} ({b.product_count})
                              </Link>
                            ))}
                          </div>
                        </div>
                      )}

                      {suggestions.categories.length > 0 && (
                        <div>
                          <div className="suggestion-group-title">Categories</div>
                          <div style={{ display: "flex", flexWrap: "wrap", gap: "6px", padding: "4px 6px" }}>
                            {suggestions.categories.map((c) => (
                              <Link
                                key={c.slug}
                                href={`/category/${c.slug}`}
                                className="subcat-pill"
                                style={{ padding: "5px 12px", fontSize: "12px" }}
                                onClick={() => setShowSuggestions(false)}
                              >
                                {c.name} ({c.product_count})
                              </Link>
                            ))}
                          </div>
                        </div>
                      )}

                      <div style={{ marginTop: "10px", paddingTop: "10px", borderTop: "1px solid var(--border-hairline)" }}>
                        <button
                          type="button"
                          className="btn btn-soft btn-sm"
                          style={{ width: "100%" }}
                          onClick={handleSearchSubmit}
                        >
                          View all results for &ldquo;{searchQuery.trim()}&rdquo;
                        </button>
                      </div>
                    </>
                  ) : isSearching ? (
                    <div style={{ padding: "12px 6px", fontSize: "13px", color: "var(--text-muted)" }}>
                      Searching Saz Beauty catalogue...
                    </div>
                  ) : (
                    <div style={{ padding: "12px 6px", fontSize: "13px", color: "var(--text-muted)" }}>
                      No matching products found for &ldquo;{searchQuery.trim()}&rdquo;. Press Enter to browse the full catalogue.
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Mobile Search Icon */}
            <button
              type="button"
              className="icon-pill-btn mobile-only"
              style={{ padding: "0 10px" }}
              aria-label="Search catalogue"
              onClick={() => setMobileSearchOpen((o) => !o)}
            >
              <Search size={17} />
            </button>

            {/* Enquiry List Button */}
            <button
              type="button"
              className="icon-pill-btn"
              onClick={() => setDrawerOpen(true)}
              aria-label={`Open Enquiry List (${totalCount} items)`}
              id="header-enquiry-btn"
            >
              <ShoppingBag size={16} />
              <span className="enquiry-label-desktop" style={{ display: "inline" }}>
                Enquiry
              </span>
              <span className={`enquiry-badge ${bump ? "bump" : ""}`}>{totalCount}</span>
            </button>

            {/* WhatsApp Shortcut */}
            <a
              href={whatsappShortcut}
              target="_blank"
              rel="noopener noreferrer"
              className="whatsapp-header-btn"
              aria-label="Contact Saz Beauty Banex on WhatsApp"
            >
              <MessageCircle size={15} />
              <span className="hide-xs">WhatsApp</span>
            </a>
          </div>
        </div>

        {/* Dedicated Mobile Search Bar */}
        {mobileSearchOpen && (
          <div
            style={{
              borderTop: "1px solid var(--border-hairline)",
              padding: "12px 16px",
              background: "var(--bg-ivory)",
            }}
          >
            <form onSubmit={handleSearchSubmit} className="search-input-wrap">
              <Search size={16} color="#7A6E70" />
              <input
                type="search"
                className="search-input"
                placeholder="Search makeup, skincare, brands..."
                value={searchQuery}
                autoFocus
                onChange={(e) => setSearchQuery(e.target.value)}
              />
              {searchQuery && (
                <button
                  type="button"
                  className="search-clear-btn"
                  onClick={() => setSearchQuery("")}
                  aria-label="Clear search"
                >
                  <X size={15} />
                </button>
              )}
              <button type="submit" className="btn btn-primary btn-sm" style={{ padding: "6px 12px" }}>
                Go
              </button>
            </form>
          </div>
        )}
      </header>

      {/* Dedicated Mobile Navigation Drawer */}
      {mobileMenuOpen && (
        <>
          <div
            className="drawer-backdrop"
            onClick={() => setMobileMenuOpen(false)}
            aria-hidden="true"
          />
          <aside className="mobile-drawer" aria-label="Mobile Navigation">
            <div
              style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                paddingBottom: "16px",
                borderBottom: "1px solid var(--border-hairline)",
                marginBottom: "16px",
              }}
            >
              <BrandLogo compact />
              <button
                type="button"
                className="icon-pill-btn"
                style={{ padding: "0 10px", height: "36px" }}
                onClick={() => setMobileMenuOpen(false)}
                aria-label="Close navigation menu"
              >
                <X size={18} />
              </button>
            </div>

            <div style={{ display: "flex", flexDirection: "column", gap: "4px" }}>
              <Link href="/" className="nav-dropdown-link" style={{ fontWeight: 600 }}>
                Home
              </Link>
              <Link href="/shop" className="nav-dropdown-link" style={{ fontWeight: 600 }}>
                Shop All Products
              </Link>
              {categories.map((cat) => (
                <div key={cat.slug} style={{ marginTop: "6px" }}>
                  <Link
                    href={`/category/${cat.slug}`}
                    className="nav-dropdown-link"
                    style={{ fontWeight: 600, background: "rgba(245, 232, 232, 0.45)" }}
                  >
                    <span>{cat.name}</span>
                    <span className="nav-dropdown-count">{cat.product_count}</span>
                  </Link>
                  {cat.subcategories && cat.subcategories.length > 0 && (
                    <div style={{ paddingLeft: "14px", marginTop: "4px" }}>
                      {cat.subcategories.slice(0, 8).map((sub) => (
                        <Link
                          key={sub.slug}
                          href={`/category/${sub.slug}`}
                          className="nav-dropdown-link"
                          style={{ fontSize: "12.5px", padding: "6px 10px" }}
                        >
                          <span>{sub.name}</span>
                          <span className="nav-dropdown-count">{sub.product_count}</span>
                        </Link>
                      ))}
                    </div>
                  )}
                </div>
              ))}
              <div style={{ height: "1px", background: "var(--border-hairline)", margin: "12px 0" }} />
              <Link href="/brands" className="nav-dropdown-link" style={{ fontWeight: 600 }}>
                Brands Directory
              </Link>
              <Link href="/bundles" className="nav-dropdown-link" style={{ fontWeight: 600 }}>
                Beauty Combinations &amp; Bundles
              </Link>
              <Link href="/consultation" className="nav-dropdown-link" style={{ fontWeight: 600 }}>
                Free Skincare Consultation
              </Link>
              <Link href="/enquiry-list" className="nav-dropdown-link" style={{ fontWeight: 600 }}>
                My Enquiry List ({totalCount})
              </Link>
              <Link href="/about" className="nav-dropdown-link">
                About Us
              </Link>
              <Link href="/contact" className="nav-dropdown-link">
                Contact Us
              </Link>
              <Link href="/faq" className="nav-dropdown-link">
                FAQ
              </Link>
            </div>

            <div style={{ marginTop: "auto", paddingTop: "20px" }}>
              <a
                href={whatsappShortcut}
                target="_blank"
                rel="noopener noreferrer"
                className="btn btn-whatsapp"
                style={{ width: "100%" }}
              >
                <MessageCircle size={16} />
                Enquire on WhatsApp
              </a>
            </div>
          </aside>
        </>
      )}

      <style jsx>{`
        @media (max-width: 600px) {
          .enquiry-label-desktop,
          .hide-xs {
            display: none !important;
          }
        }
      `}</style>
    </>
  );
}
