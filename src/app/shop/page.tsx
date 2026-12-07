import React from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { ChevronRight } from "lucide-react";
import { queryProducts, recordSearchEvent, type ProductQueryInput } from "@/lib/db";
import type { StockStatus } from "@/lib/types";
import { CatalogueBrowser } from "@/components/CatalogueBrowser";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Shop All Beauty & Cosmetics Products",
  description:
    "Browse the complete Saz Beauty Banex catalogue across skincare, body care, hair care, fragrances, beauty accessories and makeup. Filter by brand, category, skin concern or stock status and enquire on WhatsApp.",
};

export default async function ShopPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const sp = await searchParams;
  const str = (k: string) => (typeof sp[k] === "string" ? sp[k] : undefined);

  const query: ProductQueryInput = {
    q: str("q"),
    category: str("category"),
    subcategory: str("subcategory"),
    brand: str("brand"),
    productType: str("productType"),
    skinType: str("skinType"),
    skinConcern: str("skinConcern"),
    stockStatus: (str("stockStatus") as StockStatus | undefined) || undefined,
    hasShades: str("hasShades") === "true",
    sort: (str("sort") as ProductQueryInput["sort"]) || "featured",
    page: Number(str("page") || 1),
    pageSize: 24,
  };

  const data = queryProducts(query);
  if (query.q && query.q.trim().length >= 2) {
    try {
      recordSearchEvent({
        query: query.q,
        resultsCount: data.total,
        categoryFilter: query.category,
        brandFilter: query.brand,
      });
    } catch {
      // non-blocking
    }
  }

  const fallback = queryProducts({ featured: true, excludeCategory: "makeup", page: 1, pageSize: 4 }).items;

  return (
    <>
      <section className="page-banner">
        <div className="container">
          <nav className="breadcrumbs" aria-label="Breadcrumb">
            <Link href="/">Home</Link>
            <ChevronRight size={13} />
            <span style={{ color: "var(--text-charcoal)", fontWeight: 600 }}>
              Shop All Products
            </span>
          </nav>
          <span className="eyebrow">Complete Verified Nigerian Beauty Catalogue</span>
          <h1 className="section-title">
            {query.q ? `Search Results for "${query.q}"` : "Shop All Beauty & Cosmetics"}
          </h1>
          <p className="section-subtitle">
            Explore authentic skincare, body care, hair care, fragrances, accessories and makeup. Add items to your Enquiry List or confirm availability on WhatsApp.
          </p>
        </div>
      </section>

      <CatalogueBrowser
        initialData={data}
        initialParams={{
          q: query.q,
          category: query.category,
          subcategory: query.subcategory,
          brand: query.brand,
          productType: query.productType,
          skinType: query.skinType,
          skinConcern: query.skinConcern,
          stockStatus: query.stockStatus,
          hasShades: query.hasShades,
          sort: query.sort,
          page: query.page,
        }}
        basePath="/shop"
        recommendedFallback={fallback}
      />
    </>
  );
}
