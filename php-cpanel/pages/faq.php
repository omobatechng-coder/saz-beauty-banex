<?php
declare(strict_types=1);

$pageTitle = 'Frequently Asked Questions | SAZ BEAUTY BANEX';
$pageDescription = 'Answers to common questions about shopping authentic skincare, cosmetics and beauty products via WhatsApp at Saz Beauty Banex, Abuja.';
$canonicalPath = '/faq';

$faqs = [
    [
        'q' => 'Why are product prices not displayed on the website?',
        'a' => 'Authentic imported skincare, fragrances and cosmetics fluctuate with exchange rates, batch sizes and supplier restocks. Confirming directly on WhatsApp ensures you always receive accurate, up-to-date pricing and live Banex Plaza shelf availability.',
    ],
    [
        'q' => 'How do I enquire about multiple products at once?',
        'a' => 'Click "Add to Enquiry List" on any product or curated bundle. Your Enquiry List stays saved in your browser while you browse. When ready, open the Enquiry List drawer or page and tap "Send List on WhatsApp" to submit all products together in one neat message.',
    ],
    [
        'q' => 'Are all products in the catalogue guaranteed to be in stock right now?',
        'a' => 'We separate products marked "Confirmed Available" from wider Nigerian beauty discovery items marked "Confirm Stock via WhatsApp". We never claim stock without store verification — message us on WhatsApp (' . wa_format_display($settings['whatsapp_number'] ?? SAZ_DEFAULT_WHATSAPP) . ') for immediate confirmation or sourcing assistance.',
    ],
    [
        'q' => 'How do you guarantee product authenticity?',
        'a' => 'Every product is sourced through verified distributors and trusted supply channels. We also match every listing with genuine product photographs and encourage customers to verify batch codes and seals upon pickup or delivery.',
    ],
    [
        'q' => 'Is the Skincare Consultation really free?',
        'a' => 'Yes! Our personalised skincare consultation is completely complimentary. Share your skin type, concerns and climate goals on our Consultation page and our advisors will suggest a tailored routine.',
    ],
    [
        'q' => 'Do you deliver outside Abuja?',
        'a' => 'Yes. Alongside in-store pickup at Banex Plaza, Wuse 2, Abuja, we coordinate delivery across Abuja and nationwide across Nigeria via trusted couriers. Confirm delivery options directly on WhatsApp.',
    ],
];

require SAZ_ROOT . '/includes/layout_header.php';
?>

<section class="page-banner">
  <div class="container">
    <nav class="breadcrumbs" aria-label="Breadcrumb">
      <a href="/">Home</a>
      <span>/</span>
      <span>FAQ</span>
    </nav>
    <span class="eyebrow">Helpful Answers</span>
    <h1 class="section-title" style="margin-top:6px;">Frequently Asked Questions</h1>
    <p class="section-subtitle">Everything you need to know about our beauty catalogue, stock verification, consultations and WhatsApp enquiries.</p>
  </div>
</section>

<section class="section-tight">
  <div class="container" style="max-width:860px;">
    <div style="display:flex; flex-direction:column; gap:14px;">
      <?php foreach ($faqs as $idx => $item): ?>
      <details class="glass-panel" style="padding:20px 24px;" <?= $idx === 0 ? 'open' : '' ?>>
        <summary style="font-family:var(--font-serif); font-size:1.35rem; font-weight:600; cursor:pointer; color:var(--text-charcoal);">
          <?= e($item['q']) ?>
        </summary>
        <p style="margin:12px 0 0; font-size:14.5px; color:var(--text-secondary); line-height:1.75;">
          <?= e($item['a']) ?>
        </p>
      </details>
      <?php endforeach; ?>
    </div>
  </div>
</section>

<?php require SAZ_ROOT . '/includes/layout_footer.php';
