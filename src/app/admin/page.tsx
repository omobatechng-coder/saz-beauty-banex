import React from "react";
import type { Metadata } from "next";
import { isAdminAuthenticated, isAdminConfigured } from "@/lib/auth";
import { AdminClient } from "@/components/AdminClient";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Catalogue Administration",
  robots: { index: false, follow: false },
};

export default async function AdminPage() {
  const configured = isAdminConfigured();
  const authenticated = configured ? await isAdminAuthenticated() : false;
  return <AdminClient initialAuthenticated={authenticated} adminConfigured={configured} />;
}
