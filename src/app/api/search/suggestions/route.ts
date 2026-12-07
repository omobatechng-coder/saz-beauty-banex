import { NextRequest, NextResponse } from "next/server";
import { getSearchSuggestions } from "@/lib/db";

export async function GET(req: NextRequest) {
  const q = req.nextUrl.searchParams.get("q") || "";
  const data = getSearchSuggestions(q);
  return NextResponse.json(data);
}
