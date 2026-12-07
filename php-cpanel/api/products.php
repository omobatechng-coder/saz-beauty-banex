<?php
declare(strict_types=1);

require_once dirname(__DIR__) . '/includes/bootstrap.php';
if (!is_app_installed()) {
    json_response(['error' => 'Application not installed yet.'], 503);
}
require_once dirname(__DIR__) . '/includes/db.php';

$q = trim((string)($_GET['q'] ?? ''));
$category = trim((string)($_GET['category'] ?? ''));
$brand = trim((string)($_GET['brand'] ?? ''));
$productType = trim((string)($_GET['productType'] ?? ''));
$skinType = trim((string)($_GET['skinType'] ?? ''));
$stockStatus = trim((string)($_GET['stockStatus'] ?? ''));
$sort = trim((string)($_GET['sort'] ?? 'featured'));
$page = max(1, (int)($_GET['page'] ?? 1));
$pageSize = max(1, min(60, (int)($_GET['pageSize'] ?? 24)));

$result = query_products([
    'q' => $q,
    'category' => $category,
    'brand' => $brand,
    'productType' => $productType,
    'skinType' => $skinType,
    'stockStatus' => $stockStatus,
    'sort' => $sort,
    'page' => $page,
    'pageSize' => $pageSize,
]);

if (mb_strlen($q) >= 2 && $page === 1) {
    record_search_event($q, (int)$result['total'], $category, $brand);
}

json_response($result, 200);
