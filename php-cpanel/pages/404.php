<?php
declare(strict_types=1);

$pageTitle = 'Page Not Found | SAZ BEAUTY BANEX';
$pageDescription = 'The requested beauty page could not be found. Browse our verified skincare, body care, hair care, fragrance and makeup catalogue.';
$canonicalPath = '/404';

require SAZ_ROOT . '/includes/layout_header.php';
?>

<section class="section">
  <div class="container" style="max-width:680px; text-align:center;">
    <div class="glass-panel" style="padding:56px 32px;">
      <span class="eyebrow">404 &bull; Page Not Found</span>
      <h1 class="section-title" style="margin:10px 0 12px;">We couldn&apos;t find that beauty page</h1>
      <p style="color:var(--text-secondary); margin:0 0 26px;">
        The product or link may have moved. Explore our full cosmetics &amp; skincare catalogue or message us on WhatsApp for instant help.
      </p>
      <div style="display:flex; gap:12px; justify-content:center; flex-wrap:wrap;">
        <a href="/" class="btn btn-primary">Return Home</a>
        <a href="/shop" class="btn btn-outline">Browse Catalogue</a>
      </div>
    </div>
  </div>
</section>

<?php require SAZ_ROOT . '/includes/layout_footer.php';
