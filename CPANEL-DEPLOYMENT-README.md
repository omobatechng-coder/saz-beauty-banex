# SAZ BEAUTY BANEX — cPanel Node.js Deployment Guide

**Package:** `SAZ-BEAUTY-BANEX-CPANEL.zip`  
**Stack:** Next.js 16 (App Router) + SQLite (`better-sqlite3` with FTS5) + Vanilla CSS  
**Designed by @omobatechng**

> **IMPORTANT:** Deploy to a **staging/preview subdomain first** (e.g. `preview.sazbeautybanex.com`) for final review before pointing your production domain.

---

## What Is Included in This Package

- `.next/` — Verified production Next.js server & static asset build (excluding development caches).
- `public/` — All editorial campaign visuals, category imagery, and writable `public/uploads/` folder.
- `data/seed-catalogue.json` — Complete verified Nigerian beauty catalogue (**5,007 products** across **339 brands**, **Cosmetics/Skincare/Body Care first**, zero prices).
- `server.js` — cPanel Phusion Passenger / Node.js production startup server.
- `package.json` & `package-lock.json` — Exact dependency manifest for clean server-side `npm install`.
- `next.config.mjs` — Next.js production configuration (zero TypeScript required at runtime).
- `.env.example` — Sample environment variable configuration (contains no real secrets).

> No `node_modules`, development databases, test credentials, or private `.env` files are bundled. On first startup, the app automatically creates and seeds `saz-beauty.db` inside your configured persistent `DATA_DIR`.

---

## Step-by-Step cPanel Deployment Instructions

### 1. Upload and Extract the ZIP
1. Log in to **cPanel** and open **File Manager**.
2. Create an application folder outside `public_html`, for example:
   - Staging/Preview: `/home/<cpanel_user>/saz-beauty-preview`
   - Production (after approval): `/home/<cpanel_user>/saz-beauty-banex`
3. Also create a separate persistent writable data directory so database updates survive future deployments:
   - `/home/<cpanel_user>/saz-beauty-data` (for preview, use `/home/<cpanel_user>/saz-beauty-preview-data`)
4. Upload `SAZ-BEAUTY-BANEX-CPANEL.zip` into the application folder and click **Extract**.
5. Delete the uploaded `.zip` file after extraction to keep disk usage clean.

### 2. Select the Correct Node.js Version
1. In cPanel, open **Setup Node.js App** (under the Software section).
2. Click **Create Application**.
3. Select **Node.js version `22.x`** (or **`20.x LTS`** — Node.js 20.9+ is required).
4. Set **Application mode** to **`Production`**.

### 3. Set the Application Root
1. Set **Application root** to the extracted folder path, e.g.:
   `saz-beauty-preview` (or `saz-beauty-banex` for production).
2. Set **Application URL** to your chosen preview subdomain (e.g. `preview.yourdomain.com`) or domain.
3. Set **Application startup file** to:
   ```text
   server.js
   ```
4. Click **Create**.

### 4. Install Production Dependencies
1. Inside the **Setup Node.js App** screen for your newly created app, click **Run NPM Install**.
   - This installs Next.js and compiles `better-sqlite3` specifically for your cPanel server's Linux environment and Node.js version.
   - *(Optional SSH alternative)*: Activate the virtual environment command shown at the top of the cPanel Node.js screen, then run:
     ```bash
     npm ci --omit=dev
     ```

### 5. Configure Environment Variables (Required for Security)
No default administrator credentials are active. Inside **Setup Node.js App → Environment variables**, add the following variables (or create a private `.env` file with permissions `600` using `.env.example` as a template):

| Variable | Example Value | Notes |
| --- | --- | --- |
| `NODE_ENV` | `production` | Keeps Next.js in production mode |
| `NEXT_PUBLIC_SITE_URL` | `https://preview.yourdomain.com` | Used for `sitemap.xml`, `robots.txt` & Open Graph |
| `DATA_DIR` | `/home/<cpanel_user>/saz-beauty-preview-data` | Persistent writable folder for `saz-beauty.db` |
| `ADMIN_USERNAME` | `saz_admin` | Choose your administrator username |
| `ADMIN_PASSWORD` | *(strong unique password, min 8 chars)* | Required to enable `/admin` login |
| `ADMIN_SESSION_SECRET` | *(32+ random hex characters)* | Generate via `openssl rand -hex 32` |

Click **Save** after adding all environment variables.

### 6. Verify Startup Command / Entry File
- Confirm **Application startup file** is set to `server.js`.
- If running via SSH / PM2 / systemd outside Passenger, the startup command is:
  ```bash
  NODE_ENV=production node server.js
  ```

### 7. Start or Restart the Application
1. Click **Restart** (or **Start App**) in **Setup Node.js App**.
2. Visit your configured URL.
   - The very first request automatically creates `saz-beauty.db` inside `DATA_DIR`, builds the SQLite FTS5 search index, seeds all **5,007 verified products**, **339 brands**, **6 departments**, **5 curated bundles**, **10 Nigerian market trends**, and **discovery workflow candidates** (~1–2 seconds once).
   - Subsequent requests load in milliseconds from SQLite + memory cache.

### 8. Connect the Domain or Subdomain & Enable SSL
1. In cPanel **Domains**, ensure your subdomain (e.g. `preview.yourdomain.com`) or primary domain points to the hosting account.
2. In **Setup Node.js App**, verify **Application URL** matches that exact domain/subdomain (cPanel automatically configures the `.htaccess` Passenger proxy).
3. In cPanel **SSL/TLS Status**, run **AutoSSL** so HTTPS is active (admin session cookies automatically enforce the `Secure` flag over HTTPS).

---

## Post-Deployment Verification Checklist

- [ ] Homepage opens with **Skincare, Body Care, Hair Care, Fragrances & Personal Care, Beauty Accessories** ahead of **Makeup**.
- [ ] Zero product prices appear anywhere on cards, product pages, or JSON-LD.
- [ ] Live header search, `/shop` filters, and pagination respond smoothly.
- [ ] Individual **Enquire on WhatsApp** and Multi-Product **Enquiry List** open `https://wa.me/2349066062929?text=...`.
- [ ] `/admin` accepts your configured `ADMIN_USERNAME` and `ADMIN_PASSWORD` and displays **Product Catalogue**, **Stock Management**, **Market Intelligence & Discovery**, and **Customer Interest & Demand**.
- [ ] Confirm `saz-beauty.db` exists inside your persistent `DATA_DIR`.
