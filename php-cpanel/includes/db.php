<?php
declare(strict_types=1);

require_once __DIR__ . '/bootstrap.php';

const PRODUCT_BASE_SELECT = "
  SELECT
    p.*,
    b.name AS brand_name,
    b.slug AS brand_slug,
    b.logo_url AS brand_logo,
    c.name AS category_name,
    c.slug AS category_slug,
    sc.name AS subcategory_name,
    sc.slug AS subcategory_slug
  FROM products p
  JOIN brands b ON b.id = p.brand_id
  JOIN categories c ON c.id = p.category_id
  LEFT JOIN categories sc ON sc.id = p.subcategory_id
";

function hydrate_product(array $row): array {
    $status = (string)($row['stock_status'] ?? 'confirmation_required');
    $row['stock_status'] = $status;
    $row['availability_status'] = format_stock_label($status);
    $row['gallery_images'] = json_decode((string)($row['gallery_images'] ?? '[]'), true) ?: [];
    $row['shades'] = json_decode((string)($row['shades'] ?? '[]'), true) ?: [];
    $row['tags'] = json_decode((string)($row['tags'] ?? '[]'), true) ?: [];
    return $row;
}

function get_site_settings(): array {
    static $cached = null;
    if ($cached !== null) return $cached;

    $defaults = [
        'business_name' => 'SAZ BEAUTY BANEX',
        'site_url' => 'https://sazbeautycosmetic.com.ng',
        'whatsapp_number' => '+2349066062929',
        'phone_number' => '+2349066062929',
        'store_address' => 'Banex Plaza, Wuse 2, Abuja, Nigeria',
        'email' => '',
        'instagram_url' => '',
        'tiktok_url' => '',
        'facebook_url' => '',
        'opening_hours' => 'Monday – Saturday: 9:00 AM – 6:30 PM',
        'map_embed_url' => '',
        'hero_headline' => 'YOUR BEAUTY. YOUR EXPRESSION.',
        'hero_subheadline' => "Explore Nigeria's curated destination for authentic skincare, body care, hair care, fragrances, cosmetics and makeup — confirm live stock directly on WhatsApp.",
        'hero_image' => '/images/editorial/hero-campaign.jpg',
        'announcements' => [
            'WELCOME TO SAZ BEAUTY BANEX — AUTHENTIC SKINCARE, BODY CARE, COSMETICS & FRAGRANCES',
            '5,000+ VERIFIED BEAUTY PRODUCTS CURATED FOR NIGERIAN SKIN & HAIR NEEDS',
            'FREE PERSONALISED SKINCARE CONSULTATION — MESSAGE OUR SPECIALISTS ON WHATSAPP',
            'BUILD YOUR MULTI-PRODUCT ENQUIRY LIST & CONFIRM AVAILABILITY ON WHATSAPP',
        ],
        'smtp_enabled' => '0',
        'smtp_host' => '',
        'smtp_port' => '587',
        'smtp_encryption' => 'tls',
        'smtp_username' => '',
        'smtp_password' => '',
        'smtp_from_email' => '',
        'smtp_from_name' => 'SAZ BEAUTY BANEX',
        'notification_email' => '',
    ];

    $stmt = db()->query("SELECT setting_key, setting_value FROM site_settings");
    $rows = $stmt->fetchAll();
    foreach ($rows as $r) {
        $k = $r['setting_key'];
        $v = $r['setting_value'];
        if ($k === 'announcements') {
            $decoded = json_decode($v, true);
            $defaults[$k] = is_array($decoded) && count($decoded) > 0 ? $decoded : $defaults[$k];
        } else {
            $defaults[$k] = $v;
        }
    }
    $cached = $defaults;
    return $cached;
}

