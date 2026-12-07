<?php
declare(strict_types=1);

/**
 * Reusable zero-price product card component with verified stock status badge,
 * shade swatches, direct WhatsApp enquiry button, and Add to Enquiry List button.
 */
function render_product_card(array $product, array $settings): string {
    $id = (int)$product['id'];
    $slug = (string)$product['slug'];
    $name = (string)$product['name'];
    $brandName = (string)($product['brand_name'] ?? '');
    $brandSlug = (string)($product['brand_slug'] ?? '');
    $catSlug = (string)($product['category_slug'] ?? '');
    $catName = (string)($product['category_name'] ?? '');
    $stockStatus = (string)($product['stock_status'] ?? 'confirmation_required');
    $mainImg = trim((string)($product['main_image'] ?? ''));
    $desc = trim((string)($product['short_description'] ?: $product['description'] ?: ''));
    $shades = is_array($product['shades'] ?? null) ? $product['shades'] : [];
    $firstShade = !empty($shades[0]['name']) ? (string)$shades[0]['name'] : '';
    $sizeVol = trim((string)($product['size_volume'] ?? ''));
    $prodType = trim((string)($product['product_type'] ?? ''));

    $productUrl = base_url('/product/' . $slug);
    $waLink = wa_product_url($settings['whatsapp_number'] ?? SAZ_DEFAULT_WHATSAPP, $product, $productUrl);

    $itemPayload = htmlspecialchars(json_encode([
        'productId' => $id,
        'slug' => $slug,
        'name' => $name,
        'brandName' => $brandName,
        'image' => $mainImg ?: '/assets/placeholder-product.svg',
        'shade' => $firstShade,
        'sizeVolume' => $sizeVol,
        'categorySlug' => $catSlug,
        'brandSlug' => $brandSlug,
    ], JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES), ENT_QUOTES, 'UTF-8');

    ob_start();
    ?>
    <article class="product-card">
      <a href="/product/<?= e($slug) ?>" class="product-card-media">
        <div class="product-badges">
          <?php if ($stockStatus === 'confirmed_available'): ?>
            <span class="badge badge-confirmed">Confirmed Available</span>
          <?php elseif ($stockStatus === 'restocking_needed'): ?>
            <span class="badge badge-champagne">Restocking Soon</span>
          <?php elseif ($stockStatus === 'discontinued'): ?>
            <span class="badge badge-neutral">Discontinued</span>
          <?php elseif (!empty($product['is_new_arrival'])): ?>
            <span class="badge badge-rose">New Arrival</span>
          <?php elseif (!empty($product['is_featured'])): ?>
            <span class="badge badge-champagne">Featured</span>
          <?php endif; ?>
        </div>

        <img
          src="<?= e($mainImg !== '' ? $mainImg : '/assets/placeholder-product.svg') ?>"
          alt="<?= e($brandName . ' ' . $name) ?>"
          loading="lazy"
          onerror="this.onerror=null;this.src='/assets/placeholder-product.svg';"
        />
      </a>

      <div class="product-card-body">
        <a href="/brand/<?= e($brandSlug) ?>" class="product-card-brand"><?= e($brandName) ?></a>
        <a href="/product/<?= e($slug) ?>" class="product-card-title"><?= e($name) ?></a>
        <p class="product-card-desc"><?= e($desc) ?></p>

        <div class="shade-preview-row">
          <?php if (!empty($shades)): ?>
            <?php foreach (array_slice($shades, 0, 6) as $shade): ?>
              <span
                class="shade-dot"
                title="<?= e((string)($shade['name'] ?? '')) ?>"
                style="background-color: <?= e((string)($shade['hex'] ?? '#C78F99')) ?>;"
              ></span>
            <?php endforeach; ?>
            <?php if (count($shades) > 6): ?>
              <span class="shade-more">+<?= count($shades) - 6 ?> shades</span>
            <?php endif; ?>
          <?php elseif ($sizeVol !== ''): ?>
            <span style="font-size:11.5px; color:var(--text-muted);"><?= e($prodType !== '' ? ($prodType . ' • ' . $sizeVol) : $sizeVol) ?></span>
          <?php else: ?>
            <span style="font-size:11.5px; color:var(--text-muted);"><?= e($prodType !== '' ? $prodType : $catName) ?></span>
          <?php endif; ?>
        </div>

        <div class="product-card-actions">
          <a
            href="<?= e($waLink) ?>"
            target="_blank"
            rel="noopener noreferrer"
            class="btn btn-whatsapp"
            data-track-wa="<?= $id ?>"
            data-cat-slug="<?= e($catSlug) ?>"
            data-brand-slug="<?= e($brandSlug) ?>"
            aria-label="Enquire on WhatsApp about <?= e($brandName . ' ' . $name) ?>"
          >
            <?= svg_icon('message-circle', 14) ?>
            Enquire on WhatsApp
          </a>
          <button
            type="button"
            class="btn btn-outline"
            data-add-enquiry="<?= $itemPayload ?>"
            aria-label="Add <?= e($name) ?> to Enquiry List"
          >
            <?= svg_icon('plus', 14) ?>
            Add to Enquiry List
          </button>
        </div>
      </div>
    </article>
    <?php
    return (string)ob_get_clean();
}
