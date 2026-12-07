<?php
declare(strict_types=1);

$stats = get_catalogue_stats();

// COSMETICS, SKINCARE, BODY CARE, HAIR CARE & FRAGRANCES FIRST
$featuredCosmetics = query_products([
    'featured' => true,
    'excludeCategory' => 'makeup',
    'page' => 1,
    'pageSize' => 8,
])['items'];

$newArrivalsCosmetics = query_products([
    'newArrivals' => true,
    'excludeCategory' => 'makeup',
    'page' => 1,
    'pageSize' => 8,
])['items'];

// MAKEUP SECONDARY
$secondaryMakeup = query_products([
    'category' => 'makeup',
    'sort' => 'trending',
    'page' => 1,
    'pageSize' => 4,
])['items'];

$popularBrands = array_slice(get_brands_with_counts(true), 0, 12);
$featuredBundles = array_slice(get_bundles_with_products(), 0, 3);

$quickSubcategories = [];
foreach ($categoriesTree as $c) {
    if ($c['slug'] === 'makeup') continue;
    foreach (($c['subcategories'] ?? []) as $sub) {
        if ((int)$sub['product_count'] >= 8) {
            $quickSubcategories[] = $sub;
        }
    }
}
$quickSubcategories = array_slice($quickSubcategories, 0, 12);

$whatsappDirectUrl = wa_url(
    $settings['whatsapp_number'] ?? SAZ_DEFAULT_WHATSAPP,
    'Hello Saz Beauty Banex, I would like assistance finding authentic skincare, body care, cosmetics or beauty products from your catalogue.'
);

$pageTitle = ($settings['business_name'] ?? 'SAZ BEAUTY BANEX') . ' | Authentic Skincare, Body Care, Cosmetics & Beauty in Nigeria';
$pageDescription = 'Explore ' . number_format((int)$stats['totalProducts']) . '+ verified skincare, body care, hair care, fragrance, beauty accessory and makeup products across ' . (int)$stats['totalBrands'] . ' brands at Saz Beauty Banex, Abuja. Confirm stock directly on WhatsApp.';
$canonicalPath = '/';
$jsonLdList = [
    [
        '@context' => 'https://schema.org',
        '@type' => 'BeautySalon',
        'name' => $settings['business_name'] ?? 'SAZ BEAUTY BANEX',
        'url' => base_url('/'),
        'telephone' => $settings['whatsapp_number'] ?? SAZ_DEFAULT_WHATSAPP,
        'address' => [
            '@type' => 'PostalAddress',
            'streetAddress' => $settings['store_address'] ?? 'Banex Plaza, Wuse 2, Abuja, Nigeria',
            'addressLocality' => 'Abuja',
            'addressCountry' => 'NG',
        ],
    ],
    [
        '@context' => 'https://schema.org',
        '@type' => 'WebSite',
        'name' => $settings['business_name'] ?? 'SAZ BEAUTY BANEX',
        'url' => base_url('/'),
        'potentialAction' => [
            '@type' => 'SearchAction',
            'target' => base_url('/shop?q={search_term_string}'),
            'query-input' => 'required name=search_term_string',
        ],
    ],
];

require SAZ_ROOT . '/includes/layout_header.php';
?>

