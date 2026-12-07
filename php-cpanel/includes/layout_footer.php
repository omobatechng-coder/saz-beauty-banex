<?php
declare(strict_types=1);

$settings = $settings ?? get_site_settings();
$categoriesTree = $categoriesTree ?? get_categories_tree(true);
$whatsappHref = wa_url(
    $settings['whatsapp_number'] ?? SAZ_DEFAULT_WHATSAPP,
    'Hello Saz Beauty Banex, I would like to enquire about your products.'
);
?>
  </main>

  <footer class="site-footer">
    <div class="container">
      <div class="footer-grid">
        <div>
          <a href="/" aria-label="SAZ BEAUTY BANEX">
            <?= render_brand_logo() ?>
          </a>
          <p style="margin-top:16px; color:var(--text-secondary); font-size:14px; max-width:330px; line-height:1.7;">
            Your curated destination in Nigeria for authentic skincare, body care, hair care, fragrances, beauty accessories and makeup. Browse our verified catalogue and confirm availability directly on WhatsApp.
          </p>
          <div style="display:flex; gap:10px; margin-top:18px; flex-wrap:wrap;">
            <a href="<?= e($whatsappHref) ?>" target="_blank" rel="noopener noreferrer" class="btn btn-whatsapp btn-sm">
              <?= svg_icon('message-circle', 14) ?>
              WhatsApp Concierge
            </a>
            <a href="/consultation" class="btn btn-outline btn-sm">
              Free Consultation
            </a>
          </div>
        </div>

        <div>
          <h3 class="footer-heading">Explore</h3>
          <ul class="footer-links">
            <li><a href="/shop">Shop All Products</a></li>
            <li><a href="/brands">Brands Directory</a></li>
            <li><a href="/bundles">Beauty Combinations &amp; Bundles</a></li>
            <li><a href="/consultation">Free Skincare Consultation</a></li>
            <li><a href="/enquiry-list">My Enquiry List</a></li>
            <li><a href="/about">About Saz Beauty Banex</a></li>
            <li><a href="/faq">Frequently Asked Questions</a></li>
            <li><a href="/contact">Contact Us</a></li>
          </ul>
        </div>

        <div>
          <h3 class="footer-heading">Departments</h3>
          <ul class="footer-links">
            <?php foreach ($categoriesTree as $cat): ?>
            <li>
              <a href="/category/<?= e($cat['slug']) ?>">
                <?= e($cat['name']) ?> (<?= number_format((int)$cat['product_count']) ?>)
              </a>
            </li>
            <?php endforeach; ?>
          </ul>
        </div>

        <div>
          <h3 class="footer-heading">Store &amp; Enquiries</h3>
          <ul class="footer-links">
            <li style="display:flex; align-items:flex-start; gap:8px;">
              <span style="margin-top:2px; flex-shrink:0;"><?= svg_icon('message-circle', 16, '#1E7E4F') ?></span>
              <a href="<?= e($whatsappHref) ?>" target="_blank" rel="noopener noreferrer">
                WhatsApp: <?= e(wa_format_display($settings['whatsapp_number'] ?? SAZ_DEFAULT_WHATSAPP)) ?>
              </a>
            </li>
            <?php if (!empty($settings['phone_number'])): ?>
            <li style="display:flex; align-items:flex-start; gap:8px;">
              <span style="margin-top:2px; flex-shrink:0;"><?= svg_icon('phone', 15, '#9C5F6A') ?></span>
              <a href="tel:<?= e($settings['phone_number']) ?>">
                Call: <?= e(wa_format_display($settings['phone_number'])) ?>
              </a>
            </li>
            <?php endif; ?>
            <?php if (!empty($settings['store_address'])): ?>
            <li style="display:flex; align-items:flex-start; gap:8px;">
              <span style="margin-top:2px; flex-shrink:0;"><?= svg_icon('map-pin', 15, '#9C5F6A') ?></span>
              <span><?= e($settings['store_address']) ?></span>
            </li>
            <?php endif; ?>
            <?php if (!empty($settings['opening_hours'])): ?>
            <li style="display:flex; align-items:flex-start; gap:8px;">
              <span style="margin-top:2px; flex-shrink:0;"><?= svg_icon('clock', 15, '#9C5F6A') ?></span>
              <span><?= e($settings['opening_hours']) ?></span>
            </li>
            <?php endif; ?>
            <?php if (!empty($settings['email'])): ?>
            <li style="display:flex; align-items:flex-start; gap:8px;">
              <span style="margin-top:2px; flex-shrink:0;"><?= svg_icon('mail', 15, '#9C5F6A') ?></span>
              <a href="mailto:<?= e($settings['email']) ?>"><?= e($settings['email']) ?></a>
            </li>
            <?php endif; ?>
          </ul>

          <?php if (!empty($settings['instagram_url']) || !empty($settings['tiktok_url']) || !empty($settings['facebook_url'])): ?>
          <div style="display:flex; gap:12px; margin-top:16px; font-size:13px;">
            <?php if (!empty($settings['instagram_url'])): ?>
              <a href="<?= e($settings['instagram_url']) ?>" target="_blank" rel="noopener noreferrer">Instagram</a>
            <?php endif; ?>
            <?php if (!empty($settings['tiktok_url'])): ?>
              <a href="<?= e($settings['tiktok_url']) ?>" target="_blank" rel="noopener noreferrer">TikTok</a>
            <?php endif; ?>
            <?php if (!empty($settings['facebook_url'])): ?>
              <a href="<?= e($settings['facebook_url']) ?>" target="_blank" rel="noopener noreferrer">Facebook</a>
            <?php endif; ?>
          </div>
          <?php endif; ?>
        </div>
      </div>

      <div class="footer-bottom">
        <div>
          &copy; <?= date('Y') ?> <?= e($settings['business_name'] ?? 'SAZ BEAUTY BANEX') ?>. All rights reserved.
        </div>
        <div style="display:flex; align-items:center; gap:18px; flex-wrap:wrap;">
          <a href="/privacy">Privacy Policy</a>
          <a href="/terms">Terms &amp; Conditions</a>
          <a href="/admin/" style="opacity:0.72;">Catalogue Admin</a>
          <span style="opacity:0.88;">Designed by @omobatechng</span>
        </div>
      </div>
    </div>
  </footer>

  <!-- Floating WhatsApp Concierge Button -->
  <a
    href="<?= e($whatsappHref) ?>"
    target="_blank"
    rel="noopener noreferrer"
    class="floating-whatsapp"
    aria-label="Chat with Saz Beauty Banex on WhatsApp"
  >
    <?= svg_icon('message-circle', 19) ?>
    <span>WhatsApp Enquiry</span>
  </a>

  <!-- Slide-Over Multi-Product Enquiry List Drawer -->
  <div class="drawer-backdrop is-hidden" id="enquiry-drawer-backdrop" data-close-enquiry-drawer></div>
  <aside class="enquiry-drawer is-hidden" id="enquiry-drawer-panel" role="dialog" aria-modal="true" aria-label="Beauty Enquiry List">
    <div class="drawer-header">
      <div>
        <span class="eyebrow" style="font-size:10px;">WhatsApp Concierge</span>
        <h2 style="font-family:var(--font-serif); font-size:1.55rem; font-weight:500; margin:2px 0 0;">My Enquiry List</h2>
      </div>
      <button type="button" class="icon-pill-btn" style="padding:0 10px;" aria-label="Close Enquiry List" data-close-enquiry-drawer>
        <?= svg_icon('x', 18) ?>
      </button>
    </div>
    <div class="drawer-body" id="enquiry-drawer-body"></div>
    <div class="drawer-footer" id="enquiry-drawer-footer"></div>
  </aside>

  <!-- Toast Notification -->
  <div class="toast-banner is-hidden" id="saz-toast" role="status" aria-live="polite"></div>

  <script src="/js/app.js?v=20261207b" defer></script>
</body>
</html>
