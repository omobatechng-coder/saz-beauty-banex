import React from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ChevronRight } from "lucide-react";
import { getCategoryBySlug, queryProducts, type ProductQueryInput } from "@/lib/db";
import { CatalogueBrowser } from "@/components/CatalogueBrowser";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const cat = getCategoryBySlug(slug);
  if (!cat) return { title: "Category Not Found" };
  return {
    title: `${cat.name} Products`,
    description:
      cat.description ||
      `Explore authentic ${cat.name} products from trusted international beauty brands at Saz Beauty Banex. Enquire directly on WhatsApp.`,
  };
}

export default async function CategoryPage({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const { slug } = await params;
  const cat = getCategoryBySlug(slug);
  if (!cat || !cat.product_count) {
    notFound();
  }

  const sp = await searchParams;
  const str = (k: string) => (typeof sp[k] === "string" ? sp[k] : undefined);

  const query: ProductQueryInput = {
    q: str("q"),
    category: cat.slug,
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
  const fallback = queryProducts({ category: cat.slug, page: 1, pageSize: 4 }).items;

  const breadcrumbLd = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: "Home", item: "/" },
      ...(cat.parent_slug && cat.parent_name
        ? [
            {
              "@type": "ListItem",
              position: 2,
              name: cat.parent_name,
              item: `/category/${cat.parent_slug}`,
            },
            {
              "@type": "ListItem",
              position: 3,
              name: cat.name,
              item: `/category/${cat.slug}`,
            },
          ]
        : [
            {
              "@type": "ListItem",
              position: 2,
              name: cat.name,
              item: `/category/${cat.slug}`,
            },
          ]),
    ],
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbLd) }}
      />
      <section className="page-banner">
        <div className="container">
          <nav className="breadcrumbs" aria-label="Breadcrumb">
            <Link href="/">Home</Link>
            <ChevronRight size={13} />
            <Link href="/shop">Shop</Link>
            {cat.parent_slug && cat.parent_name && (
              <>
                <ChevronRight size={13} />
                <Link href={`/category/${cat.parent_slug}`}>{cat.parent_name}</Link>
              </>
            )}
            <ChevronRight size={13} />
            <span style={{ color: "var(--text-charcoal)", fontWeight: 600 }}>{cat.name}</span>
          </nav>

          <span className="eyebrow">
            {cat.parent_name ? `${cat.parent_name} Collection` : "Beauty Department"} • {cat.product_count} Products
          </span>
          <h1 className="section-title">{cat.name}</h1>
          {cat.description && <p className="section-subtitle">{cat.description}</p>}

          {cat.subcategories && cat.subcategories.length > 0 && (
            <div className="subcat-pills">
              <Link href={`/category/${cat.slug}`} className="subcat-pill active">
                All {cat.name} ({cat.product_count})
              </Link>
              {cat.subcategories.map((sub) => (
                <Link key={sub.slug} href={`/category/${sub.slug}`} className="subcat-pill">
                  {sub.name} ({sub.product_count})
                </Link>
              ))}
            </div>
          )}
        </div>
      </section>

      <CatalogueBrowser
        initialData={data}
        lockedCategory={cat.slug}
        initialParams={{
          q: query.q,
          category: cat.slug,
          brand: query.brand,
          productType: query.productType,
          skinType: query.skinType,
          skinConcern: query.skinConcern,
          hasShades: query.hasShades,
          sort: query.sort,
          page: query.page,
        }}
        basePath={`/category/${cat.slug}`}
        recommendedFallback={fallback}
      />
    </>
  );
}
