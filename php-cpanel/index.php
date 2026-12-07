<?php
declare(strict_types=1);

require_once __DIR__ . '/includes/bootstrap.php';

if (!is_app_installed()) {
    header('Location: /installation/');
    exit;
}

require_once __DIR__ . '/includes/db.php';
require_once __DIR__ . '/includes/whatsapp.php';
require_once __DIR__ . '/includes/icons.php';
require_once __DIR__ . '/includes/product_card.php';
require_once __DIR__ . '/includes/bundle_card.php';

$rawPath = parse_url($_SERVER['REQUEST_URI'] ?? '/', PHP_URL_PATH) ?: '/';
$path = '/' . trim($rawPath, '/');
if ($path === '/index.php') {
    $path = '/';
}

$currentPath = $path;
$settings = get_site_settings();
$categoriesTree = get_categories_tree(true);

try {
    if ($path === '/') {
        require __DIR__ . '/pages/home.php';
        exit;
    }

    if ($path === '/shop') {
        require __DIR__ . '/pages/shop.php';
        exit;
    }

    if (preg_match('#^/category/([a-z0-9-]+)$#i', $path, $m)) {
        $routeSlug = strtolower($m[1]);
        require __DIR__ . '/pages/category.php';
        exit;
    }

    if (preg_match('#^/product/([a-z0-9-]+)$#i', $path, $m)) {
        $routeSlug = strtolower($m[1]);
        require __DIR__ . '/pages/product.php';
        exit;
    }

    if ($path === '/brands') {
        require __DIR__ . '/pages/brands.php';
        exit;
    }

    if (preg_match('#^/brand/([a-z0-9-]+)$#i', $path, $m)) {
        $routeSlug = strtolower($m[1]);
        require __DIR__ . '/pages/brand.php';
        exit;
    }

    $staticMap = [
        '/bundles' => 'bundles.php',
        '/consultation' => 'consultation.php',
        '/enquiry-list' => 'enquiry-list.php',
        '/about' => 'about.php',
        '/contact' => 'contact.php',
        '/faq' => 'faq.php',
        '/privacy' => 'privacy.php',
        '/terms' => 'terms.php',
    ];

    if (isset($staticMap[$path])) {
        require __DIR__ . '/pages/' . $staticMap[$path];
        exit;
    }

    http_response_code(404);
    require __DIR__ . '/pages/404.php';
} catch (Throwable $ex) {
    error_log('[SAZ BEAUTY] Unhandled route error: ' . $ex->getMessage());
    http_response_code(500);
    echo '<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><title>Temporary Service Notice — SAZ BEAUTY BANEX</title><link rel="stylesheet" href="/css/style.css"></head><body style="padding:60px 20px; text-align:center;"><h1>SAZ BEAUTY BANEX</h1><p>We are refreshing our catalogue connection. Please reload in a moment or message us on WhatsApp.</p></body></html>';
}