<!-- 1. Editorial Campaign Hero -->
<section class="hero-section" aria-label="Featured Beauty Campaign">
  <img
    src="<?= e($settings['hero_image'] ?: '/images/editorial/hero-campaign.jpg') ?>"
    alt="Saz Beauty Banex — Authentic Skincare, Cosmetics & Beauty Editorial"
    class="hero-bg-img"
  />
  <div class="hero-scrim" aria-hidden="true"></div>
  <div class="container">
    <div class="hero-content">
      <span class="eyebrow">SAZ BEAUTY BANEX &bull; ABUJA, NIGERIA</span>
      <h1 class="hero-title"><?= e($settings['hero_headline'] ?? 'YOUR BEAUTY. YOUR EXPRESSION.') ?></h1>
      <p class="hero-sub"><?= e($settings['hero_subheadline'] ?? '') ?></p>

      <div class="hero-cta-row">
        <a href="/category/skincare" class="btn btn-primary btn-lg">
          Explore Skincare &amp; Beauty
          <?= svg_icon('arrow-right', 15) ?>
        </a>
        <a href="/consultation" class="btn btn-outline btn-lg">
          Free Skincare Consultation
        </a>
      </div>

      <div class="hero-trust-strip">
        <span class="hero-trust-item">
          <?= svg_icon('shield-check', 16, '#9C5F6A') ?>
          <?= number_format((int)$stats['totalProducts']) ?>+ Verified Beauty Products
        </span>
        <span class="hero-trust-item">
          <?= svg_icon('check-circle', 16, '#9C5F6A') ?>
          <?= number_format((int)$stats['totalBrands']) ?> Trusted Brands
        </span>
        <span class="hero-trust-item">
          <?= svg_icon('message-circle', 16, '#1E7E4F') ?>
          Direct WhatsApp Stock Confirmation
        </span>
      </div>
    </div>
  </div>
</section>

<!-- 2. Featured Categories — Cosmetics & Skincare First, Makeup Secondary -->
<section class="section">
  <div class="container">
    <div class="section-header">
      <div>
        <span class="eyebrow">Cosmetics &amp; Beauty First</span>
        <h2 class="section-title">Shop by Department</h2>
        <p class="section-subtitle">
          Start with dermatologist-trusted skincare, nourishing body care, restorative hair care, authentic fragrances and beauty tools — plus our curated makeup collection.
        </p>
      </div>
      <a href="/shop" class="btn btn-outline btn-sm">
        Explore All <?= number_format((int)$stats['totalProducts']) ?> Products
        <?= svg_icon('arrow-right', 14) ?>
      </a>
    </div>

    <div class="categories-grid">
      <?php foreach ($categoriesTree as $cat): ?>
      <a href="/category/<?= e($cat['slug']) ?>" class="category-card">
        <div class="category-card-media">
          <img
            src="<?= e($cat['image_url'] ?: '/images/editorial/cat-skincare.jpg') ?>"
            alt="<?= e($cat['name']) ?>"
            loading="lazy"
          />
        </div>
        <div class="category-card-body">
          <div>
            <div class="category-card-title"><?= e($cat['name']) ?></div>
            <div class="category-card-count"><?= number_format((int)$cat['product_count']) ?> verified products</div>
          </div>
          <?= svg_icon('arrow-right', 17, '#9C5F6A') ?>
        </div>
      </a>
      <?php endforeach; ?>
    </div>

    <?php if (!empty($quickSubcategories)): ?>
    <div class="subcat-pills" aria-label="Popular skincare and beauty categories">
      <?php foreach ($quickSubcategories as $sub): ?>
      <a href="/category/<?= e($sub['slug']) ?>" class="subcat-pill">
        <span><?= e($sub['name']) ?></span>
        <span style="font-size:11px; color:var(--text-muted);">(<?= (int)$sub['product_count'] ?>)</span>
      </a>
      <?php endforeach; ?>
    </div>
    <?php endif; ?>
  </div>
</section>

<!-- 3. Featured Skincare, Body Care, Hair Care & Fragrances -->
<section class="section section-blush">
  <div class="container">
    <div class="section-header">
      <div>
        <span class="eyebrow">The Saz Cosmetics Edit</span>
        <h2 class="section-title">Featured Skincare, Body &amp; Beauty</h2>
        <p class="section-subtitle">
          High-demand skincare treatments, body lotions, hair care and fragrances curated for Nigerian beauty shoppers. Confirm availability directly on WhatsApp.
        </p>
      </div>
      <a href="/category/skincare" class="btn btn-outline btn-sm">
        Browse Skincare
        <?= svg_icon('arrow-right', 14) ?>
      </a>
    </div>

    <div class="products-grid">
      <?php foreach ($featuredCosmetics as $prod): ?>
        <?= render_product_card($prod, $settings) ?>
      <?php endforeach; ?>
    </div>
  </div>
