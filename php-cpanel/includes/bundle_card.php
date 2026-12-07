<?php
declare(strict_types=1);

/**
 * Reusable zero-price beauty combination / bundle card component.
 */
function render_bundle_card(array $bundle, array $settings): string {
    $products = $bundle['products'] ?? [];
    $bundleUrl = base_url('/bundles#' . $bundle['slug']);
    $waLink = wa_bundle_url($settings['whatsapp_number'] ?? SAZ_DEFAULT_WHATSAPP, $bundle, $bundleUrl);

    $bundlePayloadItems = [];
    foreach ($products as $p) {
        $bundlePayloadItems[] = [
            'productId' => (int)$p['id'],
            'slug' => (string)$p['slug'],
            'name' => (string)$p['name'],
            'brandName' => (string)$p['brand_name'],
            'image' => (string)($p['main_image'] ?: '/assets/placeholder-product.svg'),
            'shade' => '',
            'categorySlug' => (string)($p['category_slug'] ?? ''),
            'brandSlug' => (string)($p['brand_slug'] ?? ''),
        ];
    }
    $bundleJson = htmlspecialchars(json_encode($bundlePayloadItems, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES), ENT_QUOTES, 'UTF-8');

    ob_start();
    ?>
    <article class="bundle-card" id="<?= e((string)$bundle['slug']) ?>">
      <div class="bundle-thumbs">
        <?php foreach (array_slice($products, 0, 4) as $p): ?>
          <a href="/product/<?= e((string)$p['slug']) ?>" class="bundle-thumb" title="<?= e((string)$p['brand_name'] . ' ' . (string)$p['name']) ?>">
            <img
              src="<?= e((string)($p['main_image'] ?: '/assets/placeholder-product.svg')) ?>"
              alt="<?= e((string)$p['brand_name'] . ' ' . (string)$p['name']) ?>"
              loading="lazy"
              onerror="this.onerror=null;this.src='/assets/placeholder-product.svg';"
            />
          </a>
        <?php endforeach; ?>
      </div>

      <span class="eyebrow" style="font-size:10.5px;"><?= e((string)($bundle['tagline'] ?: ($bundle['category_tag'] ?: 'Curated Ritual'))) ?></span>
      <h3 style="font-family:var(--font-serif); font-size:1.6rem; font-weight:500; margin:6px 0 8px; line-height:1.18;">
        <?= e((string)$bundle['name']) ?>
      </h3>
      <p style="font-size:13.5px; color:var(--text-secondary); margin:0 0 14px; line-height:1.6;">
        <?= e((string)$bundle['description']) ?>
      </p>

      <div style="display:flex; flex-direction:column; gap:6px; margin-bottom:18px; flex:1;">
        <?php foreach ($products as $idx => $p): ?>
          <a href="/product/<?= e((string)$p['slug']) ?>" style="display:flex; align-items:baseline; gap:8px; font-size:12.5px; color:var(--text-secondary);">
            <span style="color:var(--rose-deep); font-weight:600; min-width:16px;"><?= $idx + 1 ?>.</span>
            <span><strong style="color:var(--text-charcoal); font-weight:600;"><?= e((string)$p['brand_name']) ?></strong> — <?= e((string)$p['name']) ?></span>
          </a>
        <?php endforeach; ?>
      </div>

      <div style="display:flex; flex-direction:column; gap:8px;">
        <a href="<?= e($waLink) ?>" target="_blank" rel="noopener noreferrer" class="btn btn-whatsapp btn-sm">
          <?= svg_icon('message-circle', 14) ?>
          Enquire About This Combination
        </a>
        <button type="button" class="btn btn-outline btn-sm" data-add-bundle="<?= $bundleJson ?>">
          <?= svg_icon('plus', 14) ?>
          Add All <?= count($products) ?> Items to Enquiry List
        </button>
      </div>
    </article>
    <?php
    return (string)ob_get_clean();
}
