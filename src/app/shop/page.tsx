import React from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { ChevronRight } from "lucide-react";
import { queryProducts, type ProductQueryInput } from "@/lib/db";
import { CatalogueBrowser } from "@/components/CatalogueBrowser";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Shop All Beauty Products",
  description:
    "Browse the complete Saz Beauty Banex product catalogue across makeup, skincare, body care, hair care and beauty accessories. Filter by brand, category or skin concern and enquire on WhatsApp.",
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
    hasShades: str("hasShades") === "true",
    sort: (str("sort") as ProductQueryInput["sort"]) || "featured",
    page: Number(str("page") || 1),
    pageSize: 24,
  };

  const data = queryProducts(query);
  const fallback = queryProducts({ featured: true, page: 1, pageSize: 4 }).items;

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
          <span className="eyebrow">Complete Verified Catalogue</span>
          <h1 className="section-title">
            {query.q ? `Search Results for "${query.q}"` : "Shop All Beauty Products"}
          </h1>
          <p className="section-subtitle">
            Explore authentic makeup, skincare, body care, hair care and accessories. Add items to your Enquiry List or message us directly on WhatsApp.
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