</section>

<!-- 4. Popular Verified Brands -->
<section class="section">
  <div class="container">
    <div class="section-header">
      <div>
        <span class="eyebrow">Authentic Global &amp; Nigerian-Market Houses</span>
        <h2 class="section-title">Popular Beauty Brands</h2>
        <p class="section-subtitle">
          Every brand below is backed by genuine, accurately photographed products in our verified catalogue.
        </p>
      </div>
      <a href="/brands" class="btn btn-outline btn-sm">
        All <?= number_format((int)$stats['totalBrands']) ?> Brands
        <?= svg_icon('arrow-right', 14) ?>
      </a>
    </div>

    <div class="brands-grid">
      <?php foreach ($popularBrands as $brand): ?>
      <a href="/brand/<?= e($brand['slug']) ?>" class="brand-card">
        <span class="brand-card-name"><?= e($brand['name']) ?></span>
        <span class="brand-card-meta">
          <?= (int)$brand['product_count'] ?> <?= (int)$brand['product_count'] === 1 ? 'product' : 'products' ?>
        </span>
      </a>
      <?php endforeach; ?>
    </div>
  </div>
</section>

<!-- 5. New Cosmetics & Skincare Arrivals -->
<section class="section section-champagne">
  <div class="container">
    <div class="section-header">
      <div>
        <span class="eyebrow">Latest Additions</span>
        <h2 class="section-title">New Cosmetics &amp; Skincare Arrivals</h2>
        <p class="section-subtitle">
          Newly documented serums, body washes, hair treatments and fragrances ready for WhatsApp stock confirmation.
        </p>
      </div>
      <a href="/shop?sort=newest" class="btn btn-outline btn-sm">
        View New Arrivals
        <?= svg_icon('arrow-right', 14) ?>
      </a>
    </div>

    <div class="products-grid">
      <?php foreach ($newArrivalsCosmetics as $prod): ?>
        <?= render_product_card($prod, $settings) ?>
      <?php endforeach; ?>
    </div>
  </div>
</section>

<!-- 6. Product Combinations & Bundles -->
<?php if (!empty($featuredBundles)): ?>
<section class="section">
  <div class="container">
    <div class="section-header">
      <div>
        <span class="eyebrow">Complete Daily Rituals</span>
        <h2 class="section-title">Beauty Combinations &amp; Bundles</h2>
        <p class="section-subtitle">
          Skincare routines, velvet body care sets and signature fragrance pairings built strictly from verified catalogue products.
        </p>
      </div>
      <a href="/bundles" class="btn btn-outline btn-sm">
        Explore All Combinations
        <?= svg_icon('arrow-right', 14) ?>
      </a>
    </div>

    <div class="bundles-grid">
      <?php foreach ($featuredBundles as $bundle): ?>
        <?= render_bundle_card($bundle, $settings) ?>
      <?php endforeach; ?>
    </div>
  </div>
</section>
<?php endif; ?>

<!-- 7. Free Skincare Consultation Spotlight -->
<section class="section section-blush">
  <div class="container split-editorial">
    <div class="editorial-image-frame">
      <img src="/images/editorial/consultation.jpg" alt="Saz Beauty Banex Free Skincare Consultation" loading="lazy" />
    </div>
    <div>
      <span class="eyebrow">Complimentary Guidance</span>
      <h2 class="section-title">Free Personalised Skincare Consultation</h2>
      <p style="color:var(--text-secondary); font-size:15.5px; margin:16px 0 22px; line-height:1.75;">
        Looking for the right non-white-cast SPF, dark-spot serum, oil-control moisturiser or acne cleanser for Nigeria&apos;s climate? Share your skin type and goals with our advisors for tailored routine recommendations.
      </p>
      <div style="display:flex; flex-wrap:wrap; gap:12px;">
        <a href="/consultation" class="btn btn-rose btn-lg">
          <?= svg_icon('sparkles', 15) ?>
          Start Free Consultation
        </a>
        <a href="<?= e($whatsappDirectUrl) ?>" target="_blank" rel="noopener noreferrer" class="btn btn-outline btn-lg">
          <?= svg_icon('message-circle', 15) ?>
          Ask on WhatsApp
        </a>
      </div>
    </div>
  </div>
