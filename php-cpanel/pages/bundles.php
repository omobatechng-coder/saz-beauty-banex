<?php
declare(strict_types=1);

$bundles = get_bundles_with_products();

$pageTitle = 'Beauty Combinations & Routine Bundles | SAZ BEAUTY BANEX';
$pageDescription = 'Curated skincare routines, body care rituals, fragrance pairings and beauty combinations from authentic products at Saz Beauty Banex, Abuja.';
$canonicalPath = '/bundles';

require SAZ_ROOT . '/includes/layout_header.php';
?>

<section class="page-banner">
  <div class="container">
    <nav class="breadcrumbs" aria-label="Breadcrumb">
      <a href="/">Home</a>
      <span>/</span>
      <span>Combinations &amp; Bundles</span>
    </nav>
    <span class="eyebrow">Complete Daily Rituals</span>
    <h1 class="section-title" style="margin-top:6px;">Beauty Combinations &amp; Bundles</h1>
    <p class="section-subtitle">
      Thoughtfully paired skincare, body care, hair care, fragrance and makeup sets crafted from verified products in our catalogue. Enquire about any complete routine directly on WhatsApp.
    </p>
  </div>
</section>

<section class="section-tight">
  <div class="container">
    <div class="bundles-grid">
      <?php foreach ($bundles as $bundle): ?>
        <?= render_bundle_card($bundle, $settings) ?>
      <?php endforeach; ?>
    </div>
  </div>
</section>

<?php require SAZ_ROOT . '/includes/layout_footer.php';
