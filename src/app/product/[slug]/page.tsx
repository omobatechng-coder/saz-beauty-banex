import React from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowRight, ChevronRight } from "lucide-react";
import { getMoreFromBrand, getProductBySlug, getRelatedProducts } from "@/lib/db";
import { ProductDetailClient } from "@/components/ProductDetailClient";
import { ProductCard } from "@/components/ProductCard";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const product = getProductBySlug(slug);
  if (!product) return { title: "Product Not Found" };

  return {
    title: `${product.brand_name} ${product.name}`,
    description:
      product.short_description ||
      `${product.brand_name} ${product.name} — authentic ${product.product_type || product.category_name} available for WhatsApp enquiry at Saz Beauty Banex.`,
    openGraph: {
      title: `${product.brand_name} ${product.name} | SAZ BEAUTY BANEX`,
      description: product.short_description || product.description.slice(0, 160),
      images: product.main_image ? [product.main_image] : undefined,
    },
  };
}

export default async function ProductPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const product = getProductBySlug(slug);
  if (!product) {
    notFound();
  }

  const moreFromBrand = getMoreFromBrand(product, 4);
  const related = getRelatedProducts(product, 8);

  // Product structured data strictly WITHOUT false price or offer fields
  const productJsonLd = {
    "@context": "https://schema.org",
    "@type": "Product",
    name: `${product.brand_name} ${product.name}`,
    description: product.description,
    image: [product.main_image, ...(product.gallery_images || [])].filter(Boolean),
    sku: product.sku || undefined,
    brand: {
      "@type": "Brand",
      name: product.brand_name,
    },
    category: product.subcategory_name
      ? `${product.category_name} > ${product.subcategory_name}`
      : product.category_name,
  };

  const breadcrumbJsonLd = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: "Home", item: "/" },
      {
        "@type": "ListItem",
        position: 2,
        name: product.category_name,
        item: `/category/${product.category_slug}`,
      },
      ...(product.subcategory_slug && product.subcategory_name
        ? [
            {
              "@type": "ListItem",
              position: 3,
              name: product.subcategory_name,
              item: `/category/${product.subcategory_slug}`,
            },
            {
              "@type": "ListItem",
              position: 4,
              name: product.name,
              item: `/product/${product.slug}`,
            },
          ]
        : [
            {
              "@type": "ListItem",
              position: 3,
              name: product.name,
              item: `/product/${product.slug}`,
            },
          ]),
    ],
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(productJsonLd) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbJsonLd) }}
      />

      <div
        style={{
          background: "var(--bg-ivory)",
          borderBottom: "1px solid var(--border-hairline)",
          padding: "16px 0",
        }}
      >
        <div className="container">
          <nav className="breadcrumbs" style={{ marginBottom: 0 }} aria-label="Breadcrumb">
            <Link href="/">Home</Link>
            <ChevronRight size={13} />
            <Link href={`/category/${product.category_slug}`}>{product.category_name}</Link>
            {product.subcategory_slug && product.subcategory_name && (
              <>
                <ChevronRight size={13} />
                <Link href={`/category/${product.subcategory_slug}`}>
                  {product.subcategory_name}
                </Link>
              </>
            )}
            <ChevronRight size={13} />
            <span style={{ color: "var(--text-charcoal)", fontWeight: 600 }}>{product.name}</span>
          </nav>
        </div>
      </div>

      <section>
        <div className="container">
          <ProductDetailClient product={product} />
        </div>
      </section>

      {moreFromBrand.length > 0 && (
        <section className="section section-blush">
          <div className="container">
            <div className="section-header">
              <div>
                <span className="eyebrow">Brand Collection</span>
                <h2 className="section-title">More from {product.brand_name}</h2>
              </div>
              <Link href={`/brand/${product.brand_slug}`} className="btn btn-outline btn-sm">
                View All {product.brand_name}
                <ArrowRight size={14} />
              </Link>
            </div>
            <div className="products-grid">
              {moreFromBrand.map((p) => (
                <ProductCard key={p.id} product={p} />
              ))}
            </div>
          </div>
        </section>
      )}

      {related.length > 0 && (
        <section className="section">
          <div className="container">
            <div className="section-header">
              <div>
                <span className="eyebrow">You May Also Love</span>
                <h2 className="section-title">Related Products</h2>
              </div>
              <Link
                href={`/category/${product.subcategory_slug || product.category_slug}`}
                className="btn btn-outline btn-sm"
              >
                Explore Similar
                <ArrowRight size={14} />
              </Link>
            </div>
            <div className="products-grid">
              {related.slice(0, 4).map((p) => (
                <ProductCard key={p.id} product={p} />
              ))}
            </div>
          </div>
        </section>
      )}
    </>
  );
}
