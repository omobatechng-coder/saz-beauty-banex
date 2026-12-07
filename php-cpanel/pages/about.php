<?php
declare(strict_types=1);

$stats = get_catalogue_stats();
$pageTitle = 'About Saz Beauty Banex | Authentic Cosmetics & Skincare in Abuja, Nigeria';
$pageDescription = 'Learn about Saz Beauty Banex at Banex Plaza, Wuse 2, Abuja — our authenticity standards, cosmetics-first curation and personalised WhatsApp service.';
$canonicalPath = '/about';

require SAZ_ROOT . '/includes/layout_header.php';
?>

<section class="page-banner">
  <div class="container">
    <nav class="breadcrumbs" aria-label="Breadcrumb">
      <a href="/">Home</a>
      <span>/</span>
      <span>About Us</span>
    </nav>
    <span class="eyebrow">Our Heritage &amp; Standards</span>
    <h1 class="section-title" style="margin-top:6px;">About Saz Beauty Banex</h1>
    <p class="section-subtitle">
      Bringing verified skincare, body care, hair care, fragrances, beauty tools and makeup to beauty lovers across Abuja and Nigeria.
    </p>
  </div>
</section>

<section class="section">
  <div class="container">
    <div class="split-editorial">
      <div class="editorial-image-frame">
        <img src="/images/editorial/hero-campaign.jpg" alt="Saz Beauty Banex Curated Cosmetics" />
      </div>
      <div>
        <span class="eyebrow">Banex Plaza, Wuse 2, Abuja</span>
        <h2 class="section-title">Authenticity First, Personalised Guidance Always</h2>
        <p style="color:var(--text-secondary); line-height:1.8; margin:16px 0;">
          <strong>SAZ BEAUTY BANEX</strong> was built around a clear promise: Nigerian skincare and cosmetics shoppers deserve an honest, curated catalogue free of counterfeit uncertainty and misleading listings.
        </p>
        <p style="color:var(--text-secondary); line-height:1.8; margin:0 0 18px;">
          Our digital catalogue spans <strong><?= number_format((int)$stats['totalProducts']) ?>+ verified beauty products</strong> across <strong><?= number_format((int)$stats['totalBrands']) ?> global and Nigerian-market brands</strong> — prioritising everyday skincare, body care, hair care and fragrances alongside essential makeup.
        </p>
        <p style="color:var(--text-secondary); line-height:1.8; margin:0 0 24px;">
          Rather than automating impersonal checkouts or listing unverified stock counts, every enquiry connects you directly with a knowledgeable specialist on WhatsApp who confirms real-time shelf availability, batch freshness and routine compatibility.
        </p>
        <div style="display:flex; gap:12px; flex-wrap:wrap;">
          <a href="/category/skincare" class="btn btn-primary">Explore Skincare</a>
          <a href="/consultation" class="btn btn-outline">Free Consultation</a>
        </div>
      </div>
    </div>
  </div>
</section>

<section class="section section-blush">
  <div class="container">
    <div style="display:grid; grid-template-columns:repeat(auto-fit, minmax(240px, 1fr)); gap:20px;">
      <div class="glass-panel" style="padding:26px;">
        <span class="eyebrow">01 &bull; Authenticity</span>
        <h3 style="font-family:var(--font-serif); font-size:1.45rem; margin:8px 0;">100% Genuine Products</h3>
        <p style="font-size:13.5px; color:var(--text-secondary); margin:0;">We source through recognised distributors and authorised supply channels, ensuring every product photograph matches the genuine item.</p>
      </div>
      <div class="glass-panel" style="padding:26px;">
        <span class="eyebrow">02 &bull; Transparency</span>
        <h3 style="font-family:var(--font-serif); font-size:1.45rem; margin:8px 0;">Honest Stock Status</h3>
        <p style="font-size:13.5px; color:var(--text-secondary); margin:0;">We never mark a product as confirmed in stock without store verification. Confirm live shelf availability in seconds on WhatsApp.</p>
      </div>
      <div class="glass-panel" style="padding:26px;">
        <span class="eyebrow">03 &bull; Guidance</span>
        <h3 style="font-family:var(--font-serif); font-size:1.45rem; margin:8px 0;">Nigerian Climate Focus</h3>
        <p style="font-size:13.5px; color:var(--text-secondary); margin:0;">From no-white-cast sunscreens to gentle hyperpigmentation serums and humidity-ready body care, our curation is built for Nigerian skin and hair.</p>
      </div>
    </div>
  </div>
</section>

<?php require SAZ_ROOT . '/includes/layout_footer.php';
