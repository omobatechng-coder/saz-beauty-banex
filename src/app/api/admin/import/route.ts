import { NextRequest, NextResponse } from "next/server";
import { bulkImportProducts, queryProducts, type ProductUpsertInput } from "@/lib/db";
import { isAdminAuthenticated } from "@/lib/auth";

function parseCsv(text: string): Record<string, string>[] {
  const rows: string[][] = [];
  let current: string[] = [];
  let field = "";
  let inQuotes = false;

  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    const next = text[i + 1];
    if (inQuotes) {
      if (ch === '"' && next === '"') {
        field += '"';
        i++;
      } else if (ch === '"') {
        inQuotes = false;
      } else {
        field += ch;
      }
    } else {
      if (ch === '"') {
        inQuotes = true;
      } else if (ch === ",") {
        current.push(field.trim());
        field = "";
      } else if (ch === "\n" || ch === "\r") {
        if (ch === "\r" && next === "\n") i++;
        current.push(field.trim());
        if (current.some((v) => v.length > 0)) rows.push(current);
        current = [];
        field = "";
      } else {
        field += ch;
      }
    }
  }
  if (field.length > 0 || current.length > 0) {
    current.push(field.trim());
    if (current.some((v) => v.length > 0)) rows.push(current);
  }
  if (rows.length < 2) return [];
  const headers = rows[0].map((h) => h.toLowerCase().replace(/\s+/g, "_"));
  return rows.slice(1).map((cols) => {
    const obj: Record<string, string> = {};
    headers.forEach((h, idx) => {
      obj[h] = cols[idx] ?? "";
    });
    return obj;
  });
}

function csvEscape(val: unknown): string {
  const str = String(val ?? "");
  if (str.includes(",") || str.includes('"') || str.includes("\n")) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export async function GET() {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const all = queryProducts({ page: 1, pageSize: 5000 });
  const headers = [
    "sku",
    "name",
    "brand_name",
    "category_slug",
    "subcategory_slug",
    "product_type",
    "size_volume",
    "main_image",
    "image_verified",
    "short_description",
    "description",
    "ingredients",
    "usage_instructions",
    "skin_type",
    "skin_concern",
    "availability_status",
    "is_featured",
    "is_new_arrival",
  ];
  const lines = [
    headers.join(","),
    ...all.items.map((p) =>
      [
        p.sku,
        p.name,
        p.brand_name,
        p.category_slug,
        p.subcategory_slug || "",
        p.product_type,
        p.size_volume,
        p.main_image,
        p.image_verified,
        p.short_description,
        p.description,
        p.ingredients,
        p.usage_instructions,
        p.skin_type,
        p.skin_concern,
        p.availability_status,
        p.is_featured,
        p.is_new_arrival,
      ]
        .map(csvEscape)
        .join(",")
    ),
  ];

  return new NextResponse(lines.join("\n"), {
    status: 200,
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": 'attachment; filename="saz-beauty-banex-catalogue.csv"',
    },
  });
}

export async function POST(req: NextRequest) {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  try {
    const contentType = req.headers.get("content-type") || "";
    let items: ProductUpsertInput[] = [];

    if (contentType.includes("application/json")) {
      const body = await req.json();
      if (Array.isArray(body)) {
        items = body;
      } else if (Array.isArray(body?.products)) {
        items = body.products;
      } else if (typeof body?.csv === "string") {
        const parsed = parseCsv(body.csv);
        items = parsed.map((r) => ({
          sku: r.sku || "",
          name: r.name || r.product_name || "",
          brand_name: r.brand_name || r.brand || "",
          category_slug: r.category_slug || r.category || "skincare",
          subcategory_slug: r.subcategory_slug || r.subcategory || undefined,
          product_type: r.product_type || "",
          size_volume: r.size_volume || r.size || "",
          main_image: r.main_image || r.image_url || "",
          short_description: r.short_description || "",
          description: r.description || "",
          ingredients: r.ingredients || "",
          usage_instructions: r.usage_instructions || "",
          skin_type: r.skin_type || "",
          skin_concern: r.skin_concern || "",
          availability_status: r.availability_status || "Available on Enquiry",
          is_featured: r.is_featured === "1" || r.is_featured === "true" ? 1 : 0,
          is_new_arrival: r.is_new_arrival === "1" || r.is_new_arrival === "true" ? 1 : 0,
        }));
      }
    } else {
      const text = await req.text();
      const parsed = parseCsv(text);
      items = parsed.map((r) => ({
        sku: r.sku || "",
        name: r.name || r.product_name || "",
        brand_name: r.brand_name || r.brand || "",
        category_slug: r.category_slug || r.category || "skincare",
        subcategory_slug: r.subcategory_slug || r.subcategory || undefined,
        product_type: r.product_type || "",
        size_volume: r.size_volume || r.size || "",
        main_image: r.main_image || r.image_url || "",
        short_description: r.short_description || "",
        description: r.description || "",
        ingredients: r.ingredients || "",
        usage_instructions: r.usage_instructions || "",
        skin_type: r.skin_type || "",
        skin_concern: r.skin_concern || "",
        availability_status: r.availability_status || "Available on Enquiry",
        is_featured: r.is_featured === "1" || r.is_featured === "true" ? 1 : 0,
        is_new_arrival: r.is_new_arrival === "1" || r.is_new_arrival === "true" ? 1 : 0,
      }));
    }

    if (items.length === 0) {
      return NextResponse.json(
        { error: "No valid product rows found. Ensure headers include name, brand_name, category_slug." },
        { status: 400 }
      );
    }

    const result = bulkImportProducts(items);
    return NextResponse.json(result);
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Bulk import failed" },
      { status: 400 }
    );
  }
}
