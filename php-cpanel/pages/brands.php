<?php
declare(strict_types=1);

$brands = get_brands_with_counts(true);
$letters = [];
foreach ($brands as $b) {
    $ch = strtoupper(substr(trim((string)$b['name']), 0, 1));
    $letters[ctype_alpha($ch) ? $ch : '#'] = true;
}
ksort($letters);

$pageTitle = 'Beauty Brands Directory (' . count($brands) . ' Verified Brands) | SAZ BEAUTY BANEX';
$pageDescription = 'Browse ' . count($brands) . ' authentic global and Nigerian-market skincare, body care, hair care, fragrance and makeup brands at Saz Beauty Banex, Abuja.';
$canonicalPath = '/brands';

require SAZ_ROOT . '/includes/layout_header.php';
?>

<section class="page-banner">
  <div class="container">
    <nav class="breadcrumbs" aria-label="Breadcrumb">
      <a href="/">Home</a>
      <span>/</span>
      <span>Brands</span>
    </nav>
    <span class="eyebrow">Authentic Brand Houses</span>
    <h1 class="section-title" style="margin-top:6px;">Beauty Brands Directory</h1>
    <p class="section-subtitle">
      Discover <?= number_format(count($brands)) ?> verified skincare, body care, hair care, fragrance and cosmetics houses available for stock enquiry.
    </p>
  </div>
</section>

<section class="section-tight">
  <div class="container">
    <div class="glass-panel" style="padding:20px 24px; margin-bottom:24px;">
      <div style="display:flex; gap:14px; flex-wrap:wrap; align-items:center; justify-content:space-between; margin-bottom:14px;">
        <input
          type="search"
          id="brands-filter-input"
          class="form-input"
          style="max-width:380px;"
          placeholder="Filter brands by name (e.g. CeraVe, Nivea, Vaseline, Lattafa)..."
          aria-label="Filter brands by name"
        />
        <span style="font-size:13px; color:var(--text-secondary);">
          Showing <strong><?= count($brands) ?></strong> active brands
        </span>
      </div>

      <div style="display:flex; flex-wrap:wrap; gap:6px;">
        <button type="button" class="subcat-pill active" data-brand-letter="ALL" style="cursor:pointer;">All</button>
        <?php foreach (array_keys($letters) as $ltr): ?>
          <button type="button" class="subcat-pill" data-brand-letter="<?= e($ltr) ?>" style="cursor:pointer;"><?= e($ltr) ?></button>
        <?php endforeach; ?>
      </div>
    </div>

    <div class="brands-grid" style="grid-template-columns: repeat(auto-fill, minmax(210px, 1fr));">
      <?php foreach ($brands as $b):
        $first = strtoupper(substr(trim((string)$b['name']), 0, 1));
        $firstKey = ctype_alpha($first) ? $first : '#';
      ?>
      <a
        href="/brand/<?= e($b['slug']) ?>"
        class="brand-card"
        data-brand-card
        data-brand-name="<?= e($b['name']) ?>"
        data-brand-letter-val="<?= e($firstKey) ?>"
      >
        <span class="brand-card-name"><?= e($b['name']) ?></span>
        <span class="brand-card-meta">
          <?= (int)$b['product_count'] ?> <?= (int)$b['product_count'] === 1 ? 'product' : 'products' ?>
        </span>
        <?php if (!empty($b['categories'])): ?>
        <span style="font-size:11px; color:var(--text-muted); margin-top:4px;">
          <?= e(implode(' • ', array_slice($b['categories'], 0, 2))) ?>
        </span>
        <?php endif; ?>
      </a>
      <?php endforeach; ?>
    </div>
  </div>
</section>

<?php require SAZ_ROOT . '/includes/layout_footer.php';
