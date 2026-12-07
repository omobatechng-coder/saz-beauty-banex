<?php
declare(strict_types=1);

require_once dirname(__DIR__) . '/includes/bootstrap.php';
if (!is_app_installed()) {
    json_response(['ok' => false], 503);
}
require_once dirname(__DIR__) . '/includes/db.php';

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    json_response(['error' => 'Method not allowed'], 405);
}

$raw = file_get_contents('php://input') ?: '';
$data = json_decode($raw, true);
if (!is_array($data)) {
    json_response(['ok' => false], 400);
}

$type = trim((string)($data['type'] ?? ''));
$productId = isset($data['productId']) && (int)$data['productId'] > 0 ? (int)$data['productId'] : null;
$categorySlug = trim((string)($data['categorySlug'] ?? ''));
$brandSlug = trim((string)($data['brandSlug'] ?? ''));

record_product_event($type, $productId, $categorySlug, $brandSlug);
json_response(['ok' => true], 200);
