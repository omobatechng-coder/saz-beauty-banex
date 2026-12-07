import React from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ChevronRight } from "lucide-react";
import { getBrandBySlug, queryProducts, type ProductQueryInput } from "@/lib/db";
import { CatalogueBrowser } from "@/components/CatalogueBrowser";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const brand = getBrandBySlug(slug);
  if (!brand) return { title: "Brand Not Found" };
  return {
    title: `${brand.name} Products`,
    description: `Explore authentic ${brand.name} beauty products available for enquiry on WhatsApp at Saz Beauty Banex.`,
  };
}

export default async function BrandPage({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const { slug } = await params;
  const brand = getBrandBySlug(slug);
  if (!brand || !brand.product_count) {
    notFound();
  }

  const sp = await searchParams;
  const str = (k: string) => (typeof sp[k] === "string" ? sp[k] : undefined);

  const query: ProductQueryInput = {
    q: str("q"),
    category: str("category"),
    brand: brand.slug,
    productType: str("productType"),
    skinType: str("skinType"),
    skinConcern: str("skinConcern"),
    hasShades: str("hasShades") === "true",
    sort: (str("sort") as ProductQueryInput["sort"]) || "featured",
    page: Number(str("page") || 1),
    pageSize: 24,
  };

  const data = queryProducts(query);
  const fallback = queryProducts({ brand: brand.slug, page: 1, pageSize: 4 }).items;

  return (
    <>
      <section className="page-banner">
        <div className="container">
          <nav className="breadcrumbs" aria-label="Breadcrumb">
            <Link href="/">Home</Link>
            <ChevronRight size={13} />
            <Link href="/brands">Brands</Link>
            <ChevronRight size={13} />
            <span style={{ color: "var(--text-charcoal)", fontWeight: 600 }}>{brand.name}</span>
          </nav>

          <span className="eyebrow">
            Verified Brand Collection • {brand.product_count} Products
          </span>
          <h1 className="section-title">{brand.name}</h1>
          {brand.description ? (
            <p className="section-subtitle">{brand.description}</p>
          ) : (
            <p className="section-subtitle">
              Browse authentic {brand.name} products across{" "}
              {brand.categories && brand.categories.length > 0
                ? brand.categories.join(", ")
                : "our curated beauty catalogue"}
              . Enquire directly on WhatsApp to confirm availability.
            </p>
          )}
        </div>
      </section>

      <CatalogueBrowser
        initialData={data}
        lockedBrand={brand.slug}
        initialParams={{
          q: query.q,
          category: query.category,
          brand: brand.slug,
          productType: query.productType,
          skinType: query.skinType,
          skinConcern: query.skinConcern,
          hasShades: query.hasShades,
          sort: query.sort,
          page: query.page,
        }}
        basePath={`/brand/${brand.slug}`}
        recommendedFallback={fallback}
      />
    </>
  );
}
