import { NextRequest, NextResponse } from "next/server";
import {
  addDiscoveryCandidate,
  addMarketTrend,
  getCustomerAnalyticsReport,
  getDemandIntelligenceReport,
  getDuplicateAlerts,
  listDiscoveryCandidates,
  listMarketTrends,
  reviewDiscoveryCandidate,
} from "@/lib/db";
import { isAdminAuthenticated } from "@/lib/auth";

export async function GET() {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  return NextResponse.json({
    marketTrends: listMarketTrends(),
    discoveryCandidates: listDiscoveryCandidates(),
    demandReport: getDemandIntelligenceReport(),
    customerAnalytics: getCustomerAnalyticsReport(),
    duplicateAlerts: getDuplicateAlerts(),
  });
}

export async function POST(req: NextRequest) {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  try {
    const body = await req.json();
    const action = body?.action;

    if (action === "add_trend") {
      if (!body?.keyword?.trim()) {
        return NextResponse.json({ error: "Trend keyword is required." }, { status: 400 });
      }
      const trends = addMarketTrend(body);
      return NextResponse.json({ ok: true, marketTrends: trends }, { status: 201 });
    }

    if (action === "add_candidate") {
      if (!body?.name?.trim() || !body?.brand_name?.trim()) {
        return NextResponse.json(
          { error: "Product name and brand name are required." },
          { status: 400 }
        );
      }
      const id = addDiscoveryCandidate(body);
      return NextResponse.json({ ok: true, id, discoveryCandidates: listDiscoveryCandidates() }, { status: 201 });
    }

    if (action === "approve_candidate" || action === "reject_candidate") {
      const id = Number(body?.id);
      if (!Number.isInteger(id) || id <= 0) {
        return NextResponse.json({ error: "Invalid candidate ID." }, { status: 400 });
      }
      const res = reviewDiscoveryCandidate(
        id,
        action === "approve_candidate" ? "approve" : "reject",
        String(body?.review_notes || "")
      );
      if (!res.ok) {
        return NextResponse.json({ error: res.error }, { status: 400 });
      }
      return NextResponse.json({
        ok: true,
        product: res.product,
        discoveryCandidates: listDiscoveryCandidates(),
      });
    }

    return NextResponse.json({ error: "Unknown intelligence action." }, { status: 400 });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Operation failed." },
      { status: 400 }
    );
  }
}
