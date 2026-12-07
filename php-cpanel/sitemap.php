<?php
declare(strict_types=1);

require_once __DIR__ . '/includes/bootstrap.php';
if (!is_app_installed()) {
    http_response_code(503);
    exit;
}
require_once __DIR__ . '/includes/db.php';

header('Content-Type: application/xml; charset=utf-8');
header('Cache-Control: public, max-age=3600');

$base = rtrim(base_url(), '/');
$today = gmdate('Y-m-d');

echo '<?xml version="1.0" encoding="UTF-8"?>' . "\n";
echo '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">' . "\n";

$staticPaths = [
    ['/', '1.0', 'daily'],
    ['/shop', '0.9', 'daily'],
    ['/brands', '0.85', 'weekly'],
    ['/bundles', '0.8', 'weekly'],
    ['/consultation', '0.85', 'monthly'],
    ['/enquiry-list', '0.5', 'monthly'],
    ['/about', '0.6', 'monthly'],
    ['/contact', '0.6', 'monthly'],
    ['/faq', '0.6', 'monthly'],
    ['/privacy', '0.3', 'yearly'],
    ['/terms', '0.3', 'yearly'],
];

foreach ($staticPaths as [$p, $prio, $freq]) {
    echo "  <url><loc>" . htmlspecialchars($base . $p, ENT_XML1, 'UTF-8') . "</loc><lastmod>{$today}</lastmod><changefreq>{$freq}</changefreq><priority>{$prio}</priority></url>\n";
}

$pdo = db();
foreach ($pdo->query("SELECT slug FROM categories ORDER BY sort_order ASC, name ASC") as $c) {
    $loc = $base . '/category/' . $c['slug'];
    echo "  <url><loc>" . htmlspecialchars($loc, ENT_XML1, 'UTF-8') . "</loc><lastmod>{$today}</lastmod><changefreq>weekly</changefreq><priority>0.8</priority></url>\n";
}
foreach ($pdo->query("SELECT slug FROM brands ORDER BY name ASC") as $b) {
    $loc = $base . '/brand/' . $b['slug'];
    echo "  <url><loc>" . htmlspecialchars($loc, ENT_XML1, 'UTF-8') . "</loc><lastmod>{$today}</lastmod><changefreq>weekly</changefreq><priority>0.75</priority></url>\n";
}
foreach ($pdo->query("SELECT slug, updated_at FROM products WHERE is_visible = 1 ORDER BY id DESC") as $p) {
    $loc = $base . '/product/' . $p['slug'];
    $lm = !empty($p['updated_at']) ? substr((string)$p['updated_at'], 0, 10) : $today;
    echo "  <url><loc>" . htmlspecialchars($loc, ENT_XML1, 'UTF-8') . "</loc><lastmod>{$lm}</lastmod><changefreq>weekly</changefreq><priority>0.7</priority></url>\n";
}

echo "</urlset>\n";
