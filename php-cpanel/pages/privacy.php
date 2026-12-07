<?php
declare(strict_types=1);

$pageTitle = 'Privacy Policy | SAZ BEAUTY BANEX';
$pageDescription = 'How Saz Beauty Banex protects customer privacy, anonymous search analytics and consultation enquiries.';
$canonicalPath = '/privacy';

require SAZ_ROOT . '/includes/layout_header.php';
?>

<section class="page-banner">
  <div class="container">
    <nav class="breadcrumbs" aria-label="Breadcrumb">
      <a href="/">Home</a><span>/</span><span>Privacy Policy</span>
    </nav>
    <span class="eyebrow">Customer Privacy</span>
    <h1 class="section-title" style="margin-top:6px;">Privacy Policy</h1>
  </div>
</section>

<section class="section-tight">
  <div class="container" style="max-width:840px;">
    <div class="glass-panel" style="padding:36px; line-height:1.8; color:var(--text-secondary); font-size:14.5px;">
      <h2 style="font-family:var(--font-serif); font-size:1.6rem; color:var(--text-charcoal); margin-top:0;">1. Information You Choose to Share</h2>
      <p>When you submit our Free Skincare Consultation form or Contact form, we collect only the details you voluntarily provide (such as your name, phone/WhatsApp number, email, skin type and routine goals) solely to respond to your enquiry and provide beauty guidance.</p>

      <h2 style="font-family:var(--font-serif); font-size:1.6rem; color:var(--text-charcoal);">2. Privacy-First Anonymous Catalogue Analytics</h2>
      <p>To understand which skincare, body care, hair care, fragrance and makeup items Nigerian shoppers search for most, Saz Beauty Banex records strictly aggregated, anonymous search terms and product interest counts. We do not collect personal browsing profiles, do not sell user data and do not attach names, phone numbers or IP addresses to catalogue search analytics.</p>

      <h2 style="font-family:var(--font-serif); font-size:1.6rem; color:var(--text-charcoal);">3. Local Enquiry List Storage</h2>
      <p>Your Multi-Product Enquiry List is stored locally inside your own browser&apos;s <code>localStorage</code> so your selected items remain available as you browse. It is never transmitted to our servers unless you choose to open WhatsApp and send your message.</p>

      <h2 style="font-family:var(--font-serif); font-size:1.6rem; color:var(--text-charcoal);">4. Contact &amp; Data Requests</h2>
      <p>To request deletion of any consultation or contact submission, message Saz Beauty Banex on WhatsApp at <?= e(wa_format_display($settings['whatsapp_number'] ?? SAZ_DEFAULT_WHATSAPP)) ?> or use our <a href="/contact" style="color:var(--rose-deep); text-decoration:underline;">Contact page</a>.</p>
    </div>
  </div>
</section>

<?php require SAZ_ROOT . '/includes/layout_footer.php';
