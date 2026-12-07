<?php
declare(strict_types=1);

require_once __DIR__ . '/bootstrap.php';
require_once __DIR__ . '/db.php';
require_once __DIR__ . '/whatsapp.php';
require_once __DIR__ . '/icons.php';

/**
 * Shared light-glass storefront header, SEO metadata, announcement bar, desktop & mobile navigation, and live search.
 * Expected variables before include:
 *   $pageTitle (string), $pageDescription (string), $canonicalPath (string),
 *   $ogImage (string optional), $jsonLdList (array of arrays optional), $currentPath (string)
 */
$settings = $settings ?? get_site_settings();
$categoriesTree = $categoriesTree ?? get_categories_tree(true);
$currentPath = $currentPath ?? (parse_url($_SERVER['REQUEST_URI'] ?? '/', PHP_URL_PATH) ?: '/');
$pageTitle = $pageTitle ?? 'SAZ BEAUTY BANEX | Authentic Skincare, Cosmetics, Body Care & Beauty in Nigeria';
$pageDescription = $pageDescription ?? 'Explore 5,000+ verified skincare, body care, hair care, fragrance, beauty accessory and makeup products at Saz Beauty Banex, Abuja. Confirm stock directly on WhatsApp.';
$canonicalUrl = base_url($canonicalPath ?? $currentPath);
$ogImageUrl = !empty($ogImage)
    ? (str_starts_with($ogImage, 'http') ? $ogImage : base_url($ogImage))
    : base_url('/images/editorial/hero-campaign.jpg');

$announcements = $settings['announcements'] ?? [];
if (!is_array($announcements) || count($announcements) === 0) {
    $announcements = ['WELCOME TO SAZ BEAUTY BANEX — AUTHENTIC SKINCARE, BODY CARE, COSMETICS & FRAGRANCES'];
}

$primaryNavSlugs = ['skincare', 'body-care', 'hair-care', 'fragrances-personal-care', 'makeup'];
$catMap = [];
foreach ($categoriesTree as $c) {
    $catMap[$c['slug']] = $c;
}

$whatsappShortcut = wa_url(
    $settings['whatsapp_number'] ?? SAZ_DEFAULT_WHATSAPP,
    'Hello Saz Beauty Banex, I would like to enquire about your skincare, cosmetics and beauty products.'
);
$waDigits = wa_normalize($settings['whatsapp_number'] ?? SAZ_DEFAULT_WHATSAPP);
$waDisplay = wa_format_display($settings['whatsapp_number'] ?? SAZ_DEFAULT_WHATSAPP);
$csrf = csrf_token();
?>
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title><?= e($pageTitle) ?></title>
  <meta name="description" content="<?= e($pageDescription) ?>" />
  <link rel="canonical" href="<?= e($canonicalUrl) ?>" />
  <meta property="og:type" content="<?= e($ogType ?? 'website') ?>" />
  <meta property="og:site_name" content="<?= e($settings['business_name'] ?? 'SAZ BEAUTY BANEX') ?>" />
  <meta property="og:title" content="<?= e($pageTitle) ?>" />
  <meta property="og:description" content="<?= e($pageDescription) ?>" />
  <meta property="og:url" content="<?= e($canonicalUrl) ?>" />
  <meta property="og:image" content="<?= e($ogImageUrl) ?>" />
  <meta name="twitter:card" content="summary_large_image" />
  <meta name="twitter:title" content="<?= e($pageTitle) ?>" />
  <meta name="twitter:description" content="<?= e($pageDescription) ?>" />
  <meta name="twitter:image" content="<?= e($ogImageUrl) ?>" />
  <meta name="theme-color" content="#FAF8F5" />
  <link rel="icon" type="image/svg+xml" href="/assets/logo.svg" />
  <link rel="preconnect" href="https://fonts.googleapis.com" />
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
  <link href="https://fonts.googleapis.com/css2?family=Cormorant+Garamond:ital,wght@0,400;0,500;0,600;0,700;1,400&family=Plus+Jakarta+Sans:wght@400;500;600;700&display=swap" rel="stylesheet" />
  <link rel="stylesheet" href="/css/style.css?v=20261207b" />
<?php if (!empty($jsonLdList) && is_array($jsonLdList)): ?>
  <?php foreach ($jsonLdList as $schema): ?>
  <script type="application/ld+json"><?= json_encode($schema, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES) ?></script>
  <?php endforeach; ?>
