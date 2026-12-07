===============================================================================
SAZ BEAUTY BANEX — STANDARD cPANEL PHP & MYSQL DEPLOYMENT GUIDE
===============================================================================
Domain Target:       https://sazbeautycosmetic.com.ng
Official WhatsApp:   +234 906 606 2929
Technology Stack:    PHP 8.2+ | MySQL / MariaDB | HTML5 | CSS3 | Vanilla JS
Hosting Required:    Standard cPanel Shared Hosting (ZERO Node.js / npm / SSH)
Catalogue Included:  5,007 Verified Products | 339 Brands | 73 Categories
Designed by:         @omobatechng
===============================================================================

1. SERVER REQUIREMENTS (STANDARD cPANEL SHARED HOSTING)
-------------------------------------------------------------------------------
- PHP 8.2 or higher (select PHP 8.2 / 8.3 in cPanel -> MultiPHP Manager)
- MySQL 5.7+ / 8.0+ or MariaDB 10.3+
- Required PHP Extensions (standard on cPanel):
    pdo, pdo_mysql, mbstring, json, fileinfo, gd
- Apache with mod_rewrite enabled (standard on cPanel for .htaccess clean URLs)
- No Node.js, no npm, no Passenger, no Docker, no SSH required!

2. QUICK INSTALLATION (RECOMMENDED — BROWSER WIZARD)
-------------------------------------------------------------------------------
Step A — Create MySQL Database in cPanel:
  1. Log into cPanel -> open "MySQL® Databases" (or "Manage My Databases").
  2. Create a new database (e.g., youruser_sazbeauty).
  3. Create a new MySQL user with a strong password (e.g., youruser_sazadmin).
  4. Under "Add User To Database", assign the user to the database and tick
     "ALL PRIVILEGES", then click "Make Changes".
  5. Note down:
     - Host: localhost
     - Database Name
     - Database Username
     - Database Password

Step B — Upload & Extract ZIP to public_html:
  1. Open cPanel -> File Manager -> navigate into public_html/ (or your target
     staging/addon domain folder).
  2. Click "Upload" and upload SAZ-BEAUTY-BANEX-CPANEL-PHP.zip.
  3. Right-click SAZ-BEAUTY-BANEX-CPANEL-PHP.zip -> click "Extract".
  4. Verify that index.php, .htaccess, admin/, api/, css/, js/, images/,
     includes/, pages/, config/, database/, installation/, and uploads/ are
     directly inside public_html/ (NOT nested inside an extra subfolder).
  5. Delete the uploaded SAZ-BEAUTY-BANEX-CPANEL-PHP.zip archive from
     public_html/ once extracted.

Step C — Run the Browser Installation Wizard:
  1. Visit https://sazbeautycosmetic.com.ng/installation/ in your browser
     (visiting the root domain before setup automatically redirects here).
  2. Step 1: Confirm all PHP 8.2+ extensions and writable folder checks pass.
  3. Step 2: Enter your MySQL Host, Database Name, Username, and Password,
     then click "Test Connection".
  4. Step 3: Click "Create Tables & Import Catalogue". The wizard builds all
     16 MySQL tables and imports all 5,007 verified beauty products across 339
     brands in safe 250-item batches (so shared hosting never times out).
  5. Step 4: Create your private Administrator Username, Email, and strong
     Password (there are NO hardcoded default credentials), confirm your
     WhatsApp number (+2349066062929) and Site URL, then click
     "Complete Installation & Lock Wizard".

Step D — Post-Install Security Cleanup (Strongly Recommended):
  - The wizard automatically writes config/config.php (0640) and creates
    installation/installed.lock to permanently block re-installation.
  - For maximum hardening, delete the /installation/ folder via cPanel
    File Manager once installation succeeds.

3. ALTERNATIVE DATABASE IMPORT (phpMyAdmin)
-------------------------------------------------------------------------------
If you prefer importing the database manually before using config.php:
  1. Open cPanel -> phpMyAdmin -> select your newly created database.
  2. Click the "Import" tab -> choose saz_beauty_setup.sql (included both
     standalone and at database/saz_beauty_setup.sql).
  3. Click "Go" to create all 16 tables and load all 5,007 products.
  4. Copy config/config.sample.php to config/config.php and fill in your
     MySQL credentials, or run the installer Step 4 to create your first admin.

