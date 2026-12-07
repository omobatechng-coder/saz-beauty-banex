import { NextRequest, NextResponse } from "next/server";
import { createProduct, queryProducts, recordSearchEvent, type ProductQueryInput } from "@/lib/db";
import { isAdminAuthenticated } from "@/lib/auth";
import type { StockStatus } from "@/lib/types";

export async function GET(req: NextRequest) {
  try {
    const sp = req.nextUrl.searchParams;
    const q = sp.get("q") || undefined;
    const stockParam = sp.get("stockStatus");
    const input: ProductQueryInput = {
      q,
      category: sp.get("category") || undefined,
      subcategory: sp.get("subcategory") || undefined,
      brand: sp.get("brand") || undefined,
      productType: sp.get("productType") || undefined,
      skinType: sp.get("skinType") || undefined,
      skinConcern: sp.get("skinConcern") || undefined,
      availability: sp.get("availability") || undefined,
      stockStatus:
        stockParam && stockParam !== "all" ? (stockParam as StockStatus) : undefined,
      hasShades: sp.get("hasShades") === "true",
      featured: sp.get("featured") === "true",
      newArrivals: sp.get("newArrivals") === "true",
      imageStatus: (sp.get("imageStatus") as ProductQueryInput["imageStatus"]) || undefined,
      infoStatus: (sp.get("infoStatus") as ProductQueryInput["infoStatus"]) || undefined,
      sort: (sp.get("sort") as ProductQueryInput["sort"]) || "featured",
      page: Number(sp.get("page") || 1),
      pageSize: Number(sp.get("pageSize") || 24),
    };
    const result = queryProducts(input);

    // Record anonymous storefront search analytics (skip admin panel requests)
    if (q && q.trim().length >= 2 && sp.get("track") !== "0") {
      try {
        recordSearchEvent({
          query: q,
          resultsCount: result.total,
          categoryFilter: input.category,
          brandFilter: input.brand,
        });
      } catch {
        // non-blocking
      }
    }

    return NextResponse.json(result);
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to query products" },
      { status: 500 }
    );
  }
}

export async function POST(req: NextRequest) {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  try {
    const body = await req.json();
    if (!body?.name || !body?.brand_name || !body?.category_slug) {
      return NextResponse.json(
        { error: "Product name, brand name, and category are required." },
        { status: 400 }
      );
    }
    const created = createProduct(body);
    return NextResponse.json(created, { status: 201 });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to create product" },
      { status: 400 }
    );
  }
}
