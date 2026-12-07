"use client";

import React, { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { ChevronLeft, ChevronRight, Search, SlidersHorizontal, X } from "lucide-react";
import type { PaginatedProducts, Product } from "@/lib/types";
import { ProductCard } from "./ProductCard";
import { trackAnonymousEvent } from "@/lib/analytics-client";

interface CatalogueBrowserProps {
  initialData: PaginatedProducts;
  lockedCategory?: string;
  lockedBrand?: string;
  initialParams: {
    q?: string;
    category?: string;
    subcategory?: string;
    brand?: string;
    productType?: string;
    skinType?: string;
    skinConcern?: string;
    stockStatus?: string;
    hasShades?: boolean;
    sort?: string;
    page?: number;
  };
  basePath: string;
  recommendedFallback?: Product[];
}

export function CatalogueBrowser({
  initialData,
  lockedCategory,
  lockedBrand,
  initialParams,
  basePath,
  recommendedFallback = [],
}: CatalogueBrowserProps) {
  const router = useRouter();
  const [data, setData] = useState<PaginatedProducts>(initialData);
  const [loading, setLoading] = useState(false);
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);

  const [q, setQ] = useState(initialParams.q || "");
  const [category, setCategory] = useState(lockedCategory || initialParams.category || "");
  const [subcategory, setSubcategory] = useState(initialParams.subcategory || "");
  const [brand, setBrand] = useState(lockedBrand || initialParams.brand || "");
  const [productType, setProductType] = useState(initialParams.productType || "");
  const [skinType, setSkinType] = useState(initialParams.skinType || "");
  const [skinConcern, setSkinConcern] = useState(initialParams.skinConcern || "");
  const [stockStatus, setStockStatus] = useState(initialParams.stockStatus || "");
  const [hasShades, setHasShades] = useState(Boolean(initialParams.hasShades));
  const [sort, setSort] = useState(initialParams.sort || "featured");
  const [page, setPage] = useState(initialParams.page || 1);

  useEffect(() => {
    if (lockedCategory) {
      trackAnonymousEvent({ type: "category_view", categorySlug: lockedCategory });
    } else if (lockedBrand) {
      trackAnonymousEvent({ type: "brand_view", brandSlug: lockedBrand });
    }
  }, [lockedCategory, lockedBrand]);

  const fetchFiltered = useCallback(
    async (next: {
      q: string;
      category: string;
      subcategory: string;
      brand: string;
      productType: string;
      skinType: string;
      skinConcern: string;
      stockStatus: string;
      hasShades: boolean;
      sort: string;
      page: number;
    }) => {
      setLoading(true);
      const sp = new URLSearchParams();
      if (next.q.trim()) sp.set("q", next.q.trim());
      if (lockedCategory) {
        sp.set("category", lockedCategory);
      } else if (next.category) {
        sp.set("category", next.category);
      }
      if (next.subcategory) sp.set("subcategory", next.subcategory);
      if (lockedBrand) {
        sp.set("brand", lockedBrand);
      } else if (next.brand) {
        sp.set("brand", next.brand);
      }
      if (next.productType) sp.set("productType", next.productType);
      if (next.skinType) sp.set("skinType", next.skinType);
      if (next.skinConcern) sp.set("skinConcern", next.skinConcern);
      if (next.stockStatus) sp.set("stockStatus", next.stockStatus);
      if (next.hasShades) sp.set("hasShades", "true");
      if (next.sort && next.sort !== "featured") sp.set("sort", next.sort);
      if (next.page > 1) sp.set("page", String(next.page));

      // Sync browser URL cleanly (excluding locked params)
      const urlSp = new URLSearchParams(sp);
      if (lockedCategory) urlSp.delete("category");
      if (lockedBrand) urlSp.delete("brand");
      const qs = urlSp.toString();
      router.replace(qs ? `${basePath}?${qs}` : basePath, { scroll: false });

      try {
        const res = await fetch(`/api/products?${sp.toString()}`);
        if (res.ok) {
          const json = (await res.json()) as PaginatedProducts;
          setData(json);
        }
      } finally {
        setLoading(false);
      }
    },
    [basePath, lockedBrand, lockedCategory, router]
  );

  // Sync if navigating across category/brand pages
  useEffect(() => {
    setData(initialData);
    setQ(initialParams.q || "");
    setCategory(lockedCategory || initialParams.category || "");
    setSubcategory(initialParams.subcategory || "");
    setBrand(lockedBrand || initialParams.brand || "");
    setProductType(initialParams.productType || "");
    setSkinType(initialParams.skinType || "");
    setSkinConcern(initialParams.skinConcern || "");
    setStockStatus(initialParams.stockStatus || "");
    setHasShades(Boolean(initialParams.hasShades));
    setSort(initialParams.sort || "featured");
    setPage(initialParams.page || 1);
  }, [initialData, lockedCategory, lockedBrand, initialParams]);

  const apply = (
    overrides: Partial<{
      q: string;
      category: string;
      subcategory: string;
      brand: string;
      productType: string;
      skinType: string;
      skinConcern: string;
      stockStatus: string;
      hasShades: boolean;
      sort: string;
      page: number;
    }>
  ) => {
    const next = {
      q,
      category,
      subcategory,
      brand,
      productType,
      skinType,
      skinConcern,
      stockStatus,
      hasShades,
      sort,
      page: 1,
      ...overrides,
    };
    setQ(next.q);
    setCategory(next.category);
    setSubcategory(next.subcategory);
    setBrand(next.brand);
    setProductType(next.productType);
    setSkinType(next.skinType);
    setSkinConcern(next.skinConcern);
    setStockStatus(next.stockStatus);
    setHasShades(next.hasShades);
    setSort(next.sort);
    setPage(next.page);
    fetchFiltered(next);
  };

  const clearAll = () => {
    apply({
      q: "",
      category: lockedCategory || "",
      subcategory: "",
      brand: lockedBrand || "",
      productType: "",
      skinType: "",
      skinConcern: "",
      stockStatus: "",
      hasShades: false,
      sort: "featured",
      page: 1,
    });
  };

  const activeChips: { label: string; onClear: () => void }[] = [];
  if (q.trim()) activeChips.push({ label: `Search: "${q.trim()}"`, onClear: () => apply({ q: "" }) });
  if (!lockedCategory && category)
    activeChips.push({ label: `Category: ${category}`, onClear: () => apply({ category: "", subcategory: "" }) });
  if (subcategory)
    activeChips.push({ label: `Subcategory: ${subcategory}`, onClear: () => apply({ subcategory: "" }) });
  if (!lockedBrand && brand)
    activeChips.push({ label: `Brand: ${brand}`, onClear: () => apply({ brand: "" }) });
  if (productType)
    activeChips.push({ label: `Type: ${productType}`, onClear: () => apply({ productType: "" }) });
  if (skinType)
    activeChips.push({ label: `Skin Type: ${skinType}`, onClear: () => apply({ skinType: "" }) });
  if (skinConcern)
    activeChips.push({ label: `Concern: ${skinConcern}`, onClear: () => apply({ skinConcern: "" }) });
  if (hasShades)
    activeChips.push({ label: "With Shade Options", onClear: () => apply({ hasShades: false }) });

  const renderPageButtons = () => {
    const total = data.totalPages;
    const current = data.page;
    const pages: (number | "...")[] = [];
    if (total <= 7) {
      for (let i = 1; i <= total; i++) pages.push(i);
    } else {
      pages.push(1);
      if (current > 3) pages.push("...");
      for (let i = Math.max(2, current - 1); i <= Math.min(total - 1, current + 1); i++) {
        pages.push(i);
      }
      if (current < total - 2) pages.push("...");
      pages.push(total);
    }
    return pages;
  };

  return (
    <div className="container catalogue-layout">
      {/* Filter Sidebar (Desktop sticky + Mobile slide-over) */}
      <aside
        className={`filter-sidebar ${mobileFiltersOpen ? "mobile-open" : ""}`}
        aria-label="Product Filters"
      >
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            paddingBottom: "12px",
            borderBottom: "1px solid var(--border-hairline)",
          }}
        >
          <span style={{ fontWeight: 700, fontSize: "13px", letterSpacing: "0.1em", textTransform: "uppercase" }}>
            Refine Selection
          </span>
          <div style={{ display: "flex", gap: "8px", alignItems: "center" }}>
            {activeChips.length > 0 && (
              <button
                type="button"
                onClick={clearAll}
                style={{
                  border: "none",
                  background: "transparent",
                  fontSize: "12px",
                  color: "var(--accent-rose-deep)",
                  fontWeight: 600,
                }}
              >
                Clear All
              </button>
            )}
            {mobileFiltersOpen && (
              <button
                type="button"
                className="icon-pill-btn"
                style={{ height: "34px", padding: "0 10px" }}
                onClick={() => setMobileFiltersOpen(false)}
                aria-label="Close filters"
              >
                <X size={16} />
              </button>
            )}
          </div>
        </div>

        {/* Search inside catalogue */}
        <div className="filter-group">
          <h3 className="filter-group-title">Search</h3>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              apply({ q });
              setMobileFiltersOpen(false);
            }}
            className="search-input-wrap"
            style={{ height: "38px" }}
          >
            <Search size={14} color="#7A6E70" />
            <input
              type="search"
              className="search-input"
              placeholder="Product, brand, shade..."
              value={q}
              onChange={(e) => setQ(e.target.value)}
            />
            {q && (
              <button
                type="button"
                className="search-clear-btn"
                onClick={() => apply({ q: "" })}
                aria-label="Clear filter search"
              >
                <X size={13} />
              </button>
            )}
          </form>
        </div>

        {/* Category Filter */}
        {!lockedCategory && data.facets.categories.length > 0 && (
          <div className="filter-group">
            <h3 className="filter-group-title">Category</h3>
            <div className="filter-option-list">
              <button
                type="button"
                className={`filter-option-btn ${!category ? "active" : ""}`}
                onClick={() => {
                  apply({ category: "", subcategory: "" });
                  setMobileFiltersOpen(false);
                }}
              >
                <span>All Categories</span>
              </button>
              {data.facets.categories.map((c) => (
                <button
                  key={c.slug}
                  type="button"
                  className={`filter-option-btn ${category === c.slug ? "active" : ""}`}
                  onClick={() => {
                    apply({ category: c.slug, subcategory: "" });
                    setMobileFiltersOpen(false);
                  }}
                >
                  <span>{c.name}</span>
                  <span style={{ fontSize: "11.5px", opacity: 0.7 }}>{c.count}</span>
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Subcategory / Product Type Filter */}
        {data.facets.productTypes.length > 0 && (
          <div className="filter-group">
            <h3 className="filter-group-title">Product Type</h3>
            <div className="filter-option-list">
              {data.facets.productTypes.map((pt) => (
                <button
                  key={pt.name}
                  type="button"
                  className={`filter-option-btn ${productType === pt.name ? "active" : ""}`}
                  onClick={() => {
                    apply({ productType: productType === pt.name ? "" : pt.name });
                    setMobileFiltersOpen(false);
                  }}
                >
                  <span>{pt.name}</span>
                  <span style={{ fontSize: "11.5px", opacity: 0.7 }}>{pt.count}</span>
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Brand Filter */}
        {!lockedBrand && data.facets.brands.length > 0 && (
          <div className="filter-group">
            <h3 className="filter-group-title">Brand</h3>
            <div className="filter-option-list">
              {data.facets.brands.map((b) => (
                <button
                  key={b.slug}
                  type="button"
                  className={`filter-option-btn ${brand === b.slug ? "active" : ""}`}
                  onClick={() => {
                    apply({ brand: brand === b.slug ? "" : b.slug });
                    setMobileFiltersOpen(false);
                  }}
                >
                  <span>{b.name}</span>
                  <span style={{ fontSize: "11.5px", opacity: 0.7 }}>{b.count}</span>
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Skin Type Filter */}
        {data.facets.skinTypes.length > 0 && (
          <div className="filter-group">
            <h3 className="filter-group-title">Skin Type</h3>
            <div className="filter-option-list">
              {data.facets.skinTypes.map((st) => (
                <button
                  key={st}
                  type="button"
                  className={`filter-option-btn ${skinType === st ? "active" : ""}`}
                  onClick={() => {
                    apply({ skinType: skinType === st ? "" : st });
                    setMobileFiltersOpen(false);
                  }}
                >
                  <span>{st}</span>
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Skin Concern Filter */}
        {data.facets.skinConcerns.length > 0 && (
          <div className="filter-group">
            <h3 className="filter-group-title">Skin Concern</h3>
            <div className="filter-option-list">
              {data.facets.skinConcerns.map((sc) => (
                <button
                  key={sc}
                  type="button"
                  className={`filter-option-btn ${skinConcern === sc ? "active" : ""}`}
                  onClick={() => {
                    apply({ skinConcern: skinConcern === sc ? "" : sc });
                    setMobileFiltersOpen(false);
                  }}
                >
                  <span>{sc}</span>
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Stock & Availability Verification Filter */}
        {data.facets.stockStatuses && data.facets.stockStatuses.length > 0 && (
          <div className="filter-group">
            <h3 className="filter-group-title">Stock Verification</h3>
            <div className="filter-option-list">
              {data.facets.stockStatuses.map((ss) => (
                <button
                  key={ss.status}
                  type="button"
                  className={`filter-option-btn ${stockStatus === ss.status ? "active" : ""}`}
                  onClick={() => {
                    apply({ stockStatus: stockStatus === ss.status ? "" : ss.status });
                    setMobileFiltersOpen(false);
                  }}
                >
                  <span>{ss.label}</span>
                  <span style={{ fontSize: "11.5px", opacity: 0.7 }}>{ss.count}</span>
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Shade Variation Filter */}
        <div className="filter-group">
          <h3 className="filter-group-title">Variations</h3>
          <button
            type="button"
            className={`filter-option-btn ${hasShades ? "active" : ""}`}
            onClick={() => {
              apply({ hasShades: !hasShades });
              setMobileFiltersOpen(false);
            }}
          >
            <span>Multiple Shades Available</span>
          </button>
        </div>

        {mobileFiltersOpen && (
          <div style={{ marginTop: "20px" }}>
            <button
              type="button"
              className="btn btn-primary"
              style={{ width: "100%" }}
              onClick={() => setMobileFiltersOpen(false)}
            >
              Show {data.total} Products
            </button>
          </div>
        )}
      </aside>

      {/* Main Product Grid Column */}
      <div>
        <div className="catalogue-toolbar">
          <div style={{ display: "flex", alignItems: "center", gap: "12px", flexWrap: "wrap" }}>
            <button
              type="button"
              className="btn btn-outline btn-sm mobile-only"
              onClick={() => setMobileFiltersOpen(true)}
            >
              <SlidersHorizontal size={14} />
              Filters {activeChips.length > 0 ? `(${activeChips.length})` : ""}
            </button>
            <span style={{ fontSize: "14px", color: "var(--text-secondary)" }}>
              Showing{" "}
              <strong style={{ color: "var(--text-charcoal)" }}>
                {data.total === 0 ? 0 : (data.page - 1) * data.pageSize + 1}–
                {Math.min(data.page * data.pageSize, data.total)}
              </strong>{" "}
              of <strong style={{ color: "var(--text-charcoal)" }}>{data.total.toLocaleString()}</strong> verified products
            </span>
          </div>

          <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
            <label htmlFor="catalogue-sort" style={{ fontSize: "12.5px", color: "var(--text-muted)" }}>
              Sort by:
            </label>
            <select
              id="catalogue-sort"
              className="select-control"
              style={{ width: "auto", minWidth: "190px", padding: "8px 12px", fontSize: "13px" }}
              value={sort}
              onChange={(e) => apply({ sort: e.target.value })}
            >
              <option value="featured">Featured (Cosmetics First)</option>
              <option value="trending">Trending in Nigeria</option>
              <option value="newest">New Arrivals</option>
              <option value="name_asc">Name: A to Z</option>
              <option value="name_desc">Name: Z to A</option>
              <option value="brand_asc">Brand: A to Z</option>
            </select>
          </div>
        </div>

        {activeChips.length > 0 && (
          <div className="active-filters-bar">
            {activeChips.map((chip) => (
              <span className="filter-chip" key={chip.label}>
                {chip.label}
                <button type="button" onClick={chip.onClear} aria-label={`Remove ${chip.label}`}>
                  <X size={13} />
                </button>
              </span>
            ))}
            <button
              type="button"
              onClick={clearAll}
              style={{
                border: "none",
                background: "transparent",
                fontSize: "12.5px",
                color: "var(--text-muted)",
                textDecoration: "underline",
              }}
            >
              Clear all filters
            </button>
          </div>
        )}

        {loading ? (
          <div className="products-grid" style={{ opacity: 0.55 }}>
            {Array.from({ length: 8 }).map((_, i) => (
              <div
                key={i}
                className="product-card"
                style={{ minHeight: "390px", background: "var(--bg-champagne-soft)" }}
              />
            ))}
          </div>
        ) : data.items.length === 0 ? (
          <div className="glass-panel" style={{ padding: "48px 28px", textAlign: "center" }}>
            <h2 style={{ fontSize: "30px", marginBottom: "10px" }}>
              No matching products found
            </h2>
            <p style={{ color: "var(--text-secondary)", maxWidth: "480px", margin: "0 auto 22px" }}>
              We couldn&apos;t find any products matching your current filters. Try clearing your filters or message our beauty specialists on WhatsApp — we may be able to source it for you.
            </p>
            <button type="button" className="btn btn-primary btn-sm" onClick={clearAll}>
              Clear All Filters
            </button>

            {recommendedFallback.length > 0 && (
              <div style={{ marginTop: "42px", textAlign: "left" }}>
                <h3 style={{ fontSize: "24px", marginBottom: "18px" }}>
                  Recommended From Our Collection
                </h3>
                <div className="products-grid">
                  {recommendedFallback.slice(0, 4).map((p) => (
                    <ProductCard key={p.id} product={p} />
                  ))}
                </div>
              </div>
            )}
          </div>
        ) : (
          <>
            <div className="products-grid" style={{ gridTemplateColumns: "repeat(auto-fill, minmax(220px, 1fr))" }}>
              {data.items.map((product) => (
                <ProductCard key={product.id} product={product} />
              ))}
            </div>

            {data.totalPages > 1 && (
              <nav className="pagination" aria-label="Pagination">
                <button
                  type="button"
                  className="page-btn"
                  disabled={data.page <= 1}
                  onClick={() => {
                    apply({ page: data.page - 1 });
                    window.scrollTo({ top: 0, behavior: "smooth" });
                  }}
                  aria-label="Previous page"
                >
                  <ChevronLeft size={16} />
                </button>

                {renderPageButtons().map((p, idx) =>
                  p === "..." ? (
                    <span key={`el-${idx}`} style={{ padding: "0 6px", color: "var(--text-muted)" }}>
                      …
                    </span>
                  ) : (
                    <button
                      key={p}
                      type="button"
                      className={`page-btn ${p === data.page ? "active" : ""}`}
                      onClick={() => {
                        apply({ page: p });
                        window.scrollTo({ top: 0, behavior: "smooth" });
                      }}
                    >
                      {p}
                    </button>
                  )
                )}

                <button
                  type="button"
                  className="page-btn"
                  disabled={data.page >= data.totalPages}
                  onClick={() => {
                    apply({ page: data.page + 1 });
                    window.scrollTo({ top: 0, behavior: "smooth" });
                  }}
                  aria-label="Next page"
                >
                  <ChevronRight size={16} />
                </button>
              </nav>
            )}
          </>
        )}
      </div>
    </div>
  );
}
