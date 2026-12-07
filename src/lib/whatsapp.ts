import type { EnquiryItem } from "./types";

export const DEFAULT_WHATSAPP_NUMBER = "+2349066062929";

export function normalizeWhatsAppNumber(phone?: string | null): string {
  const digits = (phone || DEFAULT_WHATSAPP_NUMBER).replace(/[^\d]/g, "");
  return digits || "2349066062929";
}

export function formatPhoneDisplay(phone?: string | null): string {
  const raw = (phone || DEFAULT_WHATSAPP_NUMBER).trim();
  const digits = raw.replace(/[^\d]/g, "");
  if (digits.startsWith("234") && digits.length === 13) {
    return `+234 ${digits.slice(3, 6)} ${digits.slice(6, 9)} ${digits.slice(9)}`;
  }
  return raw || DEFAULT_WHATSAPP_NUMBER;
}

export function buildWhatsAppUrl(phone: string | undefined, message: string): string {
  const digits = normalizeWhatsAppNumber(phone);
  return `https://wa.me/${digits}?text=${encodeURIComponent(message)}`;
}

export function buildProductEnquiryUrl(params: {
  phone?: string;
  productName: string;
  brandName: string;
  productUrl: string;
  shade?: string;
  sizeVolume?: string;
}): string {
  const lines = [
    "Hello Saz Beauty Banex, I am interested in this product:",
    "",
    `Product: ${params.productName}`,
    `Brand: ${params.brandName}`,
  ];
  if (params.shade) {
    lines.push(`Preferred Shade / Variation: ${params.shade}`);
  }
  if (params.sizeVolume) {
    lines.push(`Size / Volume: ${params.sizeVolume}`);
  }
  lines.push(`Product Link: ${params.productUrl}`);
  lines.push("");
  lines.push("Please confirm availability and provide further details.");
  return buildWhatsAppUrl(params.phone, lines.join("\n"));
}

export function buildConsolidatedEnquiryUrl(params: {
  phone?: string;
  items: EnquiryItem[];
  origin: string;
  customerNote?: string;
}): string {
  const lines = [
    "Hello Saz Beauty Banex,",
    "I would like to enquire about the following products:",
    "",
  ];

  params.items.forEach((item, index) => {
    lines.push(`${index + 1}. ${item.name}`);
    lines.push(`   Brand: ${item.brandName}`);
    if (item.shade) {
      lines.push(`   Shade / Variation: ${item.shade}`);
    }
    lines.push(`   Quantity: ${item.quantity}`);
    lines.push(`   Link: ${params.origin}/product/${item.slug}`);
    lines.push("");
  });

  if (params.customerNote?.trim()) {
    lines.push(`Additional Note: ${params.customerNote.trim()}`);
    lines.push("");
  }

  lines.push("Please confirm availability and provide further information.");
  lines.push("Thank you.");

  return buildWhatsAppUrl(params.phone, lines.join("\n"));
}

export function buildBundleEnquiryUrl(params: {
  phone?: string;
  bundleName: string;
  products: { name: string; brand_name: string }[];
  bundleUrl: string;
}): string {
  const lines = [
    "Hello Saz Beauty Banex, I am interested in this curated beauty combination:",
    "",
    `Combination: ${params.bundleName}`,
    "Included Products:",
    ...params.products.map((p, idx) => `${idx + 1}. ${p.brand_name} — ${p.name}`),
    "",
    `Link: ${params.bundleUrl}`,
    "Please confirm availability and provide further details.",
  ];
  return buildWhatsAppUrl(params.phone, lines.join("\n"));
}

export function buildConsultationWhatsAppUrl(params: {
  phone?: string;
  name: string;
  skinType: string;
  concerns: string[];
  sensitivity: string;
  currentRoutine: string;
  goals: string;
}): string {
  const lines = [
    "Hello Saz Beauty Banex, I would like a Free Skincare Consultation:",
    "",
    `Name: ${params.name}`,
    `Skin Type: ${params.skinType}`,
    `Primary Concerns: ${params.concerns.join(", ") || "General Care"}`,
    `Skin Sensitivity: ${params.sensitivity}`,
  ];
  if (params.currentRoutine.trim()) {
    lines.push(`Current Routine: ${params.currentRoutine.trim()}`);
  }
  if (params.goals.trim()) {
    lines.push(`Beauty & Skincare Goals: ${params.goals.trim()}`);
  }
  lines.push("");
  lines.push("Please recommend suitable products from your catalogue. Thank you!");
  return buildWhatsAppUrl(params.phone, lines.join("\n"));
}
