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

try {
    $settings = get_site_settings();
    $categoriesTree = get_categories_tree(true);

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
    if (!headers_sent()) {
        http_response_code(503);
        header('Content-Type: text/html; charset=utf-8');
    }
    $isDbErr = ($ex instanceof PDOException);
    $hint = $isDbErr
        ? 'Database connection error. Please check db_name, db_user, and db_pass inside config/config.php in cPanel File Manager.'
        : 'A temporary application error occurred. Please check public_html/error_log in cPanel File Manager for details.';
    echo '<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Service Notice — SAZ BEAUTY BANEX</title><link rel="stylesheet" href="/css/style.css?v=20261207c"></head><body style="padding:60px 20px; text-align:center; background:#FAF8F5; color:#292526;"><div style="max-width:560px; margin:0 auto; background:#fff; border:1px solid #E9DCCB; border-radius:16px; padding:36px;"><h1 style="font-family:Georgia,serif; margin-top:0;">SAZ BEAUTY BANEX</h1><p style="line-height:1.6;">' . e($hint) . '</p><p style="font-size:13px; color:#7A6E70;">WhatsApp Concierge: +234 906 606 2929</p></div></body></html>';
}