<?php endif; ?>
  <script>
    window.SAZ_CONFIG = <?= json_encode([
        'whatsappDigits' => $waDigits,
        'whatsappDisplay' => $waDisplay,
        'businessName' => $settings['business_name'] ?? 'SAZ BEAUTY BANEX',
        'siteUrl' => base_url(),
        'csrfToken' => $csrf,
    ], JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES) ?>;
  </script>
</head>
<body>
  <div class="announcement-bar" role="region" aria-label="Store announcements">
    <div class="announcement-track">
      <?php foreach (array_merge($announcements, $announcements) as $msg): ?>
        <span><?= e((string)$msg) ?><span class="announcement-dot" aria-hidden="true"></span></span>
      <?php endforeach; ?>
    </div>
  </div>

  <header class="site-header">
    <div class="container header-inner">
      <button type="button" class="icon-pill-btn mobile-only" style="padding: 0 11px;" aria-label="Open navigation menu" data-open-mobile-menu>
        <?= svg_icon('menu', 19) ?>
      </button>

      <a href="/" aria-label="SAZ BEAUTY BANEX Home">
        <?= render_brand_logo() ?>
      </a>

      <nav class="desktop-nav" aria-label="Primary Navigation">
        <div class="nav-item">
          <a href="/" class="nav-link <?= $currentPath === '/' ? 'active' : '' ?>">Home</a>
        </div>
        <div class="nav-item">
          <a href="/shop" class="nav-link <?= $currentPath === '/shop' ? 'active' : '' ?>">Shop All</a>
        </div>

        <?php foreach ($primaryNavSlugs as $slug):
          if (!isset($catMap[$slug])) continue;
          $cat = $catMap[$slug];
          $shortLabel = $cat['slug'] === 'fragrances-personal-care' ? 'Fragrances' : $cat['name'];
          $subs = $cat['subcategories'] ?? [];
          $isActive = ($currentPath === '/category/' . $cat['slug']);
        ?>
        <div class="nav-item">
          <a href="/category/<?= e($cat['slug']) ?>" class="nav-link <?= $isActive ? 'active' : '' ?>">
            <?= e($shortLabel) ?>
            <?php if (!empty($subs)): ?>
              <?= svg_icon('chevron-down', 13) ?>
            <?php endif; ?>
          </a>
          <?php if (!empty($subs)): ?>
          <div class="nav-dropdown" role="menu">
            <a href="/category/<?= e($cat['slug']) ?>" class="nav-dropdown-link" style="font-weight: 600;">
              <span>All <?= e($cat['name']) ?></span>
              <span class="nav-dropdown-count"><?= (int)$cat['product_count'] ?></span>
            </a>
            <?php foreach (array_slice($subs, 0, 12) as $sub): ?>
            <a href="/category/<?= e($sub['slug']) ?>" class="nav-dropdown-link">
              <span><?= e($sub['name']) ?></span>
              <span class="nav-dropdown-count"><?= (int)$sub['product_count'] ?></span>
            </a>
            <?php endforeach; ?>
          </div>
          <?php endif; ?>
        </div>
        <?php endforeach; ?>

        <div class="nav-item">
          <a href="/brands" class="nav-link <?= str_starts_with($currentPath, '/brand') ? 'active' : '' ?>">Brands</a>
        </div>
        <div class="nav-item">
          <a href="/consultation" class="nav-link <?= $currentPath === '/consultation' ? 'active' : '' ?>">Consultation</a>
        </div>
      </nav>

      <div class="header-actions">
        <div class="header-search" id="desktop-search-wrap">
          <form action="/shop" method="get" class="search-input-wrap" role="search">
            <?= svg_icon('search', 15, '#7A6E70') ?>
            <input
              type="search"
              name="q"
              id="desktop-search-input"
              class="search-input"
              placeholder="Search beauty..."
              autocomplete="off"
              aria-label="Search beauty catalogue"
            />
            <button type="button" class="search-clear-btn is-hidden" id="desktop-search-clear" aria-label="Clear search">
              <?= svg_icon('x', 13) ?>
            </button>
          </form>
          <div class="search-suggestions is-hidden" id="desktop-search-suggestions" role="listbox" aria-label="Live search suggestions"></div>
        </div>

        <button type="button" class="icon-pill-btn mobile-only" style="padding: 0 11px;" aria-label="Search products" data-toggle-mobile-search>
          <?= svg_icon('search', 18) ?>
        </button>

        <button type="button" class="icon-pill-btn" id="header-enquiry-btn" aria-label="Open Enquiry List" data-open-enquiry-drawer>
          <?= svg_icon('shopping-bag', 17) ?>
          <span class="desktop-only" style="font-size: 12.5px; font-weight: 500;">List</span>
          <span class="pill-count is-hidden" id="header-enquiry-count">0</span>
        </button>

        <a
          href="<?= e($whatsappShortcut) ?>"
          target="_blank"
          rel="noopener noreferrer"
          class="btn btn-whatsapp btn-sm whatsapp-header-btn desktop-only"
          style="padding: 9px 13px;"
          aria-label="Enquire on WhatsApp"
        >
          <?= svg_icon('message-circle', 14) ?>
          <span>WhatsApp</span>
        </a>
      </div>
    </div>

    <div class="mobile-search-bar is-hidden" id="mobile-search-bar">
      <form action="/shop" method="get" class="search-input-wrap" role="search">
        <?= svg_icon('search', 16, '#7A6E70') ?>
        <input
          type="search"
          name="q"
          id="mobile-search-input"
          class="search-input"
          placeholder="Search skincare, body care, brands..."
          autocomplete="off"
        />
        <button type="submit" class="btn btn-primary btn-sm" style="padding: 7px 14px;">Go</button>
      </form>
      <div class="search-suggestions is-hidden" id="mobile-search-suggestions" style="position: static; margin-top: 8px; box-shadow: none;"></div>
    </div>
  </header>

  <div class="drawer-backdrop is-hidden" id="mobile-nav-backdrop" data-close-mobile-menu></div>
  <aside class="mobile-drawer is-hidden" id="mobile-nav-drawer" aria-label="Mobile Navigation">
    <div style="display:flex; align-items:center; justify-content:space-between; padding:18px 20px; border-bottom:1px solid var(--border-subtle);">
      <?= render_brand_logo() ?>
      <button type="button" class="icon-pill-btn" style="padding:0 10px;" aria-label="Close navigation menu" data-close-mobile-menu>
        <?= svg_icon('x', 18) ?>
      </button>
    </div>
    <div style="padding:18px 20px; overflow-y:auto; flex:1; display:flex; flex-direction:column; gap:18px;">
      <div style="display:flex; flex-direction:column; gap:6px;">
        <a href="/" class="nav-dropdown-link" style="font-weight:600;">Home</a>
        <a href="/shop" class="nav-dropdown-link" style="font-weight:600;">Shop All Products</a>
        <a href="/brands" class="nav-dropdown-link" style="font-weight:600;">Brands Directory</a>
        <a href="/bundles" class="nav-dropdown-link" style="font-weight:600;">Combinations &amp; Bundles</a>
        <a href="/consultation" class="nav-dropdown-link" style="font-weight:600;">Free Skincare Consultation</a>
        <a href="/enquiry-list" class="nav-dropdown-link" style="font-weight:600;">My Enquiry List</a>
      </div>

      <div>
        <div class="eyebrow" style="margin-bottom:8px;">Departments (Cosmetics First)</div>
        <div style="display:flex; flex-direction:column; gap:4px;">
          <?php foreach ($categoriesTree as $cat): ?>
          <a href="/category/<?= e($cat['slug']) ?>" class="nav-dropdown-link">
            <span><?= e($cat['name']) ?></span>
            <span class="nav-dropdown-count"><?= (int)$cat['product_count'] ?></span>
          </a>
          <?php endforeach; ?>
        </div>
      </div>

      <div style="display:flex; flex-direction:column; gap:6px; border-top:1px solid var(--border-subtle); padding-top:14px;">
        <a href="/about" class="nav-dropdown-link">About Saz Beauty Banex</a>
        <a href="/faq" class="nav-dropdown-link">FAQ</a>
        <a href="/contact" class="nav-dropdown-link">Contact Us</a>
      </div>

      <a href="<?= e($whatsappShortcut) ?>" target="_blank" rel="noopener noreferrer" class="btn btn-whatsapp" style="width:100%;">
        <?= svg_icon('message-circle', 16) ?>
        Chat on WhatsApp (<?= e($waDisplay) ?>)
      </a>
    </div>
  </aside>

  <main id="main-content">
