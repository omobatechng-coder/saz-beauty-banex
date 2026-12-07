import React from "react";
import type { Metadata } from "next";
import { isAdminAuthenticated } from "@/lib/auth";
import { AdminClient } from "@/components/AdminClient";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Catalogue Administration",
  robots: { index: false, follow: false },
};

export default async function AdminPage() {
  const authenticated = await isAdminAuthenticated();
  return <AdminClient initialAuthenticated={authenticated} />;
}
