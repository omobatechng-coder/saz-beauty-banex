import { NextRequest, NextResponse } from "next/server";
import { listContactMessages, saveContactMessage } from "@/lib/db";
import { isAdminAuthenticated } from "@/lib/auth";

export async function GET() {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  return NextResponse.json({ items: listContactMessages() });
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    if (body?.website_hp) {
      return NextResponse.json({ ok: true, id: 0 });
    }
    if (!body?.name?.trim() || !body?.message?.trim()) {
      return NextResponse.json(
        { error: "Please enter your name and message." },
        { status: 400 }
      );
    }
    if (!body?.phone?.trim() && !body?.email?.trim()) {
      return NextResponse.json(
        { error: "Please provide a WhatsApp number, phone number, or email so we can reply." },
        { status: 400 }
      );
    }
    const id = saveContactMessage({
      name: String(body.name).slice(0, 120),
      phone: String(body.phone || "").slice(0, 40),
      email: String(body.email || "").slice(0, 120),
      subject: String(body.subject || "General Enquiry").slice(0, 160),
      message: String(body.message).slice(0, 2000),
    });
    return NextResponse.json({ ok: true, id }, { status: 201 });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to send message" },
      { status: 400 }
    );
  }
}
