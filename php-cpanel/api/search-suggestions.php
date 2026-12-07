<?php
declare(strict_types=1);

require_once dirname(__DIR__) . '/includes/bootstrap.php';
if (!is_app_installed()) {
    json_response(['products' => [], 'brands' => [], 'categories' => []], 200);
}
require_once dirname(__DIR__) . '/includes/db.php';

$q = trim((string)($_GET['q'] ?? ''));
if (mb_strlen($q) < 2) {
    json_response(['products' => [], 'brands' => [], 'categories' => []], 200);
}

$data = get_search_suggestions($q);
json_response($data, 200);
