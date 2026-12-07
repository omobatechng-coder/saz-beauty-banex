<?php
declare(strict_types=1);

$pageTitle = 'My Multi-Product Enquiry List | SAZ BEAUTY BANEX';
$pageDescription = 'Review your selected skincare, body care, hair care, fragrance and makeup items and send one complete availability enquiry to Saz Beauty Banex on WhatsApp.';
$canonicalPath = '/enquiry-list';

require SAZ_ROOT . '/includes/layout_header.php';
?>

<section class="page-banner">
  <div class="container">
    <nav class="breadcrumbs" aria-label="Breadcrumb">
      <a href="/">Home</a>
      <span>/</span>
      <span>My Enquiry List</span>
    </nav>
    <span class="eyebrow">Multi-Product WhatsApp Concierge</span>
    <h1 class="section-title" style="margin-top:6px;">My Beauty Enquiry List</h1>
    <p class="section-subtitle">
      Adjust quantities, add a delivery or skin-type note, and send your complete product selection to Saz Beauty Banex on WhatsApp in one tap.
    </p>
  </div>
</section>

<section class="section-tight">
  <div class="container">
    <div id="enquiry-list-page-root"></div>
  </div>
</section>

<?php require SAZ_ROOT . '/includes/layout_footer.php';
