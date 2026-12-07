import { NextRequest, NextResponse } from "next/server";
import { listConsultations, saveConsultation } from "@/lib/db";
import { isAdminAuthenticated } from "@/lib/auth";

export async function GET() {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  return NextResponse.json({ items: listConsultations() });
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    // Basic honeypot spam guard
    if (body?.website_hp) {
      return NextResponse.json({ ok: true, id: 0 });
    }
    if (!body?.name?.trim() || !body?.phone?.trim() || !body?.skin_type?.trim()) {
      return NextResponse.json(
        { error: "Please provide your name, WhatsApp/phone number, and skin type." },
        { status: 400 }
      );
    }
    const id = saveConsultation({
      name: String(body.name).slice(0, 120),
      phone: String(body.phone).slice(0, 40),
      email: String(body.email || "").slice(0, 120),
      skin_type: String(body.skin_type).slice(0, 60),
      concerns: Array.isArray(body.concerns) ? body.concerns.map(String).slice(0, 10) : [],
      sensitivity: String(body.sensitivity || "Normal").slice(0, 60),
      current_routine: String(body.current_routine || "").slice(0, 1000),
      goals: String(body.goals || "").slice(0, 1000),
    });
    return NextResponse.json({ ok: true, id }, { status: 201 });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to save consultation" },
      { status: 400 }
    );
  }
}