4. ACCESSING THE ADMIN DASHBOARD
-------------------------------------------------------------------------------
URL: https://sazbeautycosmetic.com.ng/admin/
Sign in using the username and password you created in Step 4 of installation.

Inside the Admin Dashboard you can manage:
  1. Product Catalogue (Add/Edit/Delete products, upload photos, duplicate check)
  2. Stock Management (Confirm availability, supplier info, stock audit log)
  3. Brands & Categories (CRUD, logos, department sort priority)
  4. Nigerian Market Intelligence & Product Discovery Queue
  5. Privacy-First Anonymous Customer Search & Demand Analytics
  6. Customer Enquiries (Skincare Consultations & Contact Form Messages)
  7. Bulk CSV Catalogue & Stock Sync Import/Export
  8. Website, Hero Banner, Announcement Bar & Optional SMTP Email Settings

5. OPTIONAL SMTP EMAIL NOTIFICATIONS (cPANEL EMAIL)
-------------------------------------------------------------------------------
Consultation and Contact submissions are ALWAYS saved safely into MySQL even
without SMTP. To also receive instant email alerts:
  1. Create an email account in cPanel (e.g., hello@sazbeautycosmetic.com.ng).
  2. In Admin Dashboard -> Tab 8 (Store & SMTP Settings), set:
     - Enable SMTP Notifications: Enabled
     - SMTP Host: mail.sazbeautycosmetic.com.ng
     - SMTP Port: 465 (SSL) or 587 (STARTTLS)
     - SMTP Username & Password: your cPanel mailbox credentials
     - Notification Recipient Email: where enquiries should be delivered
  3. Click "Save All Settings", then click "Send Test Email".

6. FOLDER STRUCTURE & SECURITY PERMISSIONS
-------------------------------------------------------------------------------
  public_html/
    index.php           (Front-controller router)
    .htaccess           (Clean URLs, security headers, private folder denial)
    sitemap.php         (Dynamic XML sitemap served at /sitemap.xml)
    robots.php          (Dynamic robots.txt served at /robots.txt)
    admin/              (Protected PHP Admin Dashboard)
    api/                (Public JSON & form endpoints)
    assets/             (Brand SVG logo & fallback product image)
    config/             (Private DB credentials — blocked by .htaccess)
    css/                (Light-glass editorial design system)
    database/           (schema.sql, saz_beauty_setup.sql, seed_data.json — blocked)
    images/editorial/   (Bespoke hero, category & consultation imagery)
    includes/           (Core PHP libraries & layout partials — blocked)
    installation/       (Browser setup wizard — lock & delete after setup)
    js/                 (Pure Vanilla JS storefront & admin controllers)
    pages/              (15 dynamic storefront templates — blocked direct access)
    uploads/            (Admin uploaded photos — PHP execution disabled)

Recommended permissions: Directories 0755, PHP/CSS/JS files 0644,
config/config.php 0640.

7. TROUBLESHOOTING
-------------------------------------------------------------------------------
- 404 on /shop or /product/...:
  Ensure .htaccess was extracted into public_html/ (enable "Show Hidden Files"
  in cPanel File Manager Settings to verify .htaccess is present).
- 500 Internal Server Error:
  Switch PHP version to 8.2 or 8.3 in cPanel -> MultiPHP Manager and ensure
  pdo_mysql, mbstring, fileinfo, and gd extensions are enabled.
- Database Connection Error:
  Confirm the cPanel prefix on both database name and username
  (e.g., cpaneluser_sazbeauty) and verify ALL PRIVILEGES were granted.
- Image Upload Fails:
  Ensure uploads/, uploads/products/, uploads/brands/, and uploads/banners/
  have 0755 permissions.

===============================================================================
SAZ BEAUTY BANEX — Designed by @omobatechng
===============================================================================
