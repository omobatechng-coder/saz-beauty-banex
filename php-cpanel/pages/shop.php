<?php
declare(strict_types=1);

require_once SAZ_ROOT . '/includes/catalogue_browser.php';

$q = trim((string)($_GET['q'] ?? ''));
$category = trim((string)($_GET['category'] ?? ''));
$brand = trim((string)($_GET['brand'] ?? ''));
$productType = trim((string)($_GET['productType'] ?? ''));
$skinType = trim((string)($_GET['skinType'] ?? ''));
$stockStatus = trim((string)($_GET['stockStatus'] ?? ''));
$sort = trim((string)($_GET['sort'] ?? 'featured'));
$page = max(1, (int)($_GET['page'] ?? 1));

$result = query_products([
    'q' => $q,
    'category' => $category,
    'brand' => $brand,
    'productType' => $productType,
    'skinType' => $skinType,
    'stockStatus' => $stockStatus,
    'sort' => $sort,
    'page' => $page,
    'pageSize' => 24,
]);

if (mb_strlen($q) >= 2 && $page === 1) {
    record_search_event($q, (int)$result['total'], $category, $brand);
}

$pageTitle = $q !== ''
    ? 'Search: ' . $q . ' | SAZ BEAUTY BANEX'
    : 'Shop All Skincare, Cosmetics & Beauty Products | SAZ BEAUTY BANEX';
$pageDescription = 'Browse and filter ' . number_format((int)$result['total']) . ' verified skincare, body care, hair care, fragrance and makeup products at Saz Beauty Banex, Abuja.';
$canonicalPath = '/shop';

require SAZ_ROOT . '/includes/layout_header.php';
?>

<section class="page-banner">
  <div class="container">
    <nav class="breadcrumbs" aria-label="Breadcrumb">
      <a href="/">Home</a>
      <span>/</span>
      <span>Shop All</span>
    </nav>
    <span class="eyebrow">Verified Nigerian Beauty Catalogue</span>
    <h1 class="section-title" style="margin-top:6px;">
      <?= $q !== '' ? 'Search Results for "' . e($q) . '"' : 'Explore All Beauty & Cosmetics' ?>
    </h1>
    <p class="section-subtitle">
      Filter by department, brand, product type, skin suitability or confirmed stock status — then confirm live availability on WhatsApp.
    </p>
  </div>
</section>

<section class="section-tight">
  <div class="container">
    <?php render_catalogue_browser([
        'baseAction' => '/shop',
        'result' => $result,
        'categoriesTree' => $categoriesTree,
        'settings' => $settings,
    ]); ?>
  </div>
</section>

<?php require SAZ_ROOT . '/includes/layout_footer.php';
