<?php
declare(strict_types=1);

const SAZ_DEFAULT_WHATSAPP = '+2349066062929';

function wa_normalize(?string $phone): string {
    $digits = preg_replace('/[^\d]/', '', (string)($phone ?: SAZ_DEFAULT_WHATSAPP)) ?? '';
    return $digits !== '' ? $digits : '2349066062929';
}

function wa_format_display(?string $phone): string {
    $raw = trim((string)($phone ?: SAZ_DEFAULT_WHATSAPP));
    $digits = preg_replace('/[^\d]/', '', $raw) ?? '';
    if (str_starts_with($digits, '234') && strlen($digits) === 13) {
        return '+234 ' . substr($digits, 3, 3) . ' ' . substr($digits, 6, 3) . ' ' . substr($digits, 9);
    }
    return $raw !== '' ? $raw : '+234 906 606 2929';
}

function wa_url(?string $phone, string $message): string {
    $digits = wa_normalize($phone);
    return 'https://wa.me/' . $digits . '?text=' . rawurlencode($message);
}

function wa_product_url(?string $phone, array $product, string $productUrl, string $shade = ''): string {
    $lines = [
        'Hello Saz Beauty Banex, I am interested in this product:',
        '',
        'Product: ' . ($product['name'] ?? ''),
        'Brand: ' . ($product['brand_name'] ?? ''),
    ];
    if ($shade !== '') {
        $lines[] = 'Preferred Shade / Variation: ' . $shade;
    }
    if (!empty($product['size_volume'])) {
        $lines[] = 'Size / Volume: ' . $product['size_volume'];
    }
    $lines[] = 'Product Link: ' . $productUrl;
    $lines[] = '';
    $lines[] = 'Please confirm availability and provide further details.';
    return wa_url($phone, implode("\n", $lines));
}

function wa_bundle_url(?string $phone, array $bundle, string $bundleUrl): string {
    $lines = [
        'Hello Saz Beauty Banex, I am interested in this curated beauty combination:',
        '',
        'Combination: ' . ($bundle['name'] ?? ''),
        'Included Products:',
    ];
    foreach (($bundle['products'] ?? []) as $idx => $p) {
        $lines[] = ($idx + 1) . '. ' . ($p['brand_name'] ?? '') . ' — ' . ($p['name'] ?? '');
    }
    $lines[] = '';
    $lines[] = 'Link: ' . $bundleUrl;
    $lines[] = 'Please confirm availability and provide further details.';
    return wa_url($phone, implode("\n", $lines));
}
