<?php
declare(strict_types=1);

require_once SAZ_ROOT . '/includes/catalogue_browser.php';

$brand = get_brand_by_slug($routeSlug ?? '');
if (!$brand) {
    http_response_code(404);
    require SAZ_ROOT . '/pages/404.php';
    exit;
}

$q = trim((string)($_GET['q'] ?? ''));
$category = trim((string)($_GET['category'] ?? ''));
$productType = trim((string)($_GET['productType'] ?? ''));
$skinType = trim((string)($_GET['skinType'] ?? ''));
$stockStatus = trim((string)($_GET['stockStatus'] ?? ''));
$sort = trim((string)($_GET['sort'] ?? 'featured'));
$page = max(1, (int)($_GET['page'] ?? 1));

$result = query_products([
    'q' => $q,
    'category' => $category,
    'brand' => $brand['slug'],
    'productType' => $productType,
    'skinType' => $skinType,
    'stockStatus' => $stockStatus,
    'sort' => $sort,
    'page' => $page,
    'pageSize' => 24,
]);

if (mb_strlen($q) >= 2 && $page === 1) {
    record_search_event($q, (int)$result['total'], $category, $brand['slug']);
}
record_product_event('brand_view', null, '', $brand['slug']);

$pageTitle = $brand['name'] . ' Products in Nigeria | SAZ BEAUTY BANEX';
$pageDescription = 'Browse ' . number_format((int)$brand['product_count']) . ' authentic ' . $brand['name'] . ' products at Saz Beauty Banex, Abuja. Confirm stock directly on WhatsApp.';
$canonicalPath = '/brand/' . $brand['slug'];

require SAZ_ROOT . '/includes/layout_header.php';
?>

<section class="page-banner">
  <div class="container">
    <nav class="breadcrumbs" aria-label="Breadcrumb">
      <a href="/">Home</a>
      <span>/</span>
      <a href="/brands">Brands</a>
      <span>/</span>
      <span><?= e($brand['name']) ?></span>
    </nav>
    <span class="eyebrow">Verified Beauty House</span>
    <h1 class="section-title" style="margin-top:6px;"><?= e($brand['name']) ?></h1>
    <p class="section-subtitle">
      <?= e($brand['description'] ?: ('Explore ' . number_format((int)$brand['product_count']) . ' verified ' . $brand['name'] . ' products. Confirm real-time Banex Plaza stock on WhatsApp.')) ?>
    </p>
  </div>
</section>

<section class="section-tight">
  <div class="container">
    <?php render_catalogue_browser([
        'baseAction' => '/brand/' . $brand['slug'],
        'lockedBrand' => $brand['slug'],
        'result' => $result,
        'categoriesTree' => $categoriesTree,
        'settings' => $settings,
    ]); ?>
  </div>
</section>

<?php require SAZ_ROOT . '/includes/layout_footer.php';
