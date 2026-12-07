import { NextRequest, NextResponse } from "next/server";
import { createProduct, queryProducts, type ProductQueryInput } from "@/lib/db";
import { isAdminAuthenticated } from "@/lib/auth";

export async function GET(req: NextRequest) {
  try {
    const sp = req.nextUrl.searchParams;
    const input: ProductQueryInput = {
      q: sp.get("q") || undefined,
      category: sp.get("category") || undefined,
      subcategory: sp.get("subcategory") || undefined,
      brand: sp.get("brand") || undefined,
      productType: sp.get("productType") || undefined,
      skinType: sp.get("skinType") || undefined,
      skinConcern: sp.get("skinConcern") || undefined,
      availability: sp.get("availability") || undefined,
      hasShades: sp.get("hasShades") === "true",
      featured: sp.get("featured") === "true",
      newArrivals: sp.get("newArrivals") === "true",
      imageStatus: (sp.get("imageStatus") as ProductQueryInput["imageStatus"]) || undefined,
      sort: (sp.get("sort") as ProductQueryInput["sort"]) || "featured",
      page: Number(sp.get("page") || 1),
      pageSize: Number(sp.get("pageSize") || 24),
    };
    const result = queryProducts(input);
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
