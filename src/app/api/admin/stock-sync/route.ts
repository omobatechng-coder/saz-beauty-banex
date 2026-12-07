import { NextRequest, NextResponse } from "next/server";
import { bulkSyncStockFeed, updateProduct } from "@/lib/db";
import { isAdminAuthenticated } from "@/lib/auth";
import type { StockStatus } from "@/lib/types";

export async function POST(req: NextRequest) {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  try {
    const body = await req.json();

    // Single product stock verification update
    if (body?.id) {
      const updated = updateProduct(Number(body.id), {
        stock_status: body.stock_status as StockStatus,
        supplier_name: body.supplier_name,
        supplier_contact: body.supplier_contact,
        restock_flag: body.restock_flag ? 1 : 0,
        last_stock_verified_at: new Date().toISOString(),
      });
      if (!updated) {
        return NextResponse.json({ error: "Product not found." }, { status: 404 });
      }
      return NextResponse.json({ ok: true, product: updated });
    }

    // Supplier feed bulk sync (JSON array or CSV string: sku,stock_status,supplier_name,supplier_contact,restock_flag)
    if (Array.isArray(body?.updates)) {
      const res = bulkSyncStockFeed(body.updates);
      return NextResponse.json({ ok: true, ...res });
    }

    if (typeof body?.csv === "string") {
      const lines = body.csv
        .split(/\r?\n/)
        .map((l: string) => l.trim())
        .filter(Boolean);
      if (lines.length < 2) {
        return NextResponse.json({ error: "CSV must include a header row and at least one data row." }, { status: 400 });
      }
      const headers = lines[0].split(",").map((h: string) => h.trim().toLowerCase());
      const updates = lines.slice(1).map((line: string) => {
        const cols = line.split(",").map((c: string) => c.trim().replace(/^"|"$/g, ""));
        const row: Record<string, string> = {};
        headers.forEach((h: string, i: number) => {
          row[h] = cols[i] || "";
        });
        return {
          sku: row.sku || "",
          slug: row.slug || "",
          stock_status: (row.stock_status || "confirmation_required") as StockStatus,
          supplier_name: row.supplier_name || "",
          supplier_contact: row.supplier_contact || "",
          restock_flag: row.restock_flag === "1" || row.restock_flag === "true" ? 1 : 0,
        };
      });
      const res = bulkSyncStockFeed(updates);
      return NextResponse.json({ ok: true, ...res });
    }

    return NextResponse.json({ error: "Provide id, updates array, or csv string." }, { status: 400 });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Stock sync failed." },
      { status: 400 }
    );
  }
}
