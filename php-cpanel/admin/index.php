<?php
declare(strict_types=1);

require_once dirname(__DIR__) . '/includes/bootstrap.php';
if (!is_app_installed()) {
    header('Location: /installation/');
    exit;
}
require_once dirname(__DIR__) . '/includes/db.php';
require_once dirname(__DIR__) . '/includes/whatsapp.php';
require_once dirname(__DIR__) . '/includes/icons.php';

$csrf = csrf_token();
$loggedIn = is_admin_logged_in();
$adminUsername = (string)($_SESSION['saz_admin_username'] ?? '');
$dbBootError = '';
try {
    $settings = get_site_settings();
} catch (Throwable $ex) {
    error_log('[SAZ ADMIN] DB init error: ' . $ex->getMessage());
    $dbBootError = 'Unable to connect to MySQL using config/config.php. Please verify db_name, db_user, and db_pass in cPanel File Manager.';
    $settings = ['whatsapp_number' => SAZ_DEFAULT_WHATSAPP];
}
?>
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Admin Dashboard | SAZ BEAUTY BANEX</title>
  <meta name="robots" content="noindex, nofollow" />
  <link rel="icon" type="image/svg+xml" href="/assets/logo.svg" />
  <link rel="preconnect" href="https://fonts.googleapis.com" />
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
  <link href="https://fonts.googleapis.com/css2?family=Cormorant+Garamond:wght@500;600&family=Plus+Jakarta+Sans:wght@400;500;600;700&display=swap" rel="stylesheet" />
  <link rel="stylesheet" href="/css/style.css?v=20261207c" />
  <style>
    .admin-shell { max-width: 1360px; margin: 0 auto; padding: 24px 20px 64px; }
    .admin-topbar { display: flex; align-items: center; justify-content: space-between; gap: 16px; flex-wrap: wrap; padding: 16px 24px; margin-bottom: 22px; }
    .admin-tabs { display: flex; gap: 8px; flex-wrap: wrap; margin-bottom: 22px; }
    .admin-tab { padding: 10px 16px; border-radius: 999px; border: 1px solid var(--border-subtle); background: rgba(255,255,255,0.85); color: var(--text-secondary); font-size: 13px; font-weight: 500; cursor: pointer; transition: all 0.2s ease; }
    .admin-tab:hover { border-color: var(--rose-deep); color: var(--text-charcoal); }
    .admin-tab.active { background: var(--text-charcoal); color: #fff; border-color: var(--text-charcoal); }
    .admin-kpi-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(185px, 1fr)); gap: 14px; margin-bottom: 24px; }
    .admin-kpi { padding: 18px 20px; }
    .admin-kpi-val { font-family: var(--font-serif); font-size: 2rem; font-weight: 600; color: var(--text-charcoal); line-height: 1.1; }
    .admin-kpi-lbl { font-size: 11.5px; text-transform: uppercase; letter-spacing: 0.12em; color: var(--text-muted); margin-top: 6px; }
    .admin-table-wrap { overflow-x: auto; }
    .admin-table { width: 100%; border-collapse: collapse; font-size: 13px; }
    .admin-table th { text-align: left; font-size: 11px; text-transform: uppercase; letter-spacing: 0.1em; color: var(--text-muted); padding: 11px 12px; border-bottom: 1px solid var(--border-rose); white-space: nowrap; }
    .admin-table td { padding: 11px 12px; border-bottom: 1px solid var(--border-subtle); vertical-align: middle; }
    .admin-modal-backdrop { position: fixed; inset: 0; background: rgba(41,37,38,0.35); backdrop-filter: blur(6px); z-index: 900; display: flex; align-items: center; justify-content: center; padding: 20px; }
    .admin-modal { background: var(--bg-ivory); border: 1px solid var(--border-rose); border-radius: 20px; max-width: 760px; width: 100%; max-height: 90vh; overflow-y: auto; padding: 28px; box-shadow: 0 24px 60px rgba(41,37,38,0.16); }
    .admin-thumb { width: 42px; height: 42px; border-radius: 8px; object-fit: contain; background: #fff; border: 1px solid var(--border-subtle); padding: 3px; }
  </style>
  <script>
    window.SAZ_ADMIN = <?= json_encode([
        'csrfToken' => $csrf,
        'loggedIn' => $loggedIn,
        'username' => $adminUsername,
        'whatsappDigits' => wa_normalize($settings['whatsapp_number'] ?? SAZ_DEFAULT_WHATSAPP),
    ], JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES) ?>;
  </script>
</head>
<body>

<?php if ($dbBootError !== ''): ?>
  <div style="min-height:100vh; display:flex; align-items:center; justify-content:center; padding:24px;">
    <div class="glass-panel" style="max-width:520px; width:100%; padding:36px; text-align:center;">
      <?= render_brand_logo() ?>
      <h1 style="font-family:var(--font-serif); font-size:1.8rem; margin:16px 0 8px;">Database Connection Notice</h1>
      <p style="font-size:14px; color:#8B2635; line-height:1.65;"><?= e($dbBootError) ?></p>
    </div>
  </div>
<?php elseif (!$loggedIn): ?>
  <div style="min-height:100vh; display:flex; align-items:center; justify-content:center; padding:24px;">
    <div class="glass-panel" style="max-width:440px; width:100%; padding:36px;">
      <div style="text-align:center; margin-bottom:24px;">
        <?= render_brand_logo() ?>
        <h1 style="font-family:var(--font-serif); font-size:1.9rem; font-weight:500; margin:16px 0 6px;">Catalogue &amp; Intelligence Admin</h1>
        <p style="font-size:13px; color:var(--text-secondary); margin:0;">
          Sign in with the administrator username or email created during installation.
        </p>
      </div>

      <form id="admin-login-form" style="display:flex; flex-direction:column; gap:14px;" novalidate>
        <div class="form-field">
          <label class="form-label" for="login-user">Username or Email</label>
          <input id="login-user" type="text" name="username" class="form-input" required autocomplete="username" />
        </div>
        <div class="form-field">
          <label class="form-label" for="login-pass">Password</label>
          <input id="login-pass" type="password" name="password" class="form-input" required autocomplete="current-password" />
        </div>
        <div id="login-error" class="is-hidden" style="color:#8B2635; font-size:13px; padding:10px 12px; background:rgba(166,38,57,0.08); border-radius:10px;"></div>
        <button type="submit" class="btn btn-primary btn-lg" style="width:100%;">Sign In to Admin</button>
      </form>

      <div style="text-align:center; margin-top:20px; font-size:12.5px; color:var(--text-muted);">
        <a href="/" style="color:var(--rose-deep);">&larr; Return to Storefront</a>
      </div>
    </div>
  </div>
<?php else: ?>
  <div class="admin-shell">
    <header class="glass-panel admin-topbar">
      <div style="display:flex; align-items:center; gap:14px; flex-wrap:wrap;">
        <?= render_brand_logo() ?>
        <span class="badge badge-rose">Admin CMS &amp; Intelligence</span>
      </div>
      <div style="display:flex; align-items:center; gap:10px; flex-wrap:wrap;">
        <span style="font-size:13px; color:var(--text-secondary);">Signed in as <strong><?= e($adminUsername) ?></strong></span>
        <a href="/" target="_blank" class="btn btn-outline btn-sm">View Storefront &nearr;</a>
        <a href="/admin/logout.php" class="btn btn-ghost btn-sm">Sign Out</a>
      </div>
    </header>

    <!-- Live KPI Summary -->
    <div class="admin-kpi-grid" id="admin-kpis">
      <div class="glass-panel admin-kpi"><div class="admin-kpi-val" id="kpi-products">—</div><div class="admin-kpi-lbl">Total Products</div></div>
      <div class="glass-panel admin-kpi"><div class="admin-kpi-val" id="kpi-confirmed" style="color:#1B6B42;">—</div><div class="admin-kpi-lbl">Confirmed In Stock</div></div>
      <div class="glass-panel admin-kpi"><div class="admin-kpi-val" id="kpi-unverified">—</div><div class="admin-kpi-lbl">Confirm via WhatsApp</div></div>
      <div class="glass-panel admin-kpi"><div class="admin-kpi-val" id="kpi-brands">—</div><div class="admin-kpi-lbl">Active Brands</div></div>
      <div class="glass-panel admin-kpi"><div class="admin-kpi-val" id="kpi-enquiries" style="color:var(--rose-deep);">—</div><div class="admin-kpi-lbl">New Enquiries</div></div>
    </div>

    <!-- Navigation Tabs -->
    <nav class="admin-tabs" role="tablist">
      <button type="button" class="admin-tab active" data-admin-tab="products">1. Product Catalogue</button>
      <button type="button" class="admin-tab" data-admin-tab="stock">2. Stock Management</button>
      <button type="button" class="admin-tab" data-admin-tab="taxonomy">3. Brands &amp; Categories</button>
      <button type="button" class="admin-tab" data-admin-tab="intelligence">4. Market Intelligence</button>
      <button type="button" class="admin-tab" data-admin-tab="analytics">5. Customer Analytics</button>
      <button type="button" class="admin-tab" data-admin-tab="enquiries">6. Customer Enquiries</button>
      <button type="button" class="admin-tab" data-admin-tab="csv">7. Bulk CSV Import/Export</button>
      <button type="button" class="admin-tab" data-admin-tab="settings">8. Store &amp; SMTP Settings</button>
    </nav>

    <div id="admin-toast" class="toast-banner is-hidden" role="status"></div>

    <!-- TAB 1: PRODUCTS -->
    <section class="glass-panel" id="tab-products" style="padding:24px;">
      <div style="display:flex; justify-content:space-between; align-items:center; gap:12px; flex-wrap:wrap; margin-bottom:16px;">
        <div>
          <h2 style="font-family:var(--font-serif); font-size:1.65rem; font-weight:500; margin:0;">Product Catalogue</h2>
          <p style="font-size:13px; color:var(--text-secondary); margin:4px 0 0;">Manage all 5,007+ beauty products, upload verified product photographs, and review duplicate alerts.</p>
        </div>
        <div style="display:flex; gap:8px; flex-wrap:wrap;">
          <button type="button" class="btn btn-outline btn-sm" id="btn-check-dupes">Duplicate Alerts</button>
          <button type="button" class="btn btn-primary btn-sm" id="btn-add-product">+ Add New Product</button>
        </div>
      </div>

      <div style="display:flex; gap:10px; flex-wrap:wrap; margin-bottom:16px;">
        <input id="adm-prod-q" type="search" class="form-input" style="max-width:280px;" placeholder="Search name, brand, SKU..." />
        <select id="adm-prod-cat" class="form-select" style="max-width:210px;"><option value="">All Departments</option></select>
        <select id="adm-prod-stock" class="form-select" style="max-width:210px;">
          <option value="">All Stock States</option>
          <option value="confirmed_available">Confirmed Available</option>
          <option value="confirmation_required">Confirm via WhatsApp</option>
          <option value="restocking_needed">Restocking Needed</option>
          <option value="discontinued">Discontinued</option>
        </select>
        <button type="button" class="btn btn-outline btn-sm" id="btn-prod-search">Search</button>
      </div>

      <div id="dupes-panel" class="is-hidden" style="margin-bottom:16px; padding:14px; border-radius:12px; background:var(--bg-blush);"></div>

      <div class="admin-table-wrap">
        <table class="admin-table">
          <thead>
            <tr>
              <th>Product</th>
              <th>Brand</th>
              <th>Department</th>
              <th>Stock Status</th>
              <th>Visibility</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody id="adm-products-tbody"></tbody>
        </table>
      </div>
      <div id="adm-products-pager" style="display:flex; justify-content:space-between; align-items:center; margin-top:14px; font-size:13px;"></div>
    </section>

    <!-- TAB 2: STOCK MANAGEMENT -->
    <section class="glass-panel is-hidden" id="tab-stock" style="padding:24px;">
      <div style="display:flex; justify-content:space-between; align-items:center; gap:12px; flex-wrap:wrap; margin-bottom:16px;">
        <div>
          <h2 style="font-family:var(--font-serif); font-size:1.65rem; font-weight:500; margin:0;">Stock Verification &amp; Supplier Tracking</h2>
          <p style="font-size:13px; color:var(--text-secondary); margin:4px 0 0;">Popular or high-demand products are NEVER assumed in stock until explicitly confirmed here.</p>
        </div>
        <a href="/admin/api.php?action=export_stock_csv" class="btn btn-outline btn-sm">Export Stock CSV</a>
      </div>

      <div style="display:flex; gap:10px; flex-wrap:wrap; margin-bottom:16px;">
        <input id="adm-stock-q" type="search" class="form-input" style="max-width:280px;" placeholder="Filter products to verify stock..." />
        <select id="adm-stock-filter" class="form-select" style="max-width:220px;">
          <option value="">All Stock States</option>
          <option value="confirmed_available">Confirmed Available</option>
          <option value="confirmation_required">Confirmation Required</option>
          <option value="restocking_needed">Restocking Needed</option>
          <option value="discontinued">Discontinued</option>
        </select>
        <button type="button" class="btn btn-outline btn-sm" id="btn-stock-search">Filter</button>
      </div>

      <div class="admin-table-wrap">
        <table class="admin-table">
          <thead>
            <tr>
              <th>Product</th>
              <th>Current Status</th>
              <th>Supplier</th>
              <th>Last Verified</th>
              <th>Quick Update</th>
            </tr>
          </thead>
          <tbody id="adm-stock-tbody"></tbody>
        </table>
      </div>
    </section>

    <!-- TAB 3: BRANDS & CATEGORIES -->
    <section class="glass-panel is-hidden" id="tab-taxonomy" style="padding:24px;">
      <div class="split-editorial" style="align-items:start; gap:28px;">
        <div>
          <h2 style="font-family:var(--font-serif); font-size:1.55rem; font-weight:500; margin:0 0 12px;">Brands Management</h2>
          <form id="brand-form" class="glass-panel" style="padding:16px; margin-bottom:16px; display:flex; flex-direction:column; gap:10px;">
            <input type="hidden" name="id" value="0" />
            <div class="form-row-2">
              <input type="text" name="name" class="form-input" placeholder="Brand name *" required />
              <input type="text" name="logo_url" class="form-input" placeholder="Logo URL or upload below" />
            </div>
            <div style="display:flex; gap:8px; align-items:center; flex-wrap:wrap;">
              <input type="file" id="brand-logo-file" accept="image/*" style="font-size:12px;" />
              <button type="button" class="btn btn-outline btn-sm" id="btn-upload-brand-logo">Upload Logo</button>
              <label style="font-size:12.5px; display:flex; align-items:center; gap:6px;"><input type="checkbox" name="is_featured" /> Featured Brand</label>
            </div>
            <textarea name="description" class="form-textarea" style="min-height:60px;" placeholder="Short brand description..."></textarea>
            <div style="display:flex; gap:8px;">
              <button type="submit" class="btn btn-primary btn-sm">Save Brand</button>
              <button type="button" class="btn btn-ghost btn-sm" id="btn-reset-brand">Reset</button>
            </div>
          </form>
          <div style="max-height:420px; overflow-y:auto;">
            <table class="admin-table">
              <thead><tr><th>Brand</th><th>Products</th><th>Actions</th></tr></thead>
              <tbody id="adm-brands-tbody"></tbody>
            </table>
          </div>
        </div>

        <div>
          <h2 style="font-family:var(--font-serif); font-size:1.55rem; font-weight:500; margin:0 0 12px;">Categories &amp; Sort Priority</h2>
          <form id="category-form" class="glass-panel" style="padding:16px; margin-bottom:16px; display:flex; flex-direction:column; gap:10px;">
            <input type="hidden" name="id" value="0" />
            <div class="form-row-2">
              <input type="text" name="name" class="form-input" placeholder="Category name *" required />
              <select name="parent_id" id="cat-parent-select" class="form-select"><option value="">Top-Level Department</option></select>
            </div>
            <div class="form-row-2">
              <input type="number" name="sort_order" class="form-input" value="10" placeholder="Sort order (lower = higher)" />
              <input type="text" name="image_url" class="form-input" placeholder="Banner image URL" />
            </div>
            <textarea name="description" class="form-textarea" style="min-height:60px;" placeholder="Category SEO description..."></textarea>
            <div style="display:flex; gap:8px;">
              <button type="submit" class="btn btn-primary btn-sm">Save Category</button>
              <button type="button" class="btn btn-ghost btn-sm" id="btn-reset-cat">Reset</button>
            </div>
          </form>
          <div style="max-height:420px; overflow-y:auto;">
            <table class="admin-table">
              <thead><tr><th>Category</th><th>Order</th><th>Products</th><th>Edit</th></tr></thead>
              <tbody id="adm-cats-tbody"></tbody>
            </table>
          </div>
        </div>
      </div>
    </section>

    <!-- TAB 4: NIGERIAN MARKET INTELLIGENCE -->
    <section class="glass-panel is-hidden" id="tab-intelligence" style="padding:24px;">
      <h2 style="font-family:var(--font-serif); font-size:1.65rem; font-weight:500; margin:0 0 6px;">Nigerian Market Intelligence &amp; Product Discovery</h2>
      <p style="font-size:13px; color:var(--text-secondary); margin:0 0 20px;">Track trending Nigerian skincare/cosmetics demand and approve verified discovery candidates into the catalogue (always added as Confirmation Required until shelf-verified).</p>

      <div class="split-editorial" style="align-items:start; gap:24px; margin-bottom:24px;">
        <div>
          <h3 style="font-family:var(--font-serif); font-size:1.35rem; margin:0 0 10px;">Trending Nigerian Beauty Keywords</h3>
          <div class="admin-table-wrap">
            <table class="admin-table">
              <thead><tr><th>Keyword</th><th>Department</th><th>Interest</th><th>Trend</th></tr></thead>
              <tbody id="adm-trends-tbody"></tbody>
            </table>
          </div>
        </div>
        <div>
          <h3 style="font-family:var(--font-serif); font-size:1.35rem; margin:0 0 10px;">Submit Discovery Candidate</h3>
          <form id="discovery-form" class="glass-panel" style="padding:16px; display:flex; flex-direction:column; gap:10px;">
            <div class="form-row-2">
              <input type="text" name="name" class="form-input" placeholder="Product name *" required />
              <input type="text" name="brand_name" class="form-input" placeholder="Brand name *" required />
            </div>
            <div class="form-row-2">
              <select name="category_slug" class="form-select">
                <option value="skincare">Skincare</option>
                <option value="body-care">Body Care</option>
                <option value="hair-care">Hair Care</option>
                <option value="fragrances-personal-care">Fragrances &amp; Personal Care</option>
                <option value="beauty-accessories">Beauty Accessories</option>
                <option value="makeup">Makeup (Secondary)</option>
              </select>
              <input type="text" name="size_volume" class="form-input" placeholder="Size / Volume (e.g. 200ml)" />
            </div>
            <input type="text" name="source_name" class="form-input" placeholder="Verified Nigerian retailer / distributor source" />
            <textarea name="description" class="form-textarea" style="min-height:60px;" placeholder="Product description &amp; Nigerian demand notes..."></textarea>
            <button type="submit" class="btn btn-rose btn-sm">Add to Review Queue</button>
          </form>
        </div>
      </div>

      <h3 style="font-family:var(--font-serif); font-size:1.35rem; margin:0 0 10px;">Product Discovery Review Queue</h3>
      <div class="admin-table-wrap">
        <table class="admin-table">
          <thead><tr><th>Candidate</th><th>Source</th><th>Demand Score</th><th>Status</th><th>Decision</th></tr></thead>
          <tbody id="adm-candidates-tbody"></tbody>
        </table>
      </div>
    </section>

    <!-- TAB 5: CUSTOMER ANALYTICS -->
    <section class="glass-panel is-hidden" id="tab-analytics" style="padding:24px;">
      <h2 style="font-family:var(--font-serif); font-size:1.65rem; font-weight:500; margin:0 0 6px;">Anonymous Customer Demand Analytics</h2>
      <p style="font-size:13px; color:var(--text-secondary); margin:0 0 20px;">Privacy-first aggregated insights — zero personal browsing profiles stored.</p>
      <div class="split-editorial" style="align-items:start; gap:24px; margin-bottom:24px;">
        <div>
          <h3 style="font-family:var(--font-serif); font-size:1.35rem; margin:0 0 10px;">Top Customer Searches</h3>
          <table class="admin-table"><thead><tr><th>Search Query</th><th>Count</th><th>Avg Results</th></tr></thead><tbody id="an-top-searches"></tbody></table>
        </div>
        <div>
          <h3 style="font-family:var(--font-serif); font-size:1.35rem; margin:0 0 10px;">Zero-Result Search Gaps (Stocking Opportunities)</h3>
          <table class="admin-table"><thead><tr><th>Missing Product Query</th><th>Searches</th></tr></thead><tbody id="an-zero-searches"></tbody></table>
        </div>
      </div>
      <div class="split-editorial" style="align-items:start; gap:24px;">
        <div>
          <h3 style="font-family:var(--font-serif); font-size:1.35rem; margin:0 0 10px;">Most Enquired &amp; Viewed Products</h3>
          <table class="admin-table"><thead><tr><th>Product</th><th>Views</th><th>List Adds</th><th>WhatsApp</th></tr></thead><tbody id="an-top-products"></tbody></table>
        </div>
        <div>
          <h3 style="font-family:var(--font-serif); font-size:1.35rem; margin:0 0 10px;">Popular Departments &amp; Brands</h3>
          <table class="admin-table"><thead><tr><th>Department / Brand</th><th>Activity</th></tr></thead><tbody id="an-top-facets"></tbody></table>
        </div>
      </div>
    </section>

    <!-- TAB 6: CUSTOMER ENQUIRIES -->
    <section class="glass-panel is-hidden" id="tab-enquiries" style="padding:24px;">
      <h2 style="font-family:var(--font-serif); font-size:1.65rem; font-weight:500; margin:0 0 14px;">Skincare Consultations &amp; Contact Messages</h2>
      <h3 style="font-family:var(--font-serif); font-size:1.35rem; margin:0 0 10px;">Free Skincare Consultation Requests</h3>
      <div class="admin-table-wrap" style="margin-bottom:28px;">
        <table class="admin-table">
          <thead><tr><th>Customer</th><th>Skin Profile</th><th>Goals / Notes</th><th>Status &amp; Action</th></tr></thead>
          <tbody id="adm-consults-tbody"></tbody>
        </table>
      </div>
      <h3 style="font-family:var(--font-serif); font-size:1.35rem; margin:0 0 10px;">Website Contact Messages</h3>
      <div class="admin-table-wrap">
        <table class="admin-table">
          <thead><tr><th>Sender</th><th>Subject &amp; Message</th><th>Status &amp; Action</th></tr></thead>
          <tbody id="adm-contacts-tbody"></tbody>
        </table>
      </div>
    </section>

    <!-- TAB 7: BULK CSV IMPORT / EXPORT -->
    <section class="glass-panel is-hidden" id="tab-csv" style="padding:24px;">
      <h2 style="font-family:var(--font-serif); font-size:1.65rem; font-weight:500; margin:0 0 14px;">Bulk Catalogue &amp; Stock CSV Tools</h2>
      <div class="split-editorial" style="align-items:start; gap:24px;">
        <div class="glass-panel" style="padding:22px;">
          <span class="eyebrow">Full Catalogue CSV</span>
          <h3 style="font-family:var(--font-serif); font-size:1.4rem; margin:6px 0 10px;">Export or Bulk-Import Products</h3>
          <p style="font-size:13px; color:var(--text-secondary);">Columns: <code>name, brand, category_slug, product_type, size_volume, stock_status, supplier_name, main_image, short_description</code></p>
          <a href="/admin/api.php?action=export_products_csv" class="btn btn-outline btn-sm" style="margin-bottom:16px;">Download Full Catalogue CSV</a>
          <form id="csv-products-form" style="display:flex; flex-direction:column; gap:10px;">
            <input type="file" name="csv_file" accept=".csv,text/csv" required />
            <button type="submit" class="btn btn-primary btn-sm">Import Products CSV</button>
          </form>
        </div>

        <div class="glass-panel" style="padding:22px;">
          <span class="eyebrow">Inventory Sync CSV</span>
          <h3 style="font-family:var(--font-serif); font-size:1.4rem; margin:6px 0 10px;">Bulk Stock Verification Sync</h3>
          <p style="font-size:13px; color:var(--text-secondary);">Export stock sheet, update <code>stock_status</code> (<code>confirmed_available</code>, <code>confirmation_required</code>, <code>restocking_needed</code>, <code>discontinued</code>) and <code>supplier_name</code>, then re-upload.</p>
          <a href="/admin/api.php?action=export_stock_csv" class="btn btn-outline btn-sm" style="margin-bottom:16px;">Download Stock Sync CSV</a>
          <form id="csv-stock-form" style="display:flex; flex-direction:column; gap:10px;">
            <input type="file" name="csv_file" accept=".csv,text/csv" required />
            <button type="submit" class="btn btn-rose btn-sm">Sync Stock CSV</button>
          </form>
        </div>
      </div>
    </section>

    <!-- TAB 8: STORE & SMTP SETTINGS -->
    <section class="glass-panel is-hidden" id="tab-settings" style="padding:24px;">
      <h2 style="font-family:var(--font-serif); font-size:1.65rem; font-weight:500; margin:0 0 16px;">Website, WhatsApp &amp; SMTP Email Settings</h2>
      <form id="settings-form" class="form-grid">
        <div class="form-row-2">
          <div class="form-field"><label class="form-label">Business Name</label><input name="business_name" class="form-input" /></div>
          <div class="form-field"><label class="form-label">Site URL</label><input name="site_url" class="form-input" /></div>
        </div>
        <div class="form-row-2">
          <div class="form-field"><label class="form-label">Official WhatsApp Number</label><input name="whatsapp_number" class="form-input" /></div>
          <div class="form-field"><label class="form-label">Store Phone Number</label><input name="phone_number" class="form-input" /></div>
        </div>
        <div class="form-row-2">
          <div class="form-field"><label class="form-label">Store Address</label><input name="store_address" class="form-input" /></div>
          <div class="form-field"><label class="form-label">Opening Hours</label><input name="opening_hours" class="form-input" /></div>
        </div>
        <div class="form-row-2">
          <div class="form-field"><label class="form-label">Hero Headline</label><input name="hero_headline" class="form-input" /></div>
          <div class="form-field"><label class="form-label">Hero Image Path</label><input name="hero_image" class="form-input" /></div>
        </div>
        <div class="form-field"><label class="form-label">Hero Subheadline</label><textarea name="hero_subheadline" class="form-textarea" style="min-height:70px;"></textarea></div>
        <div class="form-field"><label class="form-label">Scrolling Announcement Bar Lines (one message per line)</label><textarea name="announcements_text" class="form-textarea" style="min-height:90px;"></textarea></div>

        <hr style="border:none; border-top:1px solid var(--border-rose); margin:10px 0;" />
        <h3 style="font-family:var(--font-serif); font-size:1.4rem; margin:0;">SMTP Email Notifications (Optional cPanel Webmail SMTP)</h3>
        <div class="form-row-2">
          <div class="form-field">
            <label class="form-label">Enable SMTP Notifications</label>
            <select name="smtp_enabled" class="form-select"><option value="0">Disabled (Save Enquiries to MySQL Only)</option><option value="1">Enabled (Send SMTP Alert Emails)</option></select>
          </div>
          <div class="form-field"><label class="form-label">Notification Recipient Email</label><input name="notification_email" type="email" class="form-input" placeholder="orders@sazbeautycosmetic.com.ng" /></div>
        </div>
        <div class="form-row-2">
          <div class="form-field"><label class="form-label">SMTP Host</label><input name="smtp_host" class="form-input" placeholder="mail.sazbeautycosmetic.com.ng" /></div>
          <div class="form-field"><label class="form-label">SMTP Port &amp; Encryption</label>
            <div style="display:flex; gap:8px;">
              <input name="smtp_port" type="number" class="form-input" value="587" style="max-width:110px;" />
              <select name="smtp_encryption" class="form-select"><option value="tls">STARTTLS (587)</option><option value="ssl">SSL/TLS (465)</option><option value="none">None</option></select>
            </div>
          </div>
        </div>
        <div class="form-row-2">
          <div class="form-field"><label class="form-label">SMTP Username</label><input name="smtp_username" class="form-input" /></div>
          <div class="form-field"><label class="form-label">SMTP Password</label><input name="smtp_password" type="password" class="form-input" autocomplete="new-password" /></div>
        </div>
        <div class="form-row-2">
          <div class="form-field"><label class="form-label">From Email</label><input name="smtp_from_email" type="email" class="form-input" /></div>
          <div class="form-field"><label class="form-label">From Name</label><input name="smtp_from_name" class="form-input" value="SAZ BEAUTY BANEX" /></div>
        </div>

        <div style="display:flex; gap:12px; flex-wrap:wrap; align-items:center;">
          <button type="submit" class="btn btn-primary">Save All Settings</button>
          <button type="button" class="btn btn-outline btn-sm" id="btn-test-smtp">Send Test Email</button>
        </div>
      </form>

      <hr style="border:none; border-top:1px solid var(--border-subtle); margin:28px 0 18px;" />
      <h3 style="font-family:var(--font-serif); font-size:1.35rem; margin:0 0 12px;">Change Admin Password</h3>
      <form id="password-form" style="display:flex; gap:10px; flex-wrap:wrap; align-items:end;">
        <div class="form-field"><label class="form-label">Current Password</label><input type="password" name="current_password" class="form-input" required /></div>
        <div class="form-field"><label class="form-label">New Password (min 8 chars)</label><input type="password" name="new_password" class="form-input" required /></div>
        <button type="submit" class="btn btn-rose btn-sm">Update Password</button>
      </form>
    </section>
  </div>

  <!-- Product Add/Edit Modal -->
  <div class="admin-modal-backdrop is-hidden" id="product-modal-backdrop">
    <div class="admin-modal">
      <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:16px;">
        <h2 id="product-modal-title" style="font-family:var(--font-serif); font-size:1.75rem; font-weight:500; margin:0;">Add Product</h2>
        <button type="button" class="icon-pill-btn" id="btn-close-prod-modal" style="padding:0 10px;">&times;</button>
      </div>
      <form id="product-modal-form" class="form-grid">
        <input type="hidden" name="id" value="0" />
        <div class="form-row-2">
          <div class="form-field"><label class="form-label">Product Name *</label><input name="name" class="form-input" required /></div>
          <div class="form-field"><label class="form-label">Brand Name *</label><input name="brand_name" class="form-input" required list="brands-datalist" /></div>
        </div>
        <datalist id="brands-datalist"></datalist>
        <div class="form-row-2">
          <div class="form-field"><label class="form-label">Department / Category *</label><select name="category_slug" id="pm-cat-select" class="form-select"></select></div>
          <div class="form-field"><label class="form-label">Product Type</label><input name="product_type" class="form-input" placeholder="e.g., Facial Serum, Body Lotion" /></div>
        </div>
        <div class="form-row-2">
          <div class="form-field"><label class="form-label">Size / Volume</label><input name="size_volume" class="form-input" placeholder="e.g., 200ml" /></div>
          <div class="form-field"><label class="form-label">Stock Verification Status</label>
            <select name="stock_status" class="form-select">
              <option value="confirmation_required">Confirm Stock via WhatsApp</option>
              <option value="confirmed_available">Confirmed Available</option>
              <option value="restocking_needed">Restocking Needed</option>
              <option value="discontinued">Discontinued</option>
            </select>
          </div>
        </div>
        <div class="form-field">
          <label class="form-label">Product Photograph URL (or Upload Below)</label>
          <input name="main_image" class="form-input" placeholder="/uploads/products/... or https://..." />
          <div style="display:flex; gap:8px; align-items:center; margin-top:6px;">
            <input type="file" id="pm-image-file" accept="image/*" style="font-size:12px;" />
            <button type="button" class="btn btn-outline btn-sm" id="btn-pm-upload">Upload Photo</button>
          </div>
        </div>
        <div class="form-field"><label class="form-label">Short Description</label><input name="short_description" class="form-input" /></div>
        <div class="form-field"><label class="form-label">Full Description</label><textarea name="description" class="form-textarea" style="min-height:80px;"></textarea></div>
        <div class="form-row-2">
          <div class="form-field"><label class="form-label">Key Ingredients</label><input name="ingredients" class="form-input" /></div>
          <div class="form-field"><label class="form-label">Supplier Name</label><input name="supplier_name" class="form-input" /></div>
        </div>
        <div style="display:flex; gap:18px; flex-wrap:wrap; font-size:13px;">
          <label><input type="checkbox" name="is_visible" checked /> Visible on Storefront</label>
          <label><input type="checkbox" name="is_featured" /> Featured</label>
          <label><input type="checkbox" name="is_new_arrival" /> New Arrival</label>
        </div>
        <div style="display:flex; justify-content:flex-end; gap:10px; margin-top:8px;">
          <button type="button" class="btn btn-outline" id="btn-cancel-prod-modal">Cancel</button>
          <button type="submit" class="btn btn-primary">Save Product</button>
        </div>
      </form>
    </div>
  </div>
<?php endif; ?>

<script src="/js/admin.js?v=20261207b"></script>
</body>
</html>
