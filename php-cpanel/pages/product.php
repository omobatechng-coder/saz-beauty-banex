<?php
declare(strict_types=1);

$product = get_product_by_slug($routeSlug ?? '');
if (!$product) {
    http_response_code(404);
    require SAZ_ROOT . '/pages/404.php';
    exit;
}

$relatedProducts = get_related_products($product, 4);
$moreFromBrand = get_more_from_brand($product, 4);

$gallery = [];
if (!empty($product['main_image'])) {
    $gallery[] = (string)$product['main_image'];
}
foreach (($product['gallery_images'] ?? []) as $img) {
    $img = trim((string)$img);
    if ($img !== '' && !in_array($img, $gallery, true)) {
        $gallery[] = $img;
    }
}
if (empty($gallery)) {
    $gallery[] = '/assets/placeholder-product.svg';
}

$shades = is_array($product['shades'] ?? null) ? $product['shades'] : [];
$defaultShade = !empty($shades[0]['name']) ? (string)$shades[0]['name'] : '';
$productUrl = base_url('/product/' . $product['slug']);
$waProductLink = wa_product_url($settings['whatsapp_number'] ?? SAZ_DEFAULT_WHATSAPP, $product, $productUrl, $defaultShade);

$addPayload = htmlspecialchars(json_encode([
    'productId' => (int)$product['id'],
    'slug' => (string)$product['slug'],
    'name' => (string)$product['name'],
    'brandName' => (string)$product['brand_name'],
    'image' => $gallery[0],
    'shade' => $defaultShade,
    'sizeVolume' => (string)($product['size_volume'] ?? ''),
    'categorySlug' => (string)($product['category_slug'] ?? ''),
    'brandSlug' => (string)($product['brand_slug'] ?? ''),
], JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES), ENT_QUOTES, 'UTF-8');

$stockStatus = (string)($product['stock_status'] ?? 'confirmation_required');
$stockBadgeClass = match ($stockStatus) {
    'confirmed_available' => 'badge-confirmed',
    'restocking_needed' => 'badge-champagne',
    'discontinued' => 'badge-neutral',
    default => 'badge-rose',
};
$stockGuidance = match ($stockStatus) {
    'confirmed_available' => 'Verified in stock by Saz Beauty Banex inventory team. Message us on WhatsApp to reserve or arrange pickup/delivery.',
    'restocking_needed' => 'Currently scheduled for restock. Message us on WhatsApp to be notified upon arrival or request an authentic alternative.',
    'discontinued' => 'This product is marked discontinued. Ask our advisors on WhatsApp for closely matched current alternatives.',
    default => 'Listed in our verified Nigerian beauty catalogue. Confirm current Banex Plaza stock availability directly on WhatsApp.',
};

$pageTitle = $product['brand_name'] . ' ' . $product['name'] . ' | SAZ BEAUTY BANEX';
$pageDescription = mb_substr(trim((string)($product['short_description'] ?: $product['description'] ?: ($product['brand_name'] . ' ' . $product['name']))), 0, 158);
$canonicalPath = '/product/' . $product['slug'];
$ogImage = $gallery[0];
$ogType = 'product';

// Strictly price-free Product JSON-LD (zero offers/price)
$jsonLdList = [
    [
        '@context' => 'https://schema.org',
        '@type' => 'Product',
        'name' => $product['name'],
        'brand' => ['@type' => 'Brand', 'name' => $product['brand_name']],
        'category' => $product['category_name'],
        'description' => $pageDescription,
        'image' => $gallery[0],
        'url' => $productUrl,
    ],
    [
        '@context' => 'https://schema.org',
        '@type' => 'BreadcrumbList',
        'itemListElement' => [
            ['@type' => 'ListItem', 'position' => 1, 'name' => 'Home', 'item' => base_url('/')],
            ['@type' => 'ListItem', 'position' => 2, 'name' => $product['category_name'], 'item' => base_url('/category/' . $product['category_slug'])],
            ['@type' => 'ListItem', 'position' => 3, 'name' => $product['name'], 'item' => $productUrl],
        ],
    ],
];

