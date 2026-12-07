import { NextRequest, NextResponse } from "next/server";
import { recordProductEvent, recordSearchEvent } from "@/lib/db";

const ALLOWED_EVENTS = new Set([
  "view",
  "whatsapp_enquiry",
  "add_to_list",
  "category_view",
  "brand_view",
]);

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    if (body?.type === "search" && typeof body.query === "string") {
      recordSearchEvent({
        query: body.query,
        resultsCount: Number(body.resultsCount || 0),
        categoryFilter: typeof body.categoryFilter === "string" ? body.categoryFilter : "",
        brandFilter: typeof body.brandFilter === "string" ? body.brandFilter : "",
      });
      return NextResponse.json({ ok: true });
    }

    if (ALLOWED_EVENTS.has(body?.type)) {
      recordProductEvent({
        eventType: body.type,
        productId: body.productId ? Number(body.productId) : undefined,
        categorySlug: typeof body.categorySlug === "string" ? body.categorySlug : "",
        brandSlug: typeof body.brandSlug === "string" ? body.brandSlug : "",
      });
      return NextResponse.json({ ok: true });
    }

    return NextResponse.json({ ok: false }, { status: 400 });
  } catch {
    return NextResponse.json({ ok: false }, { status: 400 });
  }
}