function update_site_settings(array $partial): array {
    $pdo = db();
    $stmt = $pdo->prepare("
        INSERT INTO site_settings (setting_key, setting_value)
        VALUES (:k, :v)
        ON DUPLICATE KEY UPDATE setting_value = VALUES(setting_value)
    ");
    foreach ($partial as $k => $v) {
        if ($v === null) continue;
        $val = is_array($v) ? json_encode(array_values($v), JSON_UNESCAPED_UNICODE) : (string)$v;
        $stmt->execute([':k' => (string)$k, ':v' => $val]);
    }
    // Reset static cache on next request cleanly
    $rows = $pdo->query("SELECT setting_key, setting_value FROM site_settings")->fetchAll();
    $out = [];
    foreach ($rows as $r) {
        $out[$r['setting_key']] = $r['setting_key'] === 'announcements'
            ? (json_decode($r['setting_value'], true) ?: [])
            : $r['setting_value'];
    }
    return $out;
}

function get_categories_tree(bool $onlyNonEmpty = true): array {
    $sql = "
      SELECT
        c.*,
        pc.slug AS parent_slug,
        pc.name AS parent_name,
        (
          SELECT COUNT(*)
          FROM products p
          WHERE p.is_visible = 1 AND (p.category_id = c.id OR p.subcategory_id = c.id)
        ) AS product_count
      FROM categories c
      LEFT JOIN categories pc ON pc.id = c.parent_id
      ORDER BY c.sort_order ASC, c.name ASC
    ";
    $rows = db()->query($sql)->fetchAll();
    $parents = [];
    $byParent = [];
    foreach ($rows as $r) {
        $r['product_count'] = (int)$r['product_count'];
        if ($r['parent_id'] === null) {
            $parents[] = $r;
        } else {
            if ($onlyNonEmpty && $r['product_count'] <= 0) continue;
            $byParent[(int)$r['parent_id']][] = $r;
        }
    }
    $result = [];
    foreach ($parents as $p) {
        if ($onlyNonEmpty && $p['product_count'] <= 0) continue;
        $p['subcategories'] = $byParent[(int)$p['id']] ?? [];
        $result[] = $p;
    }
    return $result;
}

function get_all_categories_flat(): array {
    $sql = "
      SELECT
        c.*,
        pc.slug AS parent_slug,
        pc.name AS parent_name,
        (
          SELECT COUNT(*)
          FROM products p
          WHERE p.category_id = c.id OR p.subcategory_id = c.id
        ) AS product_count
      FROM categories c
      LEFT JOIN categories pc ON pc.id = c.parent_id
      ORDER BY (c.parent_id IS NOT NULL) ASC, c.sort_order ASC, c.name ASC
    ";
    return db()->query($sql)->fetchAll();
}

function get_category_by_slug(string $slug): ?array {
    $stmt = db()->prepare("
      SELECT
        c.*,
        pc.slug AS parent_slug,
        pc.name AS parent_name,
        (
          SELECT COUNT(*)
          FROM products p
          WHERE p.is_visible = 1 AND (p.category_id = c.id OR p.subcategory_id = c.id)
        ) AS product_count
      FROM categories c
      LEFT JOIN categories pc ON pc.id = c.parent_id
      WHERE c.slug = :slug
      LIMIT 1
    ");
    $stmt->execute([':slug' => $slug]);
    $row = $stmt->fetch();
    if (!$row) return null;

    $subStmt = db()->prepare("
      SELECT
        c.*,
        (SELECT COUNT(*) FROM products p WHERE p.is_visible = 1 AND p.subcategory_id = c.id) AS product_count
      FROM categories c
      WHERE c.parent_id = :pid
      HAVING product_count > 0
      ORDER BY c.sort_order ASC, c.name ASC
    ");
    $subStmt->execute([':pid' => $row['id']]);
    $row['subcategories'] = $subStmt->fetchAll();
    $row['product_count'] = (int)$row['product_count'];
    return $row;
}

function get_brands_with_counts(bool $onlyNonEmpty = true): array {
    $having = $onlyNonEmpty ? 'HAVING product_count > 0' : '';
    $visibleCond = $onlyNonEmpty ? 'AND p.is_visible = 1' : '';
    $sql = "
      SELECT
        b.id, b.slug, b.name, b.logo_url, b.description, b.is_featured,
        COUNT(p.id) AS product_count,
        GROUP_CONCAT(DISTINCT c.name ORDER BY c.name ASC SEPARATOR ',') AS cat_names
      FROM brands b
      LEFT JOIN products p ON p.brand_id = b.id {$visibleCond}
      LEFT JOIN categories c ON c.id = p.category_id
      GROUP BY b.id, b.slug, b.name, b.logo_url, b.description, b.is_featured
      {$having}
      ORDER BY b.is_featured DESC, product_count DESC, b.name ASC
    ";
    $rows = db()->query($sql)->fetchAll();
    foreach ($rows as &$r) {
        $r['product_count'] = (int)$r['product_count'];
        $r['categories'] = !empty($r['cat_names']) ? explode(',', (string)$r['cat_names']) : [];
        unset($r['cat_names']);
    }
    return $rows;
}

function get_brand_by_slug(string $slug): ?array {
    $stmt = db()->prepare("
      SELECT
        b.id, b.slug, b.name, b.logo_url, b.description, b.is_featured,
        COUNT(p.id) AS product_count,
        GROUP_CONCAT(DISTINCT c.name ORDER BY c.name ASC SEPARATOR ',') AS cat_names
      FROM brands b
      LEFT JOIN products p ON p.brand_id = b.id AND p.is_visible = 1
      LEFT JOIN categories c ON c.id = p.category_id
      WHERE b.slug = :slug
      GROUP BY b.id, b.slug, b.name, b.logo_url, b.description, b.is_featured
      LIMIT 1
    ");
    $stmt->execute([':slug' => $slug]);
    $row = $stmt->fetch();
    if (!$row) return null;
    $row['product_count'] = (int)$row['product_count'];
    $row['categories'] = !empty($row['cat_names']) ? explode(',', (string)$row['cat_names']) : [];
    unset($row['cat_names']);
    return $row;
}

function build_mysql_fulltext_query(string $raw): string {
    $clean = preg_replace('/[^a-zA-Z0-9\s-]/', ' ', trim($raw)) ?? '';
    $tokens = array_values(array_filter(preg_split('/\s+/', $clean) ?: [], static fn($t) => strlen($t) >= 3));
    if (empty($tokens)) return '';
    return implode(' ', array_map(static fn($t) => '+' . $t . '*', array_slice($tokens, 0, 6)));
}

function query_products(array $input = []): array {
    $pdo = db();
    $page = max(1, (int)($input['page'] ?? 1));
    $pageSize = min(100, max(1, (int)($input['pageSize'] ?? 24)));
    $offset = ($page - 1) * $pageSize;
    $includeHidden = !empty($input['includeHidden']);

    $where = [];
    $params = [];

    if (!$includeHidden) {
        $where[] = 'p.is_visible = 1';
    }

    $q = trim((string)($input['q'] ?? ''));
    if ($q !== '') {
        $ft = build_mysql_fulltext_query($q);
        if ($ft !== '') {
            $where[] = '(MATCH(p.name, p.product_type, p.short_description, p.search_keywords, p.sku) AGAINST(:qft IN BOOLEAN MODE) OR b.name LIKE :qlike_b OR p.name LIKE :qlike_n)';
            $params[':qft'] = $ft;
            $params[':qlike_b'] = '%' . $q . '%';
            $params[':qlike_n'] = '%' . $q . '%';
        } else {
            $where[] = '(p.name LIKE :qlike1 OR b.name LIKE :qlike2 OR p.product_type LIKE :qlike3 OR p.sku LIKE :qlike4)';
            $like = '%' . $q . '%';
            $params[':qlike1'] = $like;
            $params[':qlike2'] = $like;
            $params[':qlike3'] = $like;
            $params[':qlike4'] = $like;
        }
    }

    if (!empty($input['category'])) {
        $where[] = '(c.slug = :cat1 OR sc.slug = :cat2)';
        $params[':cat1'] = $input['category'];
        $params[':cat2'] = $input['category'];
    }
    if (!empty($input['excludeCategory'])) {
        $where[] = 'c.slug != :excat';
        $params[':excat'] = $input['excludeCategory'];
    }
    if (!empty($input['subcategory'])) {
        $where[] = 'sc.slug = :subcat';
        $params[':subcat'] = $input['subcategory'];
    }
    if (!empty($input['brand'])) {
        $where[] = 'b.slug = :brand';
        $params[':brand'] = $input['brand'];
    }
    if (!empty($input['productType'])) {
        $where[] = 'p.product_type = :ptype';
        $params[':ptype'] = $input['productType'];
    }
    if (!empty($input['skinType'])) {
        $where[] = 'p.skin_type LIKE :stype';
        $params[':stype'] = '%' . $input['skinType'] . '%';
    }
    if (!empty($input['skinConcern'])) {
        $where[] = 'p.skin_concern LIKE :sconc';
        $params[':sconc'] = '%' . $input['skinConcern'] . '%';
    }
    if (!empty($input['stockStatus']) && $input['stockStatus'] !== 'all') {
        $where[] = 'p.stock_status = :sstatus';
        $params[':sstatus'] = $input['stockStatus'];
    }
    if (!empty($input['hasShades'])) {
        $where[] = "p.shades IS NOT NULL AND JSON_LENGTH(p.shades) > 0";
    }
    if (!empty($input['featured'])) {
        $where[] = 'p.is_featured = 1';
    }
    if (!empty($input['newArrivals'])) {
        $where[] = 'p.is_new_arrival = 1';
    }
    if (($input['imageStatus'] ?? '') === 'verified') {
        $where[] = "p.image_verified = 1 AND p.main_image != ''";
    } elseif (($input['imageStatus'] ?? '') === 'flagged') {
        $where[] = "(p.image_verified = 0 OR p.main_image = '')";
    }
    if (($input['infoStatus'] ?? '') === 'verified') {
        $where[] = 'p.info_verified = 1';
    } elseif (($input['infoStatus'] ?? '') === 'unverified') {
        $where[] = 'p.info_verified = 0';
    }

    $whereSql = count($where) > 0 ? 'WHERE ' . implode(' AND ', $where) : '';

    $sort = (string)($input['sort'] ?? 'featured');
    $orderSql = match ($sort) {
        'newest' => "ORDER BY p.is_new_arrival DESC, (CASE WHEN c.slug = 'makeup' THEN 1 ELSE 0 END) ASC, p.created_at DESC, p.id DESC",
        'trending' => 'ORDER BY p.search_interest_score DESC, p.retail_visibility_score DESC, p.id DESC',
        'most_requested' => 'ORDER BY p.enquiry_count DESC, p.add_to_list_count DESC, p.view_count DESC, p.id DESC',
        'name_asc' => 'ORDER BY p.name ASC',
        'name_desc' => 'ORDER BY p.name DESC',
        'brand_asc' => 'ORDER BY b.name ASC, p.name ASC',
        default => "ORDER BY (CASE WHEN c.slug = 'makeup' THEN 1 ELSE 0 END) ASC, p.is_featured DESC, p.search_interest_score DESC, p.id DESC",
    };

    $countStmt = $pdo->prepare("
      SELECT COUNT(*) AS total
      FROM products p
      JOIN brands b ON b.id = p.brand_id
      JOIN categories c ON c.id = p.category_id
      LEFT JOIN categories sc ON sc.id = p.subcategory_id
      {$whereSql}
    ");
    $countStmt->execute($params);
    $total = (int)($countStmt->fetch()['total'] ?? 0);

    $listStmt = $pdo->prepare("
      " . PRODUCT_BASE_SELECT . "
      {$whereSql}
      {$orderSql}
      LIMIT :lim OFFSET :off
    ");
    foreach ($params as $k => $v) {
        $listStmt->bindValue($k, $v);
    }
    $listStmt->bindValue(':lim', $pageSize, PDO::PARAM_INT);
    $listStmt->bindValue(':off', $offset, PDO::PARAM_INT);
    $listStmt->execute();
    $items = array_map('hydrate_product', $listStmt->fetchAll());

    // Scoped facets
    $includeFacets = ($input['facets'] ?? true) !== false;
    $facets = [];
    if ($includeFacets) {
        $fWhere = $includeHidden ? [] : ['p.is_visible = 1'];
        $fParams = [];
        if (!empty($input['category'])) {
            $fWhere[] = '(c.slug = :fc1 OR sc.slug = :fc2)';
            $fParams[':fc1'] = $input['category'];
            $fParams[':fc2'] = $input['category'];
        }
        if (!empty($input['brand'])) {
            $fWhere[] = 'b.slug = :fb1';
            $fParams[':fb1'] = $input['brand'];
        }
        $fWhereSql = count($fWhere) > 0 ? 'WHERE ' . implode(' AND ', $fWhere) : '';

        // Brand facets
        $bWhere = $includeHidden ? [] : ['p.is_visible = 1'];
        $bParams = [];
        if (!empty($input['category'])) {
            $bWhere[] = '(c.slug = :bc1 OR sc.slug = :bc2)';
            $bParams[':bc1'] = $input['category'];
            $bParams[':bc2'] = $input['category'];
        }
        $bWhereSql = count($bWhere) > 0 ? 'WHERE ' . implode(' AND ', $bWhere) : '';
        $bStmt = $pdo->prepare("
          SELECT b.slug, b.name, COUNT(p.id) AS count
          FROM products p
          JOIN brands b ON b.id = p.brand_id
          JOIN categories c ON c.id = p.category_id
          LEFT JOIN categories sc ON sc.id = p.subcategory_id
          {$bWhereSql}
          GROUP BY b.id, b.slug, b.name
          HAVING count > 0
          ORDER BY count DESC, b.name ASC
          LIMIT 60
        ");
        $bStmt->execute($bParams);

        // Category facets
        $cWhere = $includeHidden ? [] : ['p.is_visible = 1'];
        $cParams = [];
        if (!empty($input['brand'])) {
            $cWhere[] = 'b.slug = :cb1';
            $cParams[':cb1'] = $input['brand'];
        }
        $cWhereSql = count($cWhere) > 0 ? 'WHERE ' . implode(' AND ', $cWhere) : '';
        $cStmt = $pdo->prepare("
          SELECT c.slug, c.name, COUNT(p.id) AS count
          FROM products p
          JOIN brands b ON b.id = p.brand_id
          JOIN categories c ON c.id = p.category_id
          {$cWhereSql}
          GROUP BY c.id, c.slug, c.name, c.sort_order
          HAVING count > 0
          ORDER BY c.sort_order ASC, c.name ASC
        ");
        $cStmt->execute($cParams);

        // Product type facets
        $tWhereSql = $fWhereSql !== '' ? "{$fWhereSql} AND p.product_type != ''" : "WHERE p.product_type != ''";
        $tStmt = $pdo->prepare("
          SELECT p.product_type AS name, COUNT(p.id) AS count
          FROM products p
          JOIN brands b ON b.id = p.brand_id
          JOIN categories c ON c.id = p.category_id
          LEFT JOIN categories sc ON sc.id = p.subcategory_id
          {$tWhereSql}
          GROUP BY p.product_type
          HAVING count > 0
          ORDER BY count DESC, p.product_type ASC
          LIMIT 30
        ");
        $tStmt->execute($fParams);

        // Stock status facets
        $sStmt = $pdo->prepare("
          SELECT p.stock_status AS status, COUNT(p.id) AS count
          FROM products p
          JOIN brands b ON b.id = p.brand_id
          JOIN categories c ON c.id = p.category_id
          LEFT JOIN categories sc ON sc.id = p.subcategory_id
          {$fWhereSql}
          GROUP BY p.stock_status
        ");
        $sStmt->execute($fParams);
        $stockStatuses = array_map(static fn($r) => [
            'status' => $r['status'],
            'label' => format_stock_label($r['status']),
            'count' => (int)$r['count'],
        ], $sStmt->fetchAll());

        // Skin types & concerns
        $stRows = $pdo->query("SELECT DISTINCT skin_type FROM products WHERE is_visible = 1 AND skin_type != '' LIMIT 200")->fetchAll();
        $skinTypes = [];
        foreach ($stRows as $sr) {
            foreach (explode(',', $sr['skin_type']) as $part) {
                $part = trim($part);
                if ($part !== '') $skinTypes[$part] = true;
            }
        }
        $skinTypes = array_keys($skinTypes);
        sort($skinTypes);

        $scRows = $pdo->query("SELECT DISTINCT skin_concern FROM products WHERE is_visible = 1 AND skin_concern != '' LIMIT 200")->fetchAll();
        $skinConcerns = [];
        foreach ($scRows as $cr) {
            foreach (explode(',', $cr['skin_concern']) as $part) {
                $part = trim($part);
                if ($part !== '') $skinConcerns[$part] = true;
            }
        }
        $skinConcerns = array_keys($skinConcerns);
        sort($skinConcerns);

        $facets = [
            'brands' => $bStmt->fetchAll(),
            'categories' => $cStmt->fetchAll(),
            'productTypes' => $tStmt->fetchAll(),
            'stockStatuses' => $stockStatuses,
            'skinTypes' => $skinTypes,
            'skinConcerns' => $skinConcerns,
        ];
    }

    return [
        'items' => $items,
        'total' => $total,
        'page' => $page,
        'pageSize' => $pageSize,
        'totalPages' => max(1, (int)ceil($total / $pageSize)),
        'facets' => $facets,
    ];
}

function get_search_suggestions(string $query): array {
    $q = trim($query);
    if (strlen($q) < 2) {
        return ['products' => [], 'brands' => [], 'categories' => []];
    }
    $pdo = db();
    $like = '%' . $q . '%';
    $ft = build_mysql_fulltext_query($q);

    if ($ft !== '') {
        $pStmt = $pdo->prepare(
            PRODUCT_BASE_SELECT . "
            WHERE p.is_visible = 1
              AND (MATCH(p.name, p.product_type, p.short_description, p.search_keywords, p.sku) AGAINST(:qft IN BOOLEAN MODE)
                   OR b.name LIKE :lb OR p.name LIKE :ln)
            ORDER BY (CASE WHEN c.slug = 'makeup' THEN 1 ELSE 0 END) ASC, p.is_featured DESC, p.search_interest_score DESC
            LIMIT 6
        "
        );
        $pStmt->execute([':qft' => $ft, ':lb' => $like, ':ln' => $like]);
    } else {
        $pStmt = $pdo->prepare(
            PRODUCT_BASE_SELECT . "
            WHERE p.is_visible = 1 AND (p.name LIKE :l1 OR b.name LIKE :l2 OR p.product_type LIKE :l3)
            ORDER BY (CASE WHEN c.slug = 'makeup' THEN 1 ELSE 0 END) ASC, p.is_featured DESC
            LIMIT 6
        "
        );
        $pStmt->execute([':l1' => $like, ':l2' => $like, ':l3' => $like]);
    }

    $bStmt = $pdo->prepare("
      SELECT b.slug, b.name, COUNT(p.id) AS product_count
      FROM brands b
      JOIN products p ON p.brand_id = b.id AND p.is_visible = 1
      WHERE b.name LIKE :l
      GROUP BY b.id, b.slug, b.name
      HAVING product_count > 0
      ORDER BY product_count DESC
      LIMIT 4
    ");
    $bStmt->execute([':l' => $like]);

    $cStmt = $pdo->prepare("
      SELECT c.slug, c.name,
        (SELECT COUNT(*) FROM products p WHERE p.is_visible = 1 AND (p.category_id = c.id OR p.subcategory_id = c.id)) AS product_count
      FROM categories c
      WHERE c.name LIKE :l
      HAVING product_count > 0
      ORDER BY product_count DESC
      LIMIT 4
    ");
    $cStmt->execute([':l' => $like]);

    return [
        'products' => array_map('hydrate_product', $pStmt->fetchAll()),
        'brands' => $bStmt->fetchAll(),
        'categories' => $cStmt->fetchAll(),
    ];
}

function get_product_by_slug(string $slug): ?array {
    $stmt = db()->prepare(PRODUCT_BASE_SELECT . " WHERE p.slug = :slug AND p.is_visible = 1 LIMIT 1");
    $stmt->execute([':slug' => $slug]);
    $row = $stmt->fetch();
    return $row ? hydrate_product($row) : null;
}

function get_product_by_id(int $id): ?array {
    $stmt = db()->prepare(PRODUCT_BASE_SELECT . " WHERE p.id = :id LIMIT 1");
    $stmt->execute([':id' => $id]);
    $row = $stmt->fetch();
    return $row ? hydrate_product($row) : null;
}

function get_related_products(array $product, int $limit = 4): array {
    $stmt = db()->prepare(
        PRODUCT_BASE_SELECT . "
        WHERE p.is_visible = 1 AND p.id != :id AND (p.subcategory_id = :sub OR p.category_id = :cat)
        ORDER BY (CASE WHEN p.subcategory_id = :sub2 THEN 2 ELSE 1 END) DESC, p.is_featured DESC, p.search_interest_score DESC
        LIMIT :lim
    "
    );
    $subId = $product['subcategory_id'] ? (int)$product['subcategory_id'] : -1;
    $stmt->bindValue(':id', (int)$product['id'], PDO::PARAM_INT);
    $stmt->bindValue(':sub', $subId, PDO::PARAM_INT);
    $stmt->bindValue(':sub2', $subId, PDO::PARAM_INT);
    $stmt->bindValue(':cat', (int)$product['category_id'], PDO::PARAM_INT);
    $stmt->bindValue(':lim', $limit, PDO::PARAM_INT);
    $stmt->execute();
    return array_map('hydrate_product', $stmt->fetchAll());
}

function get_more_from_brand(array $product, int $limit = 4): array {
    $stmt = db()->prepare(
        PRODUCT_BASE_SELECT . "
        WHERE p.is_visible = 1 AND p.brand_id = :bid AND p.id != :id
        ORDER BY p.is_featured DESC, p.search_interest_score DESC
        LIMIT :lim
    "
    );
    $stmt->bindValue(':bid', (int)$product['brand_id'], PDO::PARAM_INT);
    $stmt->bindValue(':id', (int)$product['id'], PDO::PARAM_INT);
    $stmt->bindValue(':lim', $limit, PDO::PARAM_INT);
    $stmt->execute();
    return array_map('hydrate_product', $stmt->fetchAll());
}

function get_bundles_with_products(): array {
    $pdo = db();
    $rows = $pdo->query("SELECT * FROM bundles ORDER BY sort_order ASC, id ASC")->fetchAll();
    foreach ($rows as &$b) {
        $ids = json_decode((string)($b['product_ids'] ?? '[]'), true) ?: [];
        $ids = array_values(array_filter(array_map('intval', $ids), static fn($n) => $n > 0));
        $b['product_ids'] = $ids;
        $b['products'] = [];
        if (count($ids) > 0) {
            $placeholders = implode(',', array_fill(0, count($ids), '?'));
            $pStmt = $pdo->prepare(PRODUCT_BASE_SELECT . " WHERE p.is_visible = 1 AND p.id IN ({$placeholders})");
            $pStmt->execute($ids);
            $byId = [];
            foreach ($pStmt->fetchAll() as $pr) {
                $byId[(int)$pr['id']] = hydrate_product($pr);
            }
            foreach ($ids as $id) {
                if (isset($byId[$id])) $b['products'][] = $byId[$id];
            }
        }
    }
    return $rows;
}

function get_catalogue_stats(): array {
    $pdo = db();
    $row = $pdo->query("
      SELECT
        COUNT(*) AS totalProducts,
        SUM(CASE WHEN image_verified = 1 AND main_image != '' THEN 1 ELSE 0 END) AS verifiedImages,
        SUM(CASE WHEN image_verified = 0 OR main_image = '' THEN 1 ELSE 0 END) AS flaggedImages,
        SUM(CASE WHEN info_verified = 0 THEN 1 ELSE 0 END) AS awaitingInfoVerification,
        SUM(CASE WHEN stock_status = 'confirmed_available' THEN 1 ELSE 0 END) AS confirmedAvailable,
        SUM(CASE WHEN stock_status = 'confirmation_required' THEN 1 ELSE 0 END) AS confirmationRequired,
        SUM(CASE WHEN stock_status = 'restocking_needed' OR restock_flag = 1 THEN 1 ELSE 0 END) AS restockingNeeded,
        SUM(CASE WHEN stock_status = 'discontinued' THEN 1 ELSE 0 END) AS discontinued,
        COUNT(DISTINCT brand_id) AS totalBrands
      FROM products
    ")->fetch();

    $byCategory = $pdo->query("
      SELECT c.slug, c.name, COUNT(p.id) AS count
      FROM categories c
      LEFT JOIN products p ON p.category_id = c.id
      WHERE c.parent_id IS NULL
      GROUP BY c.id, c.slug, c.name, c.sort_order
      ORDER BY c.sort_order ASC
    ")->fetchAll();

    $topBrands = $pdo->query("
      SELECT b.slug, b.name, COUNT(p.id) AS count
      FROM brands b
      JOIN products p ON p.brand_id = b.id
      GROUP BY b.id, b.slug, b.name
      ORDER BY count DESC
      LIMIT 15
    ")->fetchAll();

    return [
        'totalProducts' => (int)($row['totalProducts'] ?? 0),
        'verifiedImages' => (int)($row['verifiedImages'] ?? 0),
        'flaggedImages' => (int)($row['flaggedImages'] ?? 0),
        'awaitingInfoVerification' => (int)($row['awaitingInfoVerification'] ?? 0),
        'confirmedAvailable' => (int)($row['confirmedAvailable'] ?? 0),
        'confirmationRequired' => (int)($row['confirmationRequired'] ?? 0),
        'restockingNeeded' => (int)($row['restockingNeeded'] ?? 0),
        'discontinued' => (int)($row['discontinued'] ?? 0),
        'totalBrands' => (int)($row['totalBrands'] ?? 0),
        'totalCategories' => (int)$pdo->query("SELECT COUNT(*) FROM categories")->fetchColumn(),
        'totalBundles' => (int)$pdo->query("SELECT COUNT(*) FROM bundles")->fetchColumn(),
        'totalConsultations' => (int)$pdo->query("SELECT COUNT(*) FROM consultation_requests")->fetchColumn(),
        'totalContacts' => (int)$pdo->query("SELECT COUNT(*) FROM contact_messages")->fetchColumn(),
        'pendingDiscoveries' => (int)$pdo->query("SELECT COUNT(*) FROM discovery_candidates WHERE status = 'pending_review'")->fetchColumn(),
        'byCategory' => $byCategory,
        'topBrands' => $topBrands,
    ];
}

// ---------- ANONYMOUS ANALYTICS ----------

function record_search_event(string $query, int $resultsCount, string $catFilter = '', string $brandFilter = ''): void {
    $q = substr(trim($query), 0, 140);
    if (strlen($q) < 2) return;
    $norm = strtolower(preg_replace('/\s+/', ' ', $q) ?? $q);
    $stmt = db()->prepare("
      INSERT INTO search_analytics (query_text, normalized_query, results_count, category_filter, brand_filter)
      VALUES (:q, :nq, :rc, :cf, :bf)
    ");
    $stmt->execute([
        ':q' => $q,
        ':nq' => $norm,
        ':rc' => max(0, $resultsCount),
        ':cf' => substr($catFilter, 0, 80),
        ':bf' => substr($brandFilter, 0, 80),
    ]);
}

function record_product_event(string $eventType, ?int $productId = null, string $categorySlug = '', string $brandSlug = ''): void {
    $allowed = ['view', 'whatsapp_enquiry', 'add_to_list', 'category_view', 'brand_view'];
    if (!in_array($eventType, $allowed, true)) return;
    $pdo = db();
    $stmt = $pdo->prepare("
      INSERT INTO product_events (event_type, product_id, category_slug, brand_slug)
      VALUES (:et, :pid, :cs, :bs)
    ");
    $stmt->execute([
        ':et' => $eventType,
        ':pid' => $productId ?: null,
        ':cs' => substr($categorySlug, 0, 90),
        ':bs' => substr($brandSlug, 0, 90),
    ]);

    if ($productId && $productId > 0) {
        if ($eventType === 'view') {
            $pdo->prepare("UPDATE products SET view_count = view_count + 1 WHERE id = ?")->execute([$productId]);
        } elseif ($eventType === 'add_to_list') {
            $pdo->prepare("UPDATE products SET add_to_list_count = add_to_list_count + 1 WHERE id = ?")->execute([$productId]);
        } elseif ($eventType === 'whatsapp_enquiry') {
            $pdo->prepare("UPDATE products SET enquiry_count = enquiry_count + 1 WHERE id = ?")->execute([$productId]);
        }
    }
}

function get_customer_analytics_report(): array {
    $pdo = db();
    return [
        'totalSearches' => (int)$pdo->query("SELECT COUNT(*) FROM search_analytics")->fetchColumn(),
        'whatsappEnquiriesTotal' => (int)$pdo->query("SELECT COUNT(*) FROM product_events WHERE event_type = 'whatsapp_enquiry'")->fetchColumn(),
        'listAdditionsTotal' => (int)$pdo->query("SELECT COUNT(*) FROM product_events WHERE event_type = 'add_to_list'")->fetchColumn(),
        'topSearches' => $pdo->query("
          SELECT normalized_query AS term, COUNT(*) AS searches, ROUND(AVG(results_count)) AS avg_results, MAX(created_at) AS last_searched
          FROM search_analytics GROUP BY normalized_query ORDER BY searches DESC, last_searched DESC LIMIT 25
        ")->fetchAll(),
        'failedSearches' => $pdo->query("
          SELECT normalized_query AS term, COUNT(*) AS searches, MAX(created_at) AS last_searched
          FROM search_analytics WHERE results_count = 0 GROUP BY normalized_query ORDER BY searches DESC, last_searched DESC LIMIT 25
        ")->fetchAll(),
        'mostViewedProducts' => array_map('hydrate_product', $pdo->query(PRODUCT_BASE_SELECT . " WHERE p.view_count > 0 ORDER BY p.view_count DESC LIMIT 15")->fetchAll()),
        'mostRequestedProducts' => array_map('hydrate_product', $pdo->query(PRODUCT_BASE_SELECT . " WHERE (p.enquiry_count > 0 OR p.add_to_list_count > 0) ORDER BY (p.enquiry_count * 2 + p.add_to_list_count) DESC LIMIT 15")->fetchAll()),
        'popularCategories' => $pdo->query("SELECT category_slug AS slug, COUNT(*) AS views FROM product_events WHERE event_type = 'category_view' AND category_slug != '' GROUP BY category_slug ORDER BY views DESC LIMIT 12")->fetchAll(),
        'popularBrands' => $pdo->query("SELECT brand_slug AS slug, COUNT(*) AS views FROM product_events WHERE event_type = 'brand_view' AND brand_slug != '' GROUP BY brand_slug ORDER BY views DESC LIMIT 12")->fetchAll(),
    ];
}

function get_demand_intelligence_report(): array {
    $pdo = db();
    return [
        'trendingMarketProducts' => array_map('hydrate_product', $pdo->query(PRODUCT_BASE_SELECT . " WHERE p.trend_direction IN ('rising','new') ORDER BY p.search_interest_score DESC, p.retail_visibility_score DESC LIMIT 15")->fetchAll()),
        'increasingCustomerDemand' => array_map('hydrate_product', $pdo->query(PRODUCT_BASE_SELECT . " WHERE (p.enquiry_count > 0 OR p.add_to_list_count > 0 OR p.view_count > 0) ORDER BY (p.enquiry_count * 5 + p.add_to_list_count * 3 + p.view_count) DESC LIMIT 15")->fetchAll()),
        'needingStockConfirmation' => array_map('hydrate_product', $pdo->query(PRODUCT_BASE_SELECT . " WHERE p.stock_status = 'confirmation_required' ORDER BY (p.enquiry_count * 5 + p.search_interest_score) DESC LIMIT 15")->fetchAll()),
        'risingCategories' => $pdo->query("
          SELECT c.slug, c.name, COUNT(p.id) AS product_count, ROUND(AVG(p.search_interest_score), 1) AS avg_interest, SUM(p.enquiry_count) AS total_enquiries
          FROM categories c JOIN products p ON p.category_id = c.id
          WHERE c.parent_id IS NULL GROUP BY c.id, c.slug, c.name ORDER BY avg_interest DESC
        ")->fetchAll(),
        'growingBrands' => $pdo->query("
          SELECT b.slug, b.name, COUNT(p.id) AS product_count, ROUND(AVG(p.search_interest_score), 1) AS avg_interest, SUM(p.enquiry_count) AS total_enquiries
          FROM brands b JOIN products p ON p.brand_id = b.id
          GROUP BY b.id, b.slug, b.name HAVING product_count >= 3 ORDER BY avg_interest DESC, product_count DESC LIMIT 15
        ")->fetchAll(),
    ];
}

function get_duplicate_alerts(): array {
    $pdo = db();
    $dupSkus = $pdo->query("
      SELECT sku, COUNT(*) AS count, GROUP_CONCAT(name SEPARATOR ' | ') AS names
      FROM products WHERE sku != '' GROUP BY sku HAVING count > 1 LIMIT 25
    ")->fetchAll();
    $dupNames = $pdo->query("
      SELECT b.name AS brand_name, LOWER(TRIM(p.name)) AS norm_name, COUNT(*) AS count
      FROM products p JOIN brands b ON b.id = p.brand_id
      GROUP BY p.brand_id, b.name, LOWER(TRIM(p.name)) HAVING count > 1 LIMIT 25
    ")->fetchAll();
    return ['dupSkus' => $dupSkus, 'dupNames' => $dupNames, 'totalAlerts' => count($dupSkus) + count($dupNames)];
}

// ---------- MARKET TRENDS & DISCOVERY WORKFLOW ----------

function list_market_trends(): array {
    return db()->query("SELECT * FROM market_trends ORDER BY search_interest DESC, researched_at DESC")->fetchAll();
}

function save_market_trend(array $in): void {
    $stmt = db()->prepare("
      INSERT INTO market_trends (keyword, category_slug, region, search_interest, trend_direction, source, notes)
      VALUES (:kw, :cat, :reg, :si, :td, :src, :notes)
      ON DUPLICATE KEY UPDATE
        search_interest = VALUES(search_interest),
        trend_direction = VALUES(trend_direction),
        source = VALUES(source),
        notes = VALUES(notes),
        researched_at = CURRENT_TIMESTAMP
    ");
    $stmt->execute([
        ':kw' => trim((string)$in['keyword']),
        ':cat' => (string)($in['category_slug'] ?? 'skincare'),
        ':reg' => (string)($in['region'] ?? 'Nigeria'),
        ':si' => min(100, max(0, (float)($in['search_interest'] ?? 80))),
        ':td' => in_array($in['trend_direction'] ?? '', ['rising','steady','declining','new'], true) ? $in['trend_direction'] : 'rising',
        ':src' => trim((string)($in['source'] ?? 'Google Search Nigeria')),
        ':notes' => trim((string)($in['notes'] ?? '')),
    ]);
}

function list_discovery_candidates(): array {
    return db()->query("
      SELECT * FROM discovery_candidates
      ORDER BY (CASE status WHEN 'pending_review' THEN 0 WHEN 'duplicate' THEN 1 ELSE 2 END) ASC, search_interest_score DESC, id DESC
    ")->fetchAll();
}

function add_discovery_candidate(array $in): int {
    $pdo = db();
    $dupStmt = $pdo->prepare("
      SELECT p.id FROM products p JOIN brands b ON b.id = p.brand_id
      WHERE LOWER(b.name) = LOWER(:b) AND LOWER(p.name) = LOWER(:n) LIMIT 1
    ");
    $dupStmt->execute([':b' => trim((string)$in['brand_name']), ':n' => trim((string)$in['name'])]);
    $dupId = $dupStmt->fetchColumn() ?: null;

    $stmt = $pdo->prepare("
      INSERT INTO discovery_candidates (
        name, brand_name, category_slug, subcategory_slug, product_type, size_volume,
        main_image, description, ingredients, source_name, source_url,
        search_interest_score, trend_direction, retail_visibility_score, status, duplicate_of_product_id
      ) VALUES (:n, :b, :c, :sc, :pt, :sv, :img, :d, :ing, :sn, :su, :si, :td, :rv, :st, :dup)
    ");
    $stmt->execute([
        ':n' => trim((string)$in['name']),
        ':b' => trim((string)$in['brand_name']),
        ':c' => (string)($in['category_slug'] ?? 'skincare'),
        ':sc' => (string)($in['subcategory_slug'] ?? ''),
        ':pt' => trim((string)($in['product_type'] ?? '')),
        ':sv' => trim((string)($in['size_volume'] ?? '')),
        ':img' => trim((string)($in['main_image'] ?? '')),
        ':d' => trim((string)($in['description'] ?? '')),
        ':ing' => trim((string)($in['ingredients'] ?? '')),
        ':sn' => trim((string)($in['source_name'] ?? 'Nigerian Retail Research')),
        ':su' => trim((string)($in['source_url'] ?? '')),
        ':si' => (float)($in['search_interest_score'] ?? 80),
        ':td' => in_array($in['trend_direction'] ?? '', ['rising','steady','declining','new'], true) ? $in['trend_direction'] : 'rising',
        ':rv' => (float)($in['retail_visibility_score'] ?? 75),
        ':st' => $dupId ? 'duplicate' : 'pending_review',
        ':dup' => $dupId,
    ]);
    return (int)$pdo->lastInsertId();
}

// ---------- ADMIN CRUD: PRODUCTS, BRANDS, CATEGORIES, STOCK, ENQUIRIES ----------

function ensure_brand_id(string $brandName): int {
    $pdo = db();
    $clean = trim($brandName);
    $stmt = $pdo->prepare("SELECT id FROM brands WHERE LOWER(name) = LOWER(?) LIMIT 1");
    $stmt->execute([$clean]);
    $id = $stmt->fetchColumn();
    if ($id) return (int)$id;

    $base = slugify($clean) ?: 'brand';
    $slug = $base;
    $i = 2;
    $check = $pdo->prepare("SELECT id FROM brands WHERE slug = ?");
    while (true) {
        $check->execute([$slug]);
        if (!$check->fetchColumn()) break;
        $slug = $base . '-' . $i++;
    }
    $pdo->prepare("INSERT INTO brands (slug, name, logo_url, description, is_featured) VALUES (?, ?, '', '', 0)")
        ->execute([$slug, $clean]);
    return (int)$pdo->lastInsertId();
}

function resolve_category_id(string $slugOrName): int {
    $pdo = db();
    $clean = trim($slugOrName);
    $stmt = $pdo->prepare("SELECT id FROM categories WHERE slug = ? OR LOWER(name) = LOWER(?) LIMIT 1");
    $stmt->execute([$clean, $clean]);
    $id = $stmt->fetchColumn();
    if ($id) return (int)$id;
    return (int)$pdo->query("SELECT id FROM categories WHERE parent_id IS NULL ORDER BY sort_order ASC LIMIT 1")->fetchColumn();
}

function create_product(array $in): array {
    $pdo = db();
    $brandId = ensure_brand_id((string)$in['brand_name']);
    $catId = resolve_category_id((string)($in['category_slug'] ?? 'skincare'));
    $subId = null;
    if (!empty($in['subcategory_slug'])) {
        $sStmt = $pdo->prepare("SELECT id FROM categories WHERE slug = ? OR LOWER(name) = LOWER(?) LIMIT 1");
        $sStmt->execute([trim((string)$in['subcategory_slug']), trim((string)$in['subcategory_slug'])]);
        $foundSub = $sStmt->fetchColumn();
        if ($foundSub) $subId = (int)$foundSub;
    }

    $baseSlug = slugify((string)($in['slug'] ?? ($in['brand_name'] . '-' . $in['name']))) ?: ('product-' . time());
    $slug = $baseSlug;
    $i = 2;
    $chk = $pdo->prepare("SELECT id FROM products WHERE slug = ?");
    while (true) {
        $chk->execute([$slug]);
        if (!$chk->fetchColumn()) break;
        $slug = $baseSlug . '-' . $i++;
    }

    $stockStatus = in_array($in['stock_status'] ?? '', ['confirmed_available','confirmation_required','restocking_needed','discontinued'], true)
        ? $in['stock_status']
        : 'confirmation_required';
    $mainImg = trim((string)($in['main_image'] ?? ''));
    $imgVer = $mainImg !== '' ? (int)($in['image_verified'] ?? 1) : 0;
    $now = date('Y-m-d\TH:i:s\Z');
    $kw = trim(($in['brand_name'] ?? '') . ' ' . ($in['product_type'] ?? '') . ' ' . ($in['skin_type'] ?? '') . ' ' . ($in['skin_concern'] ?? ''));

    $stmt = $pdo->prepare("
      INSERT INTO products (
        slug, sku, name, brand_id, category_id, subcategory_id, product_type,
        short_description, description, size_volume, main_image, gallery_images,
        image_verified, info_verified, is_visible, shades, ingredients, usage_instructions,
        skin_type, skin_concern, availability_status, stock_status, supplier_name,
        supplier_contact, last_stock_verified_at, restock_flag, source_name, source_url,
        last_info_verified_at, search_interest_score, trend_direction, retail_visibility_score,
        is_featured, is_new_arrival, search_keywords, tags
      ) VALUES (
        :slug,:sku,:name,:bid,:cid,:scid,:pt,
        :sdesc,:desc,:sv,:img,:gal,
        :iv,:infv,:vis,:shades,:ing,:use,
        :st,:sc,:avail,:ss,:sup,:supc,:lsv,:rf,:sn,:su,
        :liv,:si,:td,:rv,:feat,:newa,:kw,:tags
      )
    ");
    $stmt->execute([
        ':slug' => $slug,
        ':sku' => trim((string)($in['sku'] ?? '')),
        ':name' => trim((string)$in['name']),
        ':bid' => $brandId,
        ':cid' => $catId,
        ':scid' => $subId,
        ':pt' => trim((string)($in['product_type'] ?? '')),
        ':sdesc' => trim((string)($in['short_description'] ?? substr((string)($in['description'] ?? ''), 0, 140))),
        ':desc' => trim((string)($in['description'] ?? '')),
        ':sv' => trim((string)($in['size_volume'] ?? '')),
        ':img' => $mainImg,
        ':gal' => json_encode($in['gallery_images'] ?? []),
        ':iv' => $imgVer,
        ':infv' => (int)($in['info_verified'] ?? 1),
        ':vis' => (int)($in['is_visible'] ?? 1),
        ':shades' => json_encode($in['shades'] ?? []),
        ':ing' => trim((string)($in['ingredients'] ?? '')),
        ':use' => trim((string)($in['usage_instructions'] ?? '')),
        ':st' => trim((string)($in['skin_type'] ?? '')),
        ':sc' => trim((string)($in['skin_concern'] ?? '')),
        ':avail' => format_stock_label($stockStatus),
        ':ss' => $stockStatus,
        ':sup' => trim((string)($in['supplier_name'] ?? '')),
        ':supc' => trim((string)($in['supplier_contact'] ?? '')),
        ':lsv' => $stockStatus === 'confirmed_available' ? $now : '',
        ':rf' => !empty($in['restock_flag']) ? 1 : 0,
        ':sn' => trim((string)($in['source_name'] ?? 'Admin Verified Entry')),
        ':su' => trim((string)($in['source_url'] ?? '')),
        ':liv' => $now,
        ':si' => (float)($in['search_interest_score'] ?? 60),
        ':td' => in_array($in['trend_direction'] ?? '', ['rising','steady','declining','new'], true) ? $in['trend_direction'] : 'steady',
        ':rv' => (float)($in['retail_visibility_score'] ?? 60),
        ':feat' => !empty($in['is_featured']) ? 1 : 0,
        ':newa' => !empty($in['is_new_arrival']) ? 1 : 0,
        ':kw' => $kw,
        ':tags' => json_encode($in['tags'] ?? []),
    ]);
    return get_product_by_id((int)$pdo->lastInsertId()) ?? [];
}

function update_product(int $id, array $in): ?array {
    $current = get_product_by_id($id);
    if (!$current) return null;
    $pdo = db();

    $brandId = !empty($in['brand_name']) ? ensure_brand_id((string)$in['brand_name']) : (int)$current['brand_id'];
    $catId = !empty($in['category_slug']) ? resolve_category_id((string)$in['category_slug']) : (int)$current['category_id'];
    $subId = $current['subcategory_id'];
    if (array_key_exists('subcategory_slug', $in)) {
        if (empty($in['subcategory_slug'])) {
            $subId = null;
        } else {
            $sStmt = $pdo->prepare("SELECT id FROM categories WHERE slug = ? OR LOWER(name) = LOWER(?) LIMIT 1");
            $sStmt->execute([trim((string)$in['subcategory_slug']), trim((string)$in['subcategory_slug'])]);
            $subId = $sStmt->fetchColumn() ?: null;
        }
    }

    $stockStatus = array_key_exists('stock_status', $in) && in_array($in['stock_status'], ['confirmed_available','confirmation_required','restocking_needed','discontinued'], true)
        ? $in['stock_status']
        : $current['stock_status'];
    $mainImg = array_key_exists('main_image', $in) ? trim((string)$in['main_image']) : (string)$current['main_image'];
    $imgVer = $mainImg === '' ? 0 : (int)($in['image_verified'] ?? $current['image_verified']);
    $lsv = ($stockStatus !== $current['stock_status'] || !empty($in['stamp_stock_verified']))
        ? date('Y-m-d\TH:i:s\Z')
        : (string)$current['last_stock_verified_at'];

    $stmt = $pdo->prepare("
      UPDATE products SET
        sku=:sku, name=:name, brand_id=:bid, category_id=:cid, subcategory_id=:scid,
        product_type=:pt, short_description=:sdesc, description=:desc, size_volume=:sv,
        main_image=:img, gallery_images=:gal, image_verified=:iv, info_verified=:infv,
        is_visible=:vis, ingredients=:ing, usage_instructions=:use, skin_type=:st,
        skin_concern=:sc, availability_status=:avail, stock_status=:ss, supplier_name=:sup,
        supplier_contact=:supc, last_stock_verified_at=:lsv, restock_flag=:rf,
        source_name=:sn, source_url=:su, is_featured=:feat, is_new_arrival=:newa
      WHERE id=:id
    ");
    $stmt->execute([
        ':sku' => trim((string)($in['sku'] ?? $current['sku'])),
        ':name' => trim((string)($in['name'] ?? $current['name'])),
        ':bid' => $brandId,
        ':cid' => $catId,
        ':scid' => $subId,
        ':pt' => trim((string)($in['product_type'] ?? $current['product_type'])),
        ':sdesc' => trim((string)($in['short_description'] ?? $current['short_description'])),
        ':desc' => trim((string)($in['description'] ?? $current['description'])),
        ':sv' => trim((string)($in['size_volume'] ?? $current['size_volume'])),
        ':img' => $mainImg,
        ':gal' => json_encode($in['gallery_images'] ?? $current['gallery_images']),
        ':iv' => $imgVer,
        ':infv' => (int)($in['info_verified'] ?? $current['info_verified']),
        ':vis' => (int)($in['is_visible'] ?? $current['is_visible']),
        ':ing' => trim((string)($in['ingredients'] ?? $current['ingredients'])),
        ':use' => trim((string)($in['usage_instructions'] ?? $current['usage_instructions'])),
        ':st' => trim((string)($in['skin_type'] ?? $current['skin_type'])),
        ':sc' => trim((string)($in['skin_concern'] ?? $current['skin_concern'])),
        ':avail' => format_stock_label($stockStatus),
        ':ss' => $stockStatus,
        ':sup' => trim((string)($in['supplier_name'] ?? $current['supplier_name'])),
        ':supc' => trim((string)($in['supplier_contact'] ?? $current['supplier_contact'])),
        ':lsv' => $lsv,
        ':rf' => array_key_exists('restock_flag', $in) ? (!empty($in['restock_flag']) ? 1 : 0) : (int)$current['restock_flag'],
        ':sn' => trim((string)($in['source_name'] ?? $current['source_name'])),
        ':su' => trim((string)($in['source_url'] ?? $current['source_url'])),
        ':feat' => array_key_exists('is_featured', $in) ? (!empty($in['is_featured']) ? 1 : 0) : (int)$current['is_featured'],
        ':newa' => array_key_exists('is_new_arrival', $in) ? (!empty($in['is_new_arrival']) ? 1 : 0) : (int)$current['is_new_arrival'],
        ':id' => $id,
    ]);

    if ($stockStatus !== $current['stock_status']) {
        $pdo->prepare("
          INSERT INTO stock_logs (product_id, previous_status, new_status, supplier_name, changed_by)
          VALUES (?, ?, ?, ?, ?)
        ")->execute([
            $id,
            $current['stock_status'],
            $stockStatus,
            trim((string)($in['supplier_name'] ?? $current['supplier_name'])),
            (string)($_SESSION['saz_admin_username'] ?? 'admin'),
        ]);
    }
    return get_product_by_id($id);
}

function review_discovery_candidate(int $id, string $action, string $notes = ''): array {
    $pdo = db();
    $stmt = $pdo->prepare("SELECT * FROM discovery_candidates WHERE id = ? LIMIT 1");
    $stmt->execute([$id]);
    $cand = $stmt->fetch();
    if (!$cand) return ['ok' => false, 'error' => 'Candidate not found'];

    $now = date('Y-m-d\TH:i:s\Z');
    if ($action === 'reject') {
        $pdo->prepare("UPDATE discovery_candidates SET status='rejected', review_notes=?, reviewed_at=? WHERE id=?")
            ->execute([$notes, $now, $id]);
        return ['ok' => true];
    }

    $created = create_product([
        'name' => $cand['name'],
        'brand_name' => $cand['brand_name'],
        'category_slug' => $cand['category_slug'] ?: 'skincare',
        'subcategory_slug' => $cand['subcategory_slug'] ?: null,
        'product_type' => $cand['product_type'],
        'size_volume' => $cand['size_volume'],
        'main_image' => $cand['main_image'],
        'image_verified' => trim((string)$cand['main_image']) !== '' ? 1 : 0,
        'info_verified' => trim((string)$cand['description']) !== '' ? 1 : 0,
        'description' => $cand['description'],
        'ingredients' => $cand['ingredients'],
        'stock_status' => 'confirmation_required',
        'source_name' => $cand['source_name'],
        'source_url' => $cand['source_url'],
        'search_interest_score' => $cand['search_interest_score'],
        'trend_direction' => $cand['trend_direction'],
        'retail_visibility_score' => $cand['retail_visibility_score'],
        'is_new_arrival' => 1,
    ]);

    $pdo->prepare("UPDATE discovery_candidates SET status='approved', review_notes=?, reviewed_at=? WHERE id=?")
        ->execute([$notes ?: 'Approved into catalogue as Confirmation Required', $now, $id]);
    return ['ok' => true, 'product' => $created];
}

// ---------- ADMIN LOGIN & THROTTLING ----------

function is_login_rate_limited(): bool {
    $stmt = db()->prepare("
      SELECT COUNT(*) FROM admin_login_attempts
      WHERE ip_hash = ? AND attempted_at > (NOW() - INTERVAL 15 MINUTE)
    ");
    $stmt->execute([client_ip_hash()]);
    return (int)$stmt->fetchColumn() >= 8;
}

function record_failed_login(string $username): void {
    db()->prepare("INSERT INTO admin_login_attempts (ip_hash, username) VALUES (?, ?)")
        ->execute([client_ip_hash(), substr($username, 0, 80)]);
}

function clear_failed_logins(): void {
    db()->prepare("DELETE FROM admin_login_attempts WHERE ip_hash = ?")
        ->execute([client_ip_hash()]);
}

function authenticate_admin(string $username, string $password): ?array {
    $ident = trim($username);
    if ($ident === '' || $password === '') return null;
    $stmt = db()->prepare("
      SELECT * FROM admin_users
      WHERE (LOWER(username) = LOWER(?) OR (email != '' AND LOWER(email) = LOWER(?)))
        AND is_active = 1
      LIMIT 1
    ");
    $stmt->execute([$ident, $ident]);
    $user = $stmt->fetch();
    if (!$user || !password_verify($password, (string)$user['password_hash'])) {
        return null;
    }
    db()->prepare("UPDATE admin_users SET last_login_at = ? WHERE id = ?")
        ->execute([date('Y-m-d\TH:i:s\Z'), (int)$user['id']]);
    return $user;
}
