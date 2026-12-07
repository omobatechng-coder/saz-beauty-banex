# SAZ BEAUTY BANEX — Nigerian Beauty Catalogue, Market Intelligence & WhatsApp Concierge Platform

A production-ready, multi-page beauty and cosmetics discovery platform built for **SAZ BEAUTY BANEX** with a light glass editorial interface, SQLite + FTS5 architecture engineered for **10,000+ products**, **Cosmetics, Skincare & Body Care first** merchandising (Makeup secondary), Stock & Availability Intelligence, Nigerian Market Research & Discovery Workflow, Privacy-First Customer Search Analytics, zero displayed prices, and direct WhatsApp enquiry flows.

**Designed by @omobatechng**

## Key Capabilities

- **5,024 Verified Nigerian-Market Beauty Products (10,000+ Ready Architecture)**:
  - Cosmetics & General Beauty First: **Skincare (1,757)**, **Hair Care (1,210)**, **Body Care (661)**, **Fragrances & Personal Care (399)**, **Beauty Accessories (52)**, and **Makeup — Secondary (945)** across **347 verified brands**.
  - SQLite WAL + 32MB page cache + FTS5 full-text search + composite indexes + 30s TTL read cache + server-side pagination.
  - Every product includes verified original packaging photographs, recorded provenance (`source_name`, `source_url`, `last_info_verified_at`), and zero prices.
- **Stock & Availability Intelligence (Strict Separation from Popularity)**:
  - Distinguishes **Confirmed Available**, **Listed — Stock Confirmation Required** (default for all newly researched/imported items), **Restocking Flagged**, and **Discontinued**.
  - Includes supplier tracking, last stock verification timestamp, and batch CSV/JSON **Supplier Stock Feed Sync** (`/api/admin/stock-sync`).
- **Nigerian Market Intelligence & 10-Step Discovery Workflow (`/admin`)**:
  - Tracks Nigerian beauty search demand (sunscreens without white cast, dark-spot serums, acne cleansers, body lotions/scrubs, Arabian perfumes & body mists, hair growth oils).
  - Discovery queue with automatic duplicate detection and 1-click **Approve to Catalogue** (strictly defaults to `confirmation_required`).
  - Product Demand Ranking separating **Measured Customer Demand** (WhatsApp clicks, list additions, product views) from **Market Popularity** (search interest, trend direction, retail visibility).
- **Privacy-First Anonymous Customer Search Analytics (`/api/analytics/track`)**:
  - Records anonymous search terms, **zero-result failed searches (catalogue gaps)**, most viewed products, popular departments/brands, and WhatsApp enquiry activity without storing personal data or IP addresses.
- **WhatsApp Enquiry Concierge (`+234 906 606 2929`)**:
  - Configurable single source of truth via Admin CMS (`site_settings`).
  - Individual product **Enquire on WhatsApp** button and persistent **Multi-Product Enquiry List** (`localStorage` + drawer + `/enquiry-list`).

## Local Development & Deployment

```bash
npm install
npm run dev
```

For production:

```bash
npm run build
npm start
```

### Environment Variables

See [`.env.example`](./.env.example) and [`CPANEL-DEPLOYMENT-README.md`](./CPANEL-DEPLOYMENT-README.md) for complete setup instructions. No default administrator credentials are active; `/admin` stays safely disabled until `ADMIN_PASSWORD` and `ADMIN_SESSION_SECRET` are set.

| Variable | Required | Purpose |
| --- | --- | --- |
| `ADMIN_USERNAME` | Recommended | Admin CMS username (`/admin`, defaults to `admin` once password is set) |
| `ADMIN_PASSWORD` | **Yes** | Strong administrator password (min 8 chars) |
| `ADMIN_SESSION_SECRET` | **Yes** | Random secret (min 16 chars, e.g. `openssl rand -hex 32`) signing admin session cookies |
| `DATA_DIR` / `DATABASE_PATH` | Optional | Persistent writable folder/path for `saz-beauty.db` (defaults to `./data/saz-beauty.db`) |
| `NEXT_PUBLIC_SITE_URL` | Recommended | Canonical URL base for `sitemap.xml` and `robots.txt` |
