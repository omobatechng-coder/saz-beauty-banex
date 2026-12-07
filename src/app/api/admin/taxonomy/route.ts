import { NextRequest, NextResponse } from "next/server";
import { getDb, slugify } from "@/lib/db";
import { isAdminAuthenticated } from "@/lib/auth";

export async function POST(req: NextRequest) {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  try {
    const body = await req.json();
    const db = getDb();
    const type = body?.type;

    if (type === "category") {
      const name = String(body.name || "").trim();
      if (!name) return NextResponse.json({ error: "Category name is required." }, { status: 400 });
      const slug = slugify(body.slug || name);
      const info = db
        .prepare(
          `INSERT INTO categories (slug, name, parent_id, description, image_url, sort_order, is_featured) VALUES (?, ?, ?, ?, ?, ?, ?)`
        )
        .run(
          slug,
          name,
          body.parent_id ? Number(body.parent_id) : null,
          String(body.description || ""),
          String(body.image_url || "/images/editorial/cat-skincare.jpg"),
          Number(body.sort_order || 99),
          body.is_featured ? 1 : 0
        );
      return NextResponse.json({ id: Number(info.lastInsertRowid), slug, name }, { status: 201 });
    }

    if (type === "brand") {
      const name = String(body.name || "").trim();
      if (!name) return NextResponse.json({ error: "Brand name is required." }, { status: 400 });
      const slug = slugify(body.slug || name);
      const info = db
        .prepare(
          `INSERT INTO brands (slug, name, logo_url, description, is_featured) VALUES (?, ?, ?, ?, ?)`
        )
        .run(
          slug,
          name,
          String(body.logo_url || ""),
          String(body.description || ""),
          body.is_featured ? 1 : 0
        );
      return NextResponse.json({ id: Number(info.lastInsertRowid), slug, name }, { status: 201 });
    }

    if (type === "bundle") {
      const name = String(body.name || "").trim();
      if (!name) return NextResponse.json({ error: "Bundle name is required." }, { status: 400 });
      const slug = slugify(body.slug || name);
      const productIds = Array.isArray(body.product_ids)
        ? body.product_ids.map(Number).filter((n: number) => Number.isInteger(n) && n > 0)
        : [];
      const info = db
        .prepare(
          `INSERT INTO bundles (slug, name, tagline, description, category_tag, image_url, product_ids, is_featured, sort_order) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`
        )
        .run(
          slug,
          name,
          String(body.tagline || ""),
          String(body.description || ""),
          String(body.category_tag || "Beauty Combination"),
          String(body.image_url || "/images/editorial/cat-skincare.jpg"),
          JSON.stringify(productIds),
          body.is_featured ? 1 : 0,
          Number(body.sort_order || 10)
        );
      return NextResponse.json({ id: Number(info.lastInsertRowid), slug, name }, { status: 201 });
    }

    return NextResponse.json({ error: "Unknown taxonomy type" }, { status: 400 });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to save entry" },
      { status: 400 }
    );
  }
}

export async function DELETE(req: NextRequest) {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const type = req.nextUrl.searchParams.get("type");
  const id = Number(req.nextUrl.searchParams.get("id"));
  if (!Number.isInteger(id) || id <= 0) {
    return NextResponse.json({ error: "Invalid ID" }, { status: 400 });
  }
  const db = getDb();
  try {
    if (type === "bundle") {
      db.prepare(`DELETE FROM bundles WHERE id = ?`).run(id);
      return NextResponse.json({ ok: true });
    }
    if (type === "category") {
      db.prepare(`DELETE FROM categories WHERE id = ?`).run(id);
      return NextResponse.json({ ok: true });
    }
    if (type === "brand") {
      db.prepare(`DELETE FROM brands WHERE id = ?`).run(id);
      return NextResponse.json({ ok: true });
    }
    return NextResponse.json({ error: "Unknown type" }, { status: 400 });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Cannot delete item with linked products" },
      { status: 400 }
    );
  }
}
