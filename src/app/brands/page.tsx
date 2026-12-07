import React from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { ChevronRight } from "lucide-react";
import { getBrandsWithCounts } from "@/lib/db";
import { BrandsDirectoryClient } from "@/components/BrandsDirectoryClient";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Brands Directory",
  description:
    "Explore verified international makeup, skincare, body care and hair care brands stocked in the Saz Beauty Banex catalogue.",
};

export default function BrandsPage() {
  const brands = getBrandsWithCounts(true);

  return (
    <>
      <section className="page-banner">
        <div className="container">
          <nav className="breadcrumbs" aria-label="Breadcrumb">
            <Link href="/">Home</Link>
            <ChevronRight size={13} />
            <span style={{ color: "var(--text-charcoal)", fontWeight: 600 }}>Brands</span>
          </nav>
          <span className="eyebrow">Verified Houses Only • {brands.length} Brands</span>
          <h1 className="section-title">Beauty Brands Directory</h1>
          <p className="section-subtitle">
            Browse every beauty house represented in our catalogue. Only brands with verified, accurately photographed products are displayed.
          </p>
        </div>
      </section>

      <BrandsDirectoryClient brands={brands} />
    </>
  );
}
