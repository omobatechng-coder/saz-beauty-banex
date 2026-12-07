<?php
declare(strict_types=1);

$pageTitle = 'Free Personalised Skincare Consultation | SAZ BEAUTY BANEX';
$pageDescription = 'Book a complimentary personalised skincare and cosmetics consultation with Saz Beauty Banex specialists in Abuja. Receive tailored Nigerian-climate routine advice.';
$canonicalPath = '/consultation';
$ogImage = '/images/editorial/consultation.jpg';

$concernsList = [
    'Acne & Breakouts',
    'Hyperpigmentation & Dark Spots',
    'Oily Skin & Enlarged Pores',
    'Dryness & Dehydration',
    'Uneven Skin Tone / Glow',
    'Sensitive Skin / Barrier Repair',
    'Sun Protection (No White Cast)',
    'Anti-Ageing & Fine Lines',
    'Body Brightening & Smoothness',
    'Hair Breakage / Scalp Care',
];

require SAZ_ROOT . '/includes/layout_header.php';
?>

<section class="page-banner">
  <div class="container">
    <nav class="breadcrumbs" aria-label="Breadcrumb">
      <a href="/">Home</a>
      <span>/</span>
      <span>Free Skincare Consultation</span>
    </nav>
    <span class="eyebrow">Complimentary Beauty Guidance</span>
    <h1 class="section-title" style="margin-top:6px;">Free Personalised Skincare Consultation</h1>
    <p class="section-subtitle">
      Share your skin type, concerns and routine goals. Our specialists at Banex Plaza will recommend authentic, non-irritating products suited for Nigeria&apos;s climate.
    </p>
  </div>
</section>

<section class="section-tight">
  <div class="container">
    <div class="split-editorial" style="align-items:start;">
      <div>
        <div class="editorial-image-frame" style="margin-bottom:24px;">
          <img src="/images/editorial/consultation.jpg" alt="Saz Beauty Banex Skincare Advisor" />
        </div>
        <div class="glass-panel" style="padding:24px;">
          <span class="eyebrow">What You Receive</span>
          <ul style="margin:12px 0 0; padding-left:18px; color:var(--text-secondary); font-size:14px; line-height:1.8;">
            <li>Morning &amp; evening routine steps matched to your skin type.</li>
            <li>Authentic product options across trusted dermatologist brands.</li>
            <li>No-white-cast sunscreen guidance for melanin-rich skin.</li>
            <li>Direct WhatsApp follow-up with Saz Beauty Banex (<?= e(wa_format_display($settings['whatsapp_number'] ?? SAZ_DEFAULT_WHATSAPP)) ?>).</li>
          </ul>
        </div>
      </div>

      <div class="glass-panel" style="padding:32px;">
        <h2 style="font-family:var(--font-serif); font-size:1.85rem; font-weight:500; margin:0 0 6px;">Tell Us About Your Skin</h2>
        <p style="font-size:13.5px; color:var(--text-secondary); margin:0 0 22px;">
          Takes less than 2 minutes. Completely free with no obligation.
        </p>

        <form id="consultation-form" class="form-grid" novalidate>
          <!-- Honeypot field for spam protection -->
          <input type="text" name="website_hp" value="" tabindex="-1" autocomplete="off" style="position:absolute; left:-9999px; opacity:0;" aria-hidden="true" />

          <div class="form-row-2">
            <div class="form-field">
              <label class="form-label" for="c-name">Full Name *</label>
              <input id="c-name" type="text" name="customer_name" class="form-input" required placeholder="e.g., Amina Bello" />
            </div>
            <div class="form-field">
              <label class="form-label" for="c-phone">WhatsApp / Phone Number *</label>
              <input id="c-phone" type="tel" name="phone" class="form-input" required placeholder="+234 80x xxx xxxx" />
            </div>
          </div>

          <div class="form-row-2">
            <div class="form-field">
              <label class="form-label" for="c-email">Email Address (Optional)</label>
              <input id="c-email" type="email" name="email" class="form-input" placeholder="you@example.com" />
            </div>
            <div class="form-field">
              <label class="form-label" for="c-skin">Skin Type *</label>
              <select id="c-skin" name="skin_type" class="form-select" required>
                <option value="">Select skin type...</option>
                <option value="Oily">Oily</option>
                <option value="Dry">Dry</option>
                <option value="Combination">Combination</option>
                <option value="Normal">Normal</option>
                <option value="Sensitive / Reactive">Sensitive / Reactive</option>
                <option value="Acne-Prone">Acne-Prone</option>
                <option value="Not Sure">Not Sure — Help Me Identify</option>
              </select>
            </div>
          </div>

          <div class="form-field">
            <span class="form-label">Primary Skin / Beauty Concerns</span>
            <div style="display:grid; grid-template-columns:repeat(auto-fill, minmax(210px, 1fr)); gap:8px; margin-top:4px;">
              <?php foreach ($concernsList as $c): ?>
              <label style="display:flex; align-items:center; gap:8px; font-size:13px; padding:8px 11px; border-radius:10px; border:1px solid var(--border-subtle); background:#fff; cursor:pointer;">
                <input type="checkbox" name="concerns[]" value="<?= e($c) ?>" />
                <span><?= e($c) ?></span>
              </label>
              <?php endforeach; ?>
            </div>
          </div>

          <div class="form-field">
            <label class="form-label" for="c-routine">Current Products You Use (Optional)</label>
            <textarea id="c-routine" name="current_routine" class="form-textarea" style="min-height:85px;" placeholder="Share your current cleanser, moisturiser, sunscreen or serums..."></textarea>
          </div>

          <div class="form-field">
            <label class="form-label" for="c-goals">Your Beauty Goals &amp; Any Allergies</label>
            <textarea id="c-goals" name="goals" class="form-textarea" style="min-height:85px;" placeholder="e.g., Clear dark spots gently without bleaching, lightweight SPF for humid weather..."></textarea>
          </div>

          <div class="form-field">
            <label class="form-label" for="c-pref">Preferred Contact Method</label>
            <select id="c-pref" name="preferred_contact" class="form-select">
              <option value="WhatsApp">WhatsApp (Fastest)</option>
              <option value="Phone Call">Phone Call</option>
              <option value="Email">Email</option>
              <option value="In-Store at Banex Plaza">In-Store Visit at Banex Plaza, Abuja</option>
            </select>
          </div>

          <div id="consultation-status" class="is-hidden"></div>

          <button type="submit" class="btn btn-rose btn-lg">
            <?= svg_icon('sparkles', 16) ?>
            Submit Free Consultation Request
          </button>
        </form>
      </div>
    </div>
  </div>
</section>

<?php require SAZ_ROOT . '/includes/layout_footer.php';