</section>

<!-- 8. Secondary Category Spotlight: Makeup Collection -->
<?php if (!empty($secondaryMakeup)): ?>
<section class="section">
  <div class="container">
    <div class="section-header">
      <div>
        <span class="eyebrow">Secondary Collection</span>
        <h2 class="section-title">Makeup Essentials</h2>
        <p class="section-subtitle">
          Complement your skincare routine with authentic foundations, concealers, powders, lipsticks and eye makeup.
        </p>
      </div>
      <a href="/category/makeup" class="btn btn-outline btn-sm">
        Explore Makeup Collection
        <?= svg_icon('arrow-right', 14) ?>
      </a>
    </div>

    <div class="products-grid">
      <?php foreach ($secondaryMakeup as $prod): ?>
        <?= render_product_card($prod, $settings) ?>
      <?php endforeach; ?>
    </div>
  </div>
</section>
<?php endif; ?>

<!-- 9. Brand Introduction -->
<section class="section section-champagne">
  <div class="container">
    <div class="glass-panel" style="padding:48px 40px;">
      <div class="split-editorial" style="gap:36px;">
        <div>
          <span class="eyebrow">Our Standard</span>
          <h2 class="section-title">
            Nigeria&apos;s Comprehensive Beauty Discovery Catalogue — Verified Before Every Order
          </h2>
        </div>
        <div>
          <p style="margin:0 0 16px; color:var(--text-secondary); line-height:1.75;">
            <strong>SAZ BEAUTY BANEX</strong> combines extensive Nigerian beauty market research with strict authenticity controls. Every listed skincare, body care, hair care, fragrance and makeup item is presented with its genuine photograph and transparent stock confirmation status.
          </p>
          <p style="margin:0 0 22px; color:var(--text-secondary); line-height:1.75;">
            Compile your favourite products into one Enquiry List and connect directly with our store specialists on WhatsApp to confirm real-time stock, batch authenticity and routine suitability.
          </p>
          <a href="/about" class="btn btn-outline btn-sm">
            Read Our Story
            <?= svg_icon('arrow-right', 14) ?>
          </a>
        </div>
      </div>
    </div>
  </div>
</section>

<!-- 10. WhatsApp Call To Action Band -->
<section class="section-tight">
  <div class="container">
    <div class="whatsapp-cta-band">
      <div style="max-width:620px;">
        <span class="eyebrow">Direct Store Concierge</span>
        <h2 class="section-title" style="font-size:clamp(1.85rem, 3vw, 2.6rem);">
          Confirm Product Availability Directly on WhatsApp
        </h2>
        <p style="margin:10px 0 0; color:var(--text-secondary);">
          Message Saz Beauty Banex on <strong><?= e(wa_format_display($settings['whatsapp_number'] ?? SAZ_DEFAULT_WHATSAPP)) ?></strong> for live stock confirmation, skincare routine advice, fragrance recommendations or bulk enquiries.
        </p>
      </div>
      <div style="display:flex; gap:12px; flex-wrap:wrap;">
        <a href="<?= e($whatsappDirectUrl) ?>" target="_blank" rel="noopener noreferrer" class="btn btn-whatsapp btn-lg">
          <?= svg_icon('message-circle', 17) ?>
          Chat on WhatsApp
        </a>
        <a href="/enquiry-list" class="btn btn-outline btn-lg">
          Review Enquiry List
        </a>
      </div>
    </div>
  </div>
</section>

<?php require SAZ_ROOT . '/includes/layout_footer.php';