require SAZ_ROOT . '/includes/layout_header.php';
?>

<section class="section-tight">
  <div
    class="container"
    id="pdp-root"
    data-product-id="<?= (int)$product['id'] ?>"
    data-product-name="<?= e($product['name']) ?>"
    data-brand-name="<?= e($product['brand_name']) ?>"
    data-size-volume="<?= e((string)($product['size_volume'] ?? '')) ?>"
    data-category-slug="<?= e($product['category_slug']) ?>"
    data-brand-slug="<?= e($product['brand_slug']) ?>"
  >
    <nav class="breadcrumbs" aria-label="Breadcrumb">
      <a href="/">Home</a>
      <span>/</span>
      <a href="/category/<?= e($product['category_slug']) ?>"><?= e($product['category_name']) ?></a>
      <?php if (!empty($product['subcategory_slug']) && !empty($product['subcategory_name'])): ?>
        <span>/</span>
        <a href="/category/<?= e($product['subcategory_slug']) ?>"><?= e($product['subcategory_name']) ?></a>
      <?php endif; ?>
      <span>/</span>
      <span><?= e($product['name']) ?></span>
    </nav>

    <div class="pdp-grid">
      <!-- Left: Product Gallery with Zoom -->
      <div class="pdp-gallery">
        <div class="pdp-main-image" id="pdp-zoom-trigger" title="Click to zoom product photograph">
          <img
            id="pdp-main-img"
            src="<?= e($gallery[0]) ?>"
            alt="<?= e($product['brand_name'] . ' ' . $product['name']) ?>"
            onerror="this.onerror=null;this.src='/assets/placeholder-product.svg';"
          />
          <span class="badge badge-neutral" style="position:absolute; bottom:14px; right:14px; display:inline-flex; align-items:center; gap:5px;">
            <?= svg_icon('zoom-in', 13) ?>
            Click to Zoom
          </span>
        </div>

        <?php if (count($gallery) > 1): ?>
        <div class="pdp-thumbs">
          <?php foreach ($gallery as $idx => $img): ?>
          <button
            type="button"
            class="pdp-thumb <?= $idx === 0 ? 'active' : '' ?>"
            data-pdp-thumb="<?= e($img) ?>"
            aria-label="View image <?= $idx + 1 ?>"
          >
            <img src="<?= e($img) ?>" alt="" onerror="this.onerror=null;this.src='/assets/placeholder-product.svg';" />
          </button>
          <?php endforeach; ?>
        </div>
        <?php endif; ?>
      </div>

      <!-- Right: Product Details & WhatsApp Enquiry -->
      <div class="pdp-info">
        <div style="display:flex; align-items:center; gap:10px; flex-wrap:wrap; margin-bottom:10px;">
          <a href="/brand/<?= e($product['brand_slug']) ?>" class="eyebrow" style="text-decoration:none;">
            <?= e($product['brand_name']) ?>
          </a>
          <span class="badge <?= e($stockBadgeClass) ?>"><?= e(format_stock_label($stockStatus)) ?></span>
          <?php if (!empty($product['is_new_arrival'])): ?>
            <span class="badge badge-rose">New Arrival</span>
          <?php endif; ?>
        </div>

        <h1><?= e($product['name']) ?></h1>

        <p style="font-size:15px; color:var(--text-secondary); line-height:1.75; margin:0 0 20px;">
          <?= nl2br(e((string)($product['description'] ?: $product['short_description']))) ?>
        </p>

        <!-- Transparent Stock Verification Box -->
        <div class="glass-panel" style="padding:14px 18px; margin-bottom:20px; border-color:var(--border-rose);">
          <div style="display:flex; align-items:flex-start; gap:10px;">
            <span style="margin-top:2px; flex-shrink:0;"><?= svg_icon('shield-check', 17, '#9C5F6A') ?></span>
            <div style="font-size:13px; color:var(--text-secondary); line-height:1.55;">
              <strong style="color:var(--text-charcoal); display:block; margin-bottom:2px;">
                Stock Status: <?= e(format_stock_label($stockStatus)) ?>
              </strong>
              <?= e($stockGuidance) ?>
              <?php if (!empty($product['last_stock_verified_at'])): ?>
                <div style="font-size:11.5px; color:var(--text-muted); margin-top:4px;">
                  Last stock check: <?= e((string)$product['last_stock_verified_at']) ?>
                </div>
              <?php endif; ?>
            </div>
          </div>
        </div>

        <?php if (!empty($shades)): ?>
        <div style="margin-bottom:22px;">
          <div style="font-size:12.5px; font-weight:600; margin-bottom:8px;">
            Available Shades / Variations: <span id="pdp-selected-shade" style="color:var(--rose-deep);"><?= e($defaultShade) ?></span>
          </div>
          <div style="display:flex; flex-wrap:wrap; gap:8px;">
            <?php foreach ($shades as $idx => $s):
              $sName = (string)($s['name'] ?? ('Shade ' . ($idx + 1)));
              $sHex = (string)($s['hex'] ?? '#C78F99');
            ?>
            <button
              type="button"
              class="shade-pill <?= $idx === 0 ? 'active' : '' ?>"
              data-shade-name="<?= e($sName) ?>"
              style="display:inline-flex; align-items:center; gap:7px; padding:6px 12px; border-radius:999px; border:1px solid var(--border-rose); background:#fff; cursor:pointer; font-size:12px;"
            >
              <span class="shade-dot" style="background:<?= e($sHex) ?>;"></span>
              <span><?= e($sName) ?></span>
            </button>
            <?php endforeach; ?>
          </div>
        </div>
        <?php endif; ?>

        <!-- Primary Action Buttons (Zero Prices, Zero Cart) -->
        <div style="display:flex; gap:12px; flex-wrap:wrap; margin-bottom:26px;">
          <a
            id="pdp-wa-btn"
            href="<?= e($waProductLink) ?>"
            target="_blank"
            rel="noopener noreferrer"
            class="btn btn-whatsapp btn-lg"
            style="flex:1; min-width:220px;"
            data-track-wa="<?= (int)$product['id'] ?>"
            data-cat-slug="<?= e($product['category_slug']) ?>"
            data-brand-slug="<?= e($product['brand_slug']) ?>"
          >
            <?= svg_icon('message-circle', 17) ?>
            Enquire on WhatsApp
          </a>
          <button
            id="pdp-add-btn"
            type="button"
            class="btn btn-outline btn-lg"
            style="flex:1; min-width:200px;"
            data-add-enquiry="<?= $addPayload ?>"
          >
            <?= svg_icon('plus', 16) ?>
            Add to Enquiry List
          </button>
        </div>

        <!-- Product Attributes Table -->
        <div class="pdp-meta-list">
          <div class="pdp-meta-row">
            <span class="pdp-meta-label">Brand</span>
            <span class="pdp-meta-val"><a href="/brand/<?= e($product['brand_slug']) ?>" style="color:var(--rose-deep); font-weight:600;"><?= e($product['brand_name']) ?></a></span>
          </div>
          <div class="pdp-meta-row">
            <span class="pdp-meta-label">Department</span>
            <span class="pdp-meta-val">
              <a href="/category/<?= e($product['category_slug']) ?>"><?= e($product['category_name']) ?></a>
              <?php if (!empty($product['subcategory_name'])): ?>
                &rsaquo; <a href="/category/<?= e($product['subcategory_slug']) ?>"><?= e($product['subcategory_name']) ?></a>
              <?php endif; ?>
            </span>
          </div>
          <?php if (!empty($product['product_type'])): ?>
          <div class="pdp-meta-row">
            <span class="pdp-meta-label">Product Type</span>
            <span class="pdp-meta-val"><?= e($product['product_type']) ?></span>
          </div>
          <?php endif; ?>
          <?php if (!empty($product['skin_type'])): ?>
          <div class="pdp-meta-row">
            <span class="pdp-meta-label">Skin / Hair Suitability</span>
            <span class="pdp-meta-val"><?= e($product['skin_type']) ?></span>
          </div>
          <?php endif; ?>
          <?php if (!empty($product['skin_concern'])): ?>
          <div class="pdp-meta-row">
            <span class="pdp-meta-label">Targeted Concerns</span>
            <span class="pdp-meta-val"><?= e($product['skin_concern']) ?></span>
          </div>
          <?php endif; ?>
          <?php if (!empty($product['size_volume'])): ?>
          <div class="pdp-meta-row">
            <span class="pdp-meta-label">Size / Volume</span>
            <span class="pdp-meta-val"><?= e($product['size_volume']) ?></span>
          </div>
          <?php endif; ?>
          <?php if (!empty($product['sku'])): ?>
          <div class="pdp-meta-row">
            <span class="pdp-meta-label">Catalogue Reference</span>
            <span class="pdp-meta-val"><?= e($product['sku']) ?></span>
          </div>
          <?php endif; ?>
        </div>

        <?php if (!empty($product['ingredients'])): ?>
        <div style="margin-top:22px;">
          <h2 style="font-family:var(--font-serif); font-size:1.35rem; font-weight:500; margin:0 0 8px;">Key Ingredients &amp; Formulation</h2>
          <p style="font-size:13.5px; color:var(--text-secondary); line-height:1.7; margin:0;"><?= e($product['ingredients']) ?></p>
        </div>
        <?php endif; ?>

        <?php if (!empty($product['usage_instructions'])): ?>
        <div style="margin-top:20px;">
          <h2 style="font-family:var(--font-serif); font-size:1.35rem; font-weight:500; margin:0 0 8px;">How to Use</h2>
          <p style="font-size:13.5px; color:var(--text-secondary); line-height:1.7; margin:0;"><?= e($product['usage_instructions']) ?></p>
        </div>
        <?php endif; ?>
      </div>
    </div>
  </div>
