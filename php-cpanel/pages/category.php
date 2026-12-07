<?php
declare(strict_types=1);

require_once SAZ_ROOT . '/includes/catalogue_browser.php';

$cat = get_category_by_slug($routeSlug ?? '');
if (!$cat) {
    http_response_code(404);
    require SAZ_ROOT . '/pages/404.php';
    exit;
}

$q = trim((string)($_GET['q'] ?? ''));
$brand = trim((string)($_GET['brand'] ?? ''));
$productType = trim((string)($_GET['productType'] ?? ''));
$skinType = trim((string)($_GET['skinType'] ?? ''));
$stockStatus = trim((string)($_GET['stockStatus'] ?? ''));
$sort = trim((string)($_GET['sort'] ?? 'featured'));
$page = max(1, (int)($_GET['page'] ?? 1));

$result = query_products([
    'q' => $q,
    'category' => $cat['slug'],
    'brand' => $brand,
    'productType' => $productType,
    'skinType' => $skinType,
    'stockStatus' => $stockStatus,
    'sort' => $sort,
    'page' => $page,
    'pageSize' => 24,
]);

if (mb_strlen($q) >= 2 && $page === 1) {
    record_search_event($q, (int)$result['total'], $cat['slug'], $brand);
}
record_product_event('category_view', null, $cat['slug'], '');

$pageTitle = $cat['name'] . ' | SAZ BEAUTY BANEX';
$pageDescription = !empty($cat['description'])
    ? (string)$cat['description']
    : 'Explore ' . number_format((int)$result['total']) . ' authentic ' . $cat['name'] . ' products at Saz Beauty Banex, Abuja. Enquire on WhatsApp for stock confirmation.';
$canonicalPath = '/category/' . $cat['slug'];
$ogImage = $cat['image_url'] ?: '/images/editorial/cat-skincare.jpg';

$crumbs = [
    ['@type' => 'ListItem', 'position' => 1, 'name' => 'Home', 'item' => base_url('/')],
    ['@type' => 'ListItem', 'position' => 2, 'name' => 'Shop', 'item' => base_url('/shop')],
];
if (!empty($cat['parent_slug']) && !empty($cat['parent_name'])) {
    $crumbs[] = ['@type' => 'ListItem', 'position' => 3, 'name' => $cat['parent_name'], 'item' => base_url('/category/' . $cat['parent_slug'])];
    $crumbs[] = ['@type' => 'ListItem', 'position' => 4, 'name' => $cat['name'], 'item' => base_url('/category/' . $cat['slug'])];
} else {
    $crumbs[] = ['@type' => 'ListItem', 'position' => 3, 'name' => $cat['name'], 'item' => base_url('/category/' . $cat['slug'])];
}
$jsonLdList = [
    [
        '@context' => 'https://schema.org',
        '@type' => 'BreadcrumbList',
        'itemListElement' => $crumbs,
    ],
];

require SAZ_ROOT . '/includes/layout_header.php';
?>

<section class="page-banner">
  <div class="container">
    <nav class="breadcrumbs" aria-label="Breadcrumb">
      <a href="/">Home</a>
      <span>/</span>
      <a href="/shop">Shop</a>
      <?php if (!empty($cat['parent_slug']) && !empty($cat['parent_name'])): ?>
        <span>/</span>
        <a href="/category/<?= e($cat['parent_slug']) ?>"><?= e($cat['parent_name']) ?></a>
      <?php endif; ?>
      <span>/</span>
      <span><?= e($cat['name']) ?></span>
    </nav>
    <span class="eyebrow"><?= !empty($cat['parent_name']) ? e($cat['parent_name']) : 'Department' ?></span>
    <h1 class="section-title" style="margin-top:6px;"><?= e($cat['name']) ?></h1>
    <p class="section-subtitle">
      <?= e($cat['description'] ?: ('Explore ' . number_format((int)$cat['product_count']) . ' authentic ' . $cat['name'] . ' products verified for our Nigerian beauty catalogue.')) ?>
    </p>

    <?php if (!empty($cat['subcategories'])): ?>
    <div class="subcat-pills" style="margin-top:18px;">
      <?php foreach ($cat['subcategories'] as $sub): ?>
      <a href="/category/<?= e($sub['slug']) ?>" class="subcat-pill">
        <span><?= e($sub['name']) ?></span>
        <span style="font-size:11px; color:var(--text-muted);">(<?= (int)$sub['product_count'] ?>)</span>
      </a>
      <?php endforeach; ?>
    </div>
    <?php endif; ?>
  </div>
</section>

<section class="section-tight">
  <div class="container">
    <?php render_catalogue_browser([
        'baseAction' => '/category/' . $cat['slug'],
        'lockedCategory' => $cat['slug'],
        'result' => $result,
        'categoriesTree' => $categoriesTree,
        'settings' => $settings,
    ]); ?>
  </div>
</section>

<?php require SAZ_ROOT . '/includes/layout_footer.php';
