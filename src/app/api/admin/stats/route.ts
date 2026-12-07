import { NextResponse } from "next/server";
import {
  getAllCategoriesFlat,
  getBrandsWithCounts,
  getBundlesWithProducts,
  getCatalogueStats,
  getSiteSettings,
  listConsultations,
  listContactMessages,
} from "@/lib/db";
import { isAdminAuthenticated } from "@/lib/auth";

export async function GET() {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  return NextResponse.json({
    stats: getCatalogueStats(),
    categories: getAllCategoriesFlat(),
    brands: getBrandsWithCounts(false),
    bundles: getBundlesWithProducts(),
    settings: getSiteSettings(),
    consultations: listConsultations(),
    contacts: listContactMessages(),
  });
}
