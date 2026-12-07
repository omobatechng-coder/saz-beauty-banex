# SAZ BEAUTY BANEX — Official Product Catalogue & WhatsApp Enquiry Platform

A production-ready, multi-page beauty and cosmetics discovery platform built for **SAZ BEAUTY BANEX** with a light glass editorial interface, SQLite + FTS5 product database engineered for 3,000+ products, zero displayed prices, and direct individual & multi-product WhatsApp enquiry flows.

**Designed by @omobatechng**

## Key Capabilities

- **Verified Product Catalogue (`1,019+` verified launch products, scalable to `3,000–50,000+`)**: Powered by SQLite + FTS5 full-text search with indexed pagination, combined multi-facet filters (category, subcategory, brand, product type, skin type, skin concern, shade variations) and original verified product photographs.
- **Zero Prices & Zero Checkout**: Strictly discovery and WhatsApp-enquiry driven — no prices, no card checkout, and no price/offer fields in Product JSON-LD structured data.
- **WhatsApp Enquiry Concierge (`+234 906 606 2929`)**:
  - Configurable single source of truth via Admin CMS (`site_settings`).
  - Individual product **Enquire on WhatsApp** button prefilled with product name, brand, selected shade/size, and live product link.
  - Persistent **Multi-Product Enquiry List** (`localStorage` + slide-over drawer + dedicated `/enquiry-list` page) compiling multiple products, shades, quantities, and notes into one URL-encoded WhatsApp message.
- **Complete Multi-Page Architecture**:
  - `/` Homepage (Announcement Bar, Editorial Hero, Categories, Featured Products, Popular Brands, New Arrivals, Curated Bundles, Skincare Consultation, Brand Story, WhatsApp CTA)
  - `/shop` Shop All Products
  - `/category/[slug]` Department & Subcategory Pages
  - `/brands` & `/brand/[slug]` Brands Directory & Individual Brand Pages
  - `/product/[slug]` Individual Product Detail Page (Zoom gallery, shade swatches, specs, verified ingredients, More from Brand, Related Products)
  - `/bundles` Curated Beauty Combinations & Bundles
  - `/consultation` Free Skincare Consultation (saves to DB + WhatsApp specialist handoff)
  - `/enquiry-list` Multi-Product Enquiry Review Page
  - `/about`, `/contact`, `/faq`, `/privacy`, `/terms`
  - `/sitemap.xml` & `/robots.txt`
- **Protected Admin CMS (`/admin`)**:
  - Add / Edit / Delete products with image uploads & original-photo verification flagging
  - Bulk CSV / JSON Import & CSV Export (built to scale effortlessly beyond 3,000+ SKUs)
  - Category, Brand & Bundle management
  - Live editing of Official WhatsApp number, Store Address, Opening Hours, Hero Banner & Rotating Announcement Bar messages
  - Consultations & Contact Inquiries viewer

## Local Development & Deployment

```bash
npm install
npm run dev
```

For production build:

```bash
npm run build
npm start
```

### Environment Variables

| Variable | Default | Purpose |
| --- | --- | --- |
| `ADMIN_USERNAME` | `admin` | Admin CMS username (`/admin`) |
| `ADMIN_PASSWORD` | `SazBeauty2026!` | Admin CMS password (override in production) |
| `ADMIN_SESSION_SECRET` | built-in fallback | HMAC secret signing admin session cookies |
| `NEXT_PUBLIC_SITE_URL` | `https://sazbeautybanex.com` | Canonical URL base for `sitemap.xml` and `robots.txt` |
