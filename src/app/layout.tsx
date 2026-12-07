import type { Metadata } from "next";
import { Cormorant_Garamond, Plus_Jakarta_Sans } from "next/font/google";
import "./globals.css";
import { getCategoriesTree, getSiteSettings } from "@/lib/db";
import { EnquiryProvider } from "@/components/EnquiryProvider";
import { SiteHeader } from "@/components/SiteHeader";
import { EnquiryDrawer } from "@/components/EnquiryDrawer";
import { SiteFooter } from "@/components/SiteFooter";

const cormorant = Cormorant_Garamond({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-cormorant",
  display: "swap",
});

const jakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-jakarta",
  display: "swap",
});

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL || "https://sazbeautybanex.com"),
  title: {
    default: "SAZ BEAUTY BANEX | Authentic Cosmetics, Makeup & Skincare Catalogue",
    template: "%s | SAZ BEAUTY BANEX",
  },
  description:
    "Explore authentic makeup, dermatologist-trusted skincare, body care, hair care and beauty essentials at Saz Beauty Banex, Abuja. Enquire directly on WhatsApp.",
  openGraph: {
    type: "website",
    siteName: "SAZ BEAUTY BANEX",
    title: "SAZ BEAUTY BANEX | Authentic Cosmetics, Makeup & Skincare",
    description:
      "Curated beauty, makeup and skincare essentials from iconic international brands. Browse verified products and enquire on WhatsApp.",
    images: ["/images/editorial/hero-campaign.jpg"],
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const settings = getSiteSettings();
  const categories = getCategoriesTree(true);

  return (
    <html lang="en" className={`${cormorant.variable} ${jakarta.variable}`}>
      <body>
        <EnquiryProvider settings={settings}>
          <SiteHeader categories={categories} settings={settings} />
          <main>{children}</main>
          <EnquiryDrawer />
          <SiteFooter categories={categories} settings={settings} />
        </EnquiryProvider>
      </body>
    </html>
  );
}
