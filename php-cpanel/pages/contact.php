<?php
declare(strict_types=1);

$pageTitle = 'Contact Saz Beauty Banex | Banex Plaza, Wuse 2, Abuja';
$pageDescription = 'Contact Saz Beauty Banex in Banex Plaza, Wuse 2, Abuja via WhatsApp, phone or our online enquiry form for product availability and beauty recommendations.';
$canonicalPath = '/contact';

$waHref = wa_url(
    $settings['whatsapp_number'] ?? SAZ_DEFAULT_WHATSAPP,
    'Hello Saz Beauty Banex, I have an enquiry from your website contact page.'
);

require SAZ_ROOT . '/includes/layout_header.php';
?>

<section class="page-banner">
  <div class="container">
    <nav class="breadcrumbs" aria-label="Breadcrumb">
      <a href="/">Home</a>
      <span>/</span>
      <span>Contact Us</span>
    </nav>
    <span class="eyebrow">Store Concierge &amp; Support</span>
    <h1 class="section-title" style="margin-top:6px;">Contact Saz Beauty Banex</h1>
    <p class="section-subtitle">
      Visit us at Banex Plaza, message our WhatsApp desk directly, or send a message below — we love helping you find authentic skincare and cosmetics.
    </p>
  </div>
</section>

<section class="section-tight">
  <div class="container">
    <div class="split-editorial" style="align-items:start;">
      <div class="glass-panel" style="padding:30px;">
        <span class="eyebrow">Direct Store Information</span>
        <h2 style="font-family:var(--font-serif); font-size:1.75rem; font-weight:500; margin:6px 0 18px;">Visit or Message Us</h2>

        <div style="display:flex; flex-direction:column; gap:16px; font-size:14px; color:var(--text-secondary);">
          <div style="display:flex; gap:12px; align-items:flex-start;">
            <?= svg_icon('message-circle', 18, '#1E7E4F') ?>
            <div>
              <strong style="display:block; color:var(--text-charcoal);">Official WhatsApp Enquiries</strong>
              <a href="<?= e($waHref) ?>" target="_blank" rel="noopener noreferrer" style="color:var(--whatsapp-green); font-weight:600;">
                <?= e(wa_format_display($settings['whatsapp_number'] ?? SAZ_DEFAULT_WHATSAPP)) ?>
              </a>
            </div>
          </div>

          <div style="display:flex; gap:12px; align-items:flex-start;">
            <?= svg_icon('phone', 17, '#9C5F6A') ?>
            <div>
              <strong style="display:block; color:var(--text-charcoal);">Phone Line</strong>
              <a href="tel:<?= e($settings['phone_number'] ?? SAZ_DEFAULT_WHATSAPP) ?>">
                <?= e(wa_format_display($settings['phone_number'] ?? SAZ_DEFAULT_WHATSAPP)) ?>
              </a>
            </div>
          </div>

          <div style="display:flex; gap:12px; align-items:flex-start;">
            <?= svg_icon('map-pin', 17, '#9C5F6A') ?>
            <div>
              <strong style="display:block; color:var(--text-charcoal);">Store Location</strong>
              <span><?= e($settings['store_address'] ?? 'Banex Plaza, Wuse 2, Abuja, Nigeria') ?></span>
            </div>
          </div>

          <div style="display:flex; gap:12px; align-items:flex-start;">
            <?= svg_icon('clock', 17, '#9C5F6A') ?>
            <div>
              <strong style="display:block; color:var(--text-charcoal);">Opening Hours</strong>
              <span><?= e($settings['opening_hours'] ?? 'Monday – Saturday: 9:00 AM – 6:30 PM') ?></span>
            </div>
          </div>

          <?php if (!empty($settings['email'])): ?>
          <div style="display:flex; gap:12px; align-items:flex-start;">
            <?= svg_icon('mail', 17, '#9C5F6A') ?>
            <div>
              <strong style="display:block; color:var(--text-charcoal);">Email</strong>
              <a href="mailto:<?= e($settings['email']) ?>"><?= e($settings['email']) ?></a>
            </div>
          </div>
          <?php endif; ?>
        </div>

        <div style="margin-top:24px;">
          <a href="<?= e($waHref) ?>" target="_blank" rel="noopener noreferrer" class="btn btn-whatsapp btn-lg" style="width:100%;">
            <?= svg_icon('message-circle', 16) ?>
            Chat Directly on WhatsApp
          </a>
        </div>
      </div>

      <div class="glass-panel" style="padding:30px;">
        <span class="eyebrow">Online Enquiry Form</span>
        <h2 style="font-family:var(--font-serif); font-size:1.75rem; font-weight:500; margin:6px 0 18px;">Send a Message</h2>

        <form id="contact-form" class="form-grid" novalidate>
          <input type="text" name="website_hp" value="" tabindex="-1" autocomplete="off" style="position:absolute; left:-9999px; opacity:0;" aria-hidden="true" />

          <div class="form-row-2">
            <div class="form-field">
              <label class="form-label" for="ct-name">Your Name *</label>
              <input id="ct-name" type="text" name="name" class="form-input" required placeholder="Full name" />
            </div>
            <div class="form-field">
              <label class="form-label" for="ct-phone">Phone / WhatsApp</label>
              <input id="ct-phone" type="tel" name="phone" class="form-input" placeholder="+234 80x xxx xxxx" />
            </div>
          </div>

          <div class="form-row-2">
            <div class="form-field">
              <label class="form-label" for="ct-email">Email Address *</label>
              <input id="ct-email" type="email" name="email" class="form-input" required placeholder="you@example.com" />
            </div>
            <div class="form-field">
              <label class="form-label" for="ct-subject">Subject</label>
              <input id="ct-subject" type="text" name="subject" class="form-input" placeholder="Product availability / Wholesale / General" />
            </div>
          </div>

          <div class="form-field">
            <label class="form-label" for="ct-message">Message *</label>
            <textarea id="ct-message" name="message" class="form-textarea" required placeholder="Tell us which skincare, cosmetics, fragrance or beauty products you are looking for..."></textarea>
          </div>

          <div id="contact-status" class="is-hidden"></div>

          <button type="submit" class="btn btn-primary btn-lg">Send Message</button>
        </form>
      </div>
    </div>
  </div>
</section>

<?php require SAZ_ROOT . '/includes/layout_footer.php';