</section>

<!-- Image Zoom Modal -->
<div id="pdp-zoom-modal" class="is-hidden" style="position:fixed; inset:0; background:rgba(250,248,245,0.95); backdrop-filter:blur(10px); z-index:999; display:flex; align-items:center; justify-content:center; padding:24px; cursor:zoom-out;">
  <img id="pdp-zoom-img" src="" alt="Zoomed product photograph" style="max-width:92vw; max-height:88vh; object-fit:contain; border-radius:16px; box-shadow:0 24px 64px rgba(41,37,38,0.16); background:#fff; padding:20px;" />
</div>

<?php if (!empty($moreFromBrand)): ?>
<section class="section section-blush">
  <div class="container">
    <div class="section-header">
      <div>
        <span class="eyebrow">Same Brand House</span>
        <h2 class="section-title">More from <?= e($product['brand_name']) ?></h2>
      </div>
      <a href="/brand/<?= e($product['brand_slug']) ?>" class="btn btn-outline btn-sm">
        View All <?= e($product['brand_name']) ?>
        <?= svg_icon('arrow-right', 14) ?>
      </a>
    </div>
    <div class="products-grid">
      <?php foreach ($moreFromBrand as $p): ?>
        <?= render_product_card($p, $settings) ?>
      <?php endforeach; ?>
    </div>
  </div>
</section>
<?php endif; ?>

<?php if (!empty($relatedProducts)): ?>
<section class="section">
  <div class="container">
    <div class="section-header">
      <div>
        <span class="eyebrow">You May Also Explore</span>
        <h2 class="section-title">Related <?= e($product['category_name']) ?></h2>
      </div>
      <a href="/category/<?= e($product['category_slug']) ?>" class="btn btn-outline btn-sm">
        Explore <?= e($product['category_name']) ?>
        <?= svg_icon('arrow-right', 14) ?>
      </a>
    </div>
    <div class="products-grid">
      <?php foreach ($relatedProducts as $p): ?>
        <?= render_product_card($p, $settings) ?>
      <?php endforeach; ?>
    </div>
  </div>
</section>
<?php endif; ?>

<?php require SAZ_ROOT . '/includes/layout_footer.php';
