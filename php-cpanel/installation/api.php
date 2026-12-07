<?php
declare(strict_types=1);

require_once dirname(__DIR__) . '/includes/bootstrap.php';

// Strict security lock: once installed.lock exists, installer API refuses all operations.
if (file_exists(SAZ_INSTALL_LOCK)) {
    json_response([
        'ok' => false,
        'locked' => true,
        'error' => 'Installation is already completed and locked. Delete installation/installed.lock manually only if performing an intentional reinstall.',
    ], 403);
}

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    json_response(['ok' => false, 'error' => 'POST required.'], 405);
}

$raw = file_get_contents('php://input') ?: '';
$input = json_decode($raw, true);
if (!is_array($input)) {
    $input = $_POST;
}

if (!verify_csrf((string)($input['csrf_token'] ?? ''))) {
    json_response(['ok' => false, 'error' => 'Session security token expired. Reload the installer page.'], 403);
}

$action = (string)($input['action'] ?? '');

function connect_installer_pdo(array $cfg): PDO {
    $host = trim((string)($cfg['db_host'] ?? 'localhost'));
    $port = (int)($cfg['db_port'] ?? 3306);
    $name = trim((string)($cfg['db_name'] ?? ''));
    $user = trim((string)($cfg['db_user'] ?? ''));
    $pass = (string)($cfg['db_pass'] ?? '');
    if ($name === '' || $user === '') {
        throw new RuntimeException('Database name and username are required.');
    }
    $dsn = "mysql:host={$host};port={$port};dbname={$name};charset=utf8mb4";
    return new PDO($dsn, $user, $pass, [
        PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,
        PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
        PDO::ATTR_EMULATE_PREPARES => false,
    ]);
}

function load_seed_json(): array {
    static $seed = null;
    if ($seed !== null) return $seed;
    $path = SAZ_ROOT . '/database/seed_data.json';
    if (!file_exists($path)) {
        throw new RuntimeException('Missing database/seed_data.json in package.');
    }
    $decoded = json_decode((string)file_get_contents($path), true);
    if (!is_array($decoded)) {
        throw new RuntimeException('Failed to parse database/seed_data.json.');
    }
    $seed = $decoded;
    return $seed;
}

try {
    if ($action === 'check_env') {
        $phpOk = version_compare(PHP_VERSION, '8.2.0', '>=');
        $exts = ['pdo', 'pdo_mysql', 'mbstring', 'json', 'fileinfo', 'gd'];
        $extStatus = [];
        $allExtOk = true;
        foreach ($exts as $ext) {
            $loaded = extension_loaded($ext);
            $extStatus[] = ['name' => $ext, 'ok' => $loaded];
            if (!$loaded) $allExtOk = false;
        }
        $dirs = [
            'config' => SAZ_ROOT . '/config',
            'uploads' => SAZ_ROOT . '/uploads',
            'uploads/products' => SAZ_ROOT . '/uploads/products',
            'uploads/brands' => SAZ_ROOT . '/uploads/brands',
            'uploads/banners' => SAZ_ROOT . '/uploads/banners',
            'installation' => SAZ_ROOT . '/installation',
        ];
        $dirStatus = [];
        $allDirOk = true;
        foreach ($dirs as $label => $full) {
            if (!is_dir($full)) @mkdir($full, 0755, true);
            $writable = is_dir($full) && is_writable($full);
            $dirStatus[] = ['name' => $label . '/', 'ok' => $writable];
            if (!$writable) $allDirOk = false;
        }
        $filesOk = file_exists(SAZ_ROOT . '/database/schema.sql') && file_exists(SAZ_ROOT . '/database/seed_data.json');

        json_response([
            'ok' => true,
            'ready' => $phpOk && $allExtOk && $allDirOk && $filesOk,
            'php_version' => PHP_VERSION,
            'php_ok' => $phpOk,
            'extensions' => $extStatus,
            'directories' => $dirStatus,
            'seed_files_ok' => $filesOk,
        ]);
    }

    if ($action === 'test_db') {
        $dbCfg = [
            'db_host' => trim((string)($input['db_host'] ?? 'localhost')) ?: 'localhost',
            'db_port' => max(1, (int)($input['db_port'] ?? 3306)),
            'db_name' => trim((string)($input['db_name'] ?? '')),
            'db_user' => trim((string)($input['db_user'] ?? '')),
            'db_pass' => (string)($input['db_pass'] ?? ''),
        ];
        $pdo = connect_installer_pdo($dbCfg);
        $ver = (string)$pdo->query('SELECT VERSION()')->fetchColumn();
        // Verify CREATE/DROP capability
        $pdo->exec('CREATE TABLE IF NOT EXISTS `_saz_install_probe` (`id` INT PRIMARY KEY)');
        $pdo->exec('DROP TABLE IF EXISTS `_saz_install_probe`');

        $_SESSION['saz_install_db'] = $dbCfg;
        json_response([
            'ok' => true,
            'server_version' => $ver,
            'message' => 'Connected successfully to MySQL/MariaDB (' . $ver . ') with full table privileges.',
        ]);
    }

    if ($action === 'init_schema') {
        $dbCfg = $_SESSION['saz_install_db'] ?? null;
        if (!is_array($dbCfg)) {
            json_response(['ok' => false, 'error' => 'Please test and save database connection in Step 2 first.'], 400);
        }
        $pdo = connect_installer_pdo($dbCfg);

        // Execute database/schema.sql statement by statement
        $schemaSql = (string)file_get_contents(SAZ_ROOT . '/database/schema.sql');
        $lines = preg_split('/\R/', $schemaSql) ?: [];
        $cleanLines = [];
        foreach ($lines as $line) {
            if (preg_match('/^\s*--/', $line)) continue;
            $cleanLines[] = $line;
        }
        $statements = array_filter(array_map('trim', explode(';', implode("\n", $cleanLines))));
        foreach ($statements as $stmtSql) {
            if ($stmtSql !== '') {
                $pdo->exec($stmtSql);
            }
        }

        // Seed core reference tables from seed_data.json
        $seed = load_seed_json();
        $pdo->exec('SET FOREIGN_KEY_CHECKS = 0');
        $pdo->beginTransaction();

        // Categories
        $catStmt = $pdo->prepare("
            INSERT INTO categories (id, slug, name, parent_id, description, image_url, sort_order, is_featured)
            VALUES (:id, :slug, :name, :parent_id, :description, :image_url, :sort_order, :is_featured)
            ON DUPLICATE KEY UPDATE
              name = VALUES(name), parent_id = VALUES(parent_id), description = VALUES(description),
              image_url = VALUES(image_url), sort_order = VALUES(sort_order), is_featured = VALUES(is_featured)
        ");
        foreach (($seed['categories'] ?? []) as $c) {
            $catStmt->execute([
                ':id' => (int)$c['id'],
                ':slug' => (string)$c['slug'],
                ':name' => (string)$c['name'],
                ':parent_id' => $c['parent_id'] !== null ? (int)$c['parent_id'] : null,
                ':description' => (string)($c['description'] ?? ''),
                ':image_url' => (string)($c['image_url'] ?? ''),
                ':sort_order' => (int)($c['sort_order'] ?? 0),
                ':is_featured' => (int)($c['is_featured'] ?? 0),
            ]);
        }

        // Brands
        $brandStmt = $pdo->prepare("
            INSERT INTO brands (id, slug, name, logo_url, description, is_featured)
            VALUES (:id, :slug, :name, :logo_url, :description, :is_featured)
            ON DUPLICATE KEY UPDATE
              name = VALUES(name), logo_url = VALUES(logo_url),
              description = VALUES(description), is_featured = VALUES(is_featured)
        ");
        foreach (($seed['brands'] ?? []) as $b) {
            $brandStmt->execute([
                ':id' => (int)$b['id'],
                ':slug' => (string)$b['slug'],
                ':name' => (string)$b['name'],
                ':logo_url' => (string)($b['logo_url'] ?? ''),
                ':description' => (string)($b['description'] ?? ''),
                ':is_featured' => (int)($b['is_featured'] ?? 0),
            ]);
        }

        // Bundles
        $bundleStmt = $pdo->prepare("
            INSERT INTO bundles (id, slug, name, tagline, description, category_tag, image_url, product_ids, is_featured, sort_order)
            VALUES (:id, :slug, :name, :tagline, :description, :category_tag, :image_url, :product_ids, :is_featured, :sort_order)
            ON DUPLICATE KEY UPDATE
              name = VALUES(name), tagline = VALUES(tagline), description = VALUES(description),
              product_ids = VALUES(product_ids), sort_order = VALUES(sort_order)
        ");
        foreach (($seed['bundles'] ?? []) as $bu) {
            $pids = is_array($bu['product_ids'] ?? null)
                ? json_encode($bu['product_ids'])
                : (string)($bu['product_ids'] ?? '[]');
            $bundleStmt->execute([
                ':id' => (int)$bu['id'],
                ':slug' => (string)$bu['slug'],
                ':name' => (string)$bu['name'],
                ':tagline' => (string)($bu['tagline'] ?? ''),
                ':description' => (string)($bu['description'] ?? ''),
                ':category_tag' => (string)($bu['category_tag'] ?? ''),
                ':image_url' => (string)($bu['image_url'] ?? ''),
                ':product_ids' => $pids,
                ':is_featured' => (int)($bu['is_featured'] ?? 1),
                ':sort_order' => (int)($bu['sort_order'] ?? 0),
            ]);
        }

        // Market Trends
        $trendStmt = $pdo->prepare("
            INSERT INTO market_trends (id, keyword, category_slug, region, search_interest, trend_direction, source, notes)
            VALUES (:id, :keyword, :category_slug, :region, :search_interest, :trend_direction, :source, :notes)
            ON DUPLICATE KEY UPDATE
              search_interest = VALUES(search_interest), trend_direction = VALUES(trend_direction), notes = VALUES(notes)
        ");
        foreach (($seed['market_trends'] ?? []) as $mt) {
            $trendStmt->execute([
                ':id' => (int)$mt['id'],
                ':keyword' => (string)$mt['keyword'],
                ':category_slug' => (string)($mt['category_slug'] ?? 'skincare'),
                ':region' => (string)($mt['region'] ?? 'Nigeria'),
                ':search_interest' => (float)($mt['search_interest'] ?? 75.0),
                ':trend_direction' => (string)($mt['trend_direction'] ?? 'rising'),
                ':source' => (string)($mt['source'] ?? ''),
                ':notes' => (string)($mt['notes'] ?? ''),
            ]);
        }

        // Discovery Candidates
        $discStmt = $pdo->prepare("
            INSERT INTO discovery_candidates
              (id, name, brand_name, category_slug, subcategory_slug, product_type, size_volume, main_image,
               description, ingredients, source_name, source_url, search_interest_score, trend_direction,
               retail_visibility_score, status, duplicate_of_product_id, review_notes)
            VALUES
              (:id, :name, :brand_name, :category_slug, :subcategory_slug, :product_type, :size_volume, :main_image,
               :description, :ingredients, :source_name, :source_url, :search_interest_score, :trend_direction,
               :retail_visibility_score, :status, :duplicate_of_product_id, :review_notes)
            ON DUPLICATE KEY UPDATE status = VALUES(status)
        ");
        foreach (($seed['discovery_candidates'] ?? []) as $dc) {
            $discStmt->execute([
                ':id' => (int)$dc['id'],
                ':name' => (string)$dc['name'],
                ':brand_name' => (string)$dc['brand_name'],
                ':category_slug' => (string)($dc['category_slug'] ?? 'skincare'),
                ':subcategory_slug' => (string)($dc['subcategory_slug'] ?? ''),
                ':product_type' => (string)($dc['product_type'] ?? ''),
                ':size_volume' => (string)($dc['size_volume'] ?? ''),
                ':main_image' => (string)($dc['main_image'] ?? ''),
                ':description' => (string)($dc['description'] ?? ''),
                ':ingredients' => (string)($dc['ingredients'] ?? ''),
                ':source_name' => (string)($dc['source_name'] ?? ''),
                ':source_url' => (string)($dc['source_url'] ?? ''),
                ':search_interest_score' => (float)($dc['search_interest_score'] ?? 75.0),
                ':trend_direction' => (string)($dc['trend_direction'] ?? 'rising'),
                ':retail_visibility_score' => (float)($dc['retail_visibility_score'] ?? 70.0),
                ':status' => (string)($dc['status'] ?? 'pending_review'),
                ':duplicate_of_product_id' => $dc['duplicate_of_product_id'] !== null ? (int)$dc['duplicate_of_product_id'] : null,
                ':review_notes' => (string)($dc['review_notes'] ?? ''),
            ]);
        }

        // Site Settings
        $setStmt = $pdo->prepare("
            INSERT INTO site_settings (setting_key, setting_value)
            VALUES (:k, :v)
            ON DUPLICATE KEY UPDATE setting_value = VALUES(setting_value)
        ");
        foreach (($seed['site_settings'] ?? []) as $k => $v) {
            $val = is_array($v) ? json_encode($v, JSON_UNESCAPED_UNICODE) : (string)$v;
            $setStmt->execute([':k' => (string)$k, ':v' => $val]);
        }

        $pdo->commit();
        $pdo->exec('SET FOREIGN_KEY_CHECKS = 1');

        json_response([
            'ok' => true,
            'categories' => count($seed['categories'] ?? []),
            'brands' => count($seed['brands'] ?? []),
            'total_products' => count($seed['products'] ?? []),
            'bundles' => count($seed['bundles'] ?? []),
            'trends' => count($seed['market_trends'] ?? []),
        ]);
    }

    if ($action === 'import_batch') {
        $dbCfg = $_SESSION['saz_install_db'] ?? null;
        if (!is_array($dbCfg)) {
            json_response(['ok' => false, 'error' => 'Database session expired. Re-test DB connection.'], 400);
        }
        $offset = max(0, (int)($input['offset'] ?? 0));
        $limit = max(50, min(500, (int)($input['limit'] ?? 250)));

        $seed = load_seed_json();
        $allProducts = $seed['products'] ?? [];
        $total = count($allProducts);
        $slice = array_slice($allProducts, $offset, $limit);

        $pdo = connect_installer_pdo($dbCfg);
        $pdo->exec('SET FOREIGN_KEY_CHECKS = 0');
        $pdo->beginTransaction();

        $stmt = $pdo->prepare("
            INSERT INTO products (
              id, slug, sku, name, brand_id, category_id, subcategory_id, product_type,
              short_description, description, size_volume, main_image, gallery_images,
              image_verified, info_verified, is_visible, shades, ingredients, usage_instructions,
              skin_type, skin_concern, availability_status, stock_status, supplier_name,
              supplier_contact, last_stock_verified_at, restock_flag, source_name, source_url,
              last_info_verified_at, search_interest_score, trend_direction, retail_visibility_score,
              is_featured, is_new_arrival, search_keywords, tags
            ) VALUES (
              :id, :slug, :sku, :name, :brand_id, :category_id, :subcategory_id, :product_type,
              :short_description, :description, :size_volume, :main_image, :gallery_images,
              :image_verified, :info_verified, :is_visible, :shades, :ingredients, :usage_instructions,
              :skin_type, :skin_concern, :availability_status, :stock_status, :supplier_name,
              :supplier_contact, :last_stock_verified_at, :restock_flag, :source_name, :source_url,
              :last_info_verified_at, :search_interest_score, :trend_direction, :retail_visibility_score,
              :is_featured, :is_new_arrival, :search_keywords, :tags
            )
            ON DUPLICATE KEY UPDATE
              name = VALUES(name), short_description = VALUES(short_description),
              main_image = VALUES(main_image), search_keywords = VALUES(search_keywords)
        ");

        foreach ($slice as $p) {
            $gal = is_array($p['gallery_images'] ?? null) ? json_encode($p['gallery_images']) : (string)($p['gallery_images'] ?? '[]');
            $shd = is_array($p['shades'] ?? null) ? json_encode($p['shades']) : (string)($p['shades'] ?? '[]');
            $tgs = is_array($p['tags'] ?? null) ? json_encode($p['tags']) : (string)($p['tags'] ?? '[]');

            $stmt->execute([
                ':id' => (int)$p['id'],
                ':slug' => (string)$p['slug'],
                ':sku' => (string)($p['sku'] ?? ''),
                ':name' => (string)$p['name'],
                ':brand_id' => (int)$p['brand_id'],
                ':category_id' => (int)$p['category_id'],
                ':subcategory_id' => $p['subcategory_id'] !== null ? (int)$p['subcategory_id'] : null,
                ':product_type' => (string)($p['product_type'] ?? ''),
                ':short_description' => (string)($p['short_description'] ?? ''),
                ':description' => (string)($p['description'] ?? ''),
                ':size_volume' => (string)($p['size_volume'] ?? ''),
                ':main_image' => (string)($p['main_image'] ?? ''),
                ':gallery_images' => $gal ?: '[]',
                ':image_verified' => (int)($p['image_verified'] ?? 1),
                ':info_verified' => (int)($p['info_verified'] ?? 1),
                ':is_visible' => (int)($p['is_visible'] ?? 1),
                ':shades' => $shd ?: '[]',
                ':ingredients' => (string)($p['ingredients'] ?? ''),
                ':usage_instructions' => (string)($p['usage_instructions'] ?? ''),
                ':skin_type' => (string)($p['skin_type'] ?? ''),
                ':skin_concern' => (string)($p['skin_concern'] ?? ''),
                ':availability_status' => (string)($p['availability_status'] ?? 'Confirm Stock via WhatsApp'),
                ':stock_status' => (string)($p['stock_status'] ?? 'confirmation_required'),
                ':supplier_name' => (string)($p['supplier_name'] ?? ''),
                ':supplier_contact' => (string)($p['supplier_contact'] ?? ''),
                ':last_stock_verified_at' => (string)($p['last_stock_verified_at'] ?? ''),
                ':restock_flag' => (int)($p['restock_flag'] ?? 0),
                ':source_name' => (string)($p['source_name'] ?? ''),
                ':source_url' => (string)($p['source_url'] ?? ''),
                ':last_info_verified_at' => (string)($p['last_info_verified_at'] ?? ''),
                ':search_interest_score' => (float)($p['search_interest_score'] ?? 60.0),
                ':trend_direction' => (string)($p['trend_direction'] ?? 'steady'),
                ':retail_visibility_score' => (float)($p['retail_visibility_score'] ?? 60.0),
                ':is_featured' => (int)($p['is_featured'] ?? 0),
                ':is_new_arrival' => (int)($p['is_new_arrival'] ?? 0),
                ':search_keywords' => (string)($p['search_keywords'] ?? ''),
                ':tags' => $tgs ?: '[]',
            ]);
        }

        $pdo->commit();
        $pdo->exec('SET FOREIGN_KEY_CHECKS = 1');

        $imported = min($total, $offset + count($slice));
        json_response([
            'ok' => true,
            'imported' => $imported,
            'total' => $total,
            'done' => $imported >= $total,
        ]);
    }

    if ($action === 'finalize') {
        $dbCfg = $_SESSION['saz_install_db'] ?? null;
        if (!is_array($dbCfg)) {
            json_response(['ok' => false, 'error' => 'Database session expired. Re-test database connection.'], 400);
        }

        $adminUser = trim((string)($input['admin_username'] ?? ''));
        $adminEmail = trim((string)($input['admin_email'] ?? ''));
        $adminPass = (string)($input['admin_password'] ?? '');
        $adminConfirm = (string)($input['admin_password_confirm'] ?? '');
        $whatsapp = trim((string)($input['whatsapp_number'] ?? '+2349066062929'));
        $siteUrl = rtrim(trim((string)($input['site_url'] ?? 'https://sazbeautycosmetic.com.ng')), '/');
        $storeAddress = trim((string)($input['store_address'] ?? 'Banex Plaza, Wuse 2, Abuja, Nigeria'));

        if (!preg_match('/^[a-zA-Z0-9._-]{3,40}$/', $adminUser)) {
            json_response(['ok' => false, 'error' => 'Admin username must be 3–40 letters, numbers, dots, underscores, or hyphens.'], 422);
        }
        if (!filter_var($adminEmail, FILTER_VALIDATE_EMAIL)) {
            json_response(['ok' => false, 'error' => 'Please enter a valid admin email address.'], 422);
        }
        if (strlen($adminPass) < 8) {
            json_response(['ok' => false, 'error' => 'Admin password must be at least 8 characters long.'], 422);
        }
        if ($adminPass !== $adminConfirm) {
            json_response(['ok' => false, 'error' => 'Passwords do not match.'], 422);
        }

        $pdo = connect_installer_pdo($dbCfg);
        $hash = password_hash($adminPass, PASSWORD_DEFAULT);

        $uStmt = $pdo->prepare("
            INSERT INTO admin_users (username, email, password_hash, role, is_active)
            VALUES (:u, :e, :h, 'superadmin', 1)
            ON DUPLICATE KEY UPDATE email = VALUES(email), password_hash = VALUES(password_hash), is_active = 1
        ");
        $uStmt->execute([':u' => $adminUser, ':e' => $adminEmail, ':h' => $hash]);

        $sStmt = $pdo->prepare("
            INSERT INTO site_settings (setting_key, setting_value)
            VALUES (:k, :v)
            ON DUPLICATE KEY UPDATE setting_value = VALUES(setting_value)
        ");
        foreach ([
            'whatsapp_number' => $whatsapp ?: '+2349066062929',
            'phone_number' => $whatsapp ?: '+2349066062929',
            'site_url' => $siteUrl ?: 'https://sazbeautycosmetic.com.ng',
            'store_address' => $storeAddress ?: 'Banex Plaza, Wuse 2, Abuja, Nigeria',
            'email' => $adminEmail,
            'notification_email' => $adminEmail,
        ] as $k => $v) {
            $sStmt->execute([':k' => $k, ':v' => $v]);
        }

        // Generate config/config.php securely
        $appSecret = bin2hex(random_bytes(32));
        $configPhp = "<?php\n"
            . "declare(strict_types=1);\n\n"
            . "// Auto-generated by SAZ BEAUTY BANEX Installation Wizard on " . gmdate('c') . "\n"
            . "return [\n"
            . "    'db_host' => " . var_export($dbCfg['db_host'], true) . ",\n"
            . "    'db_port' => " . (int)$dbCfg['db_port'] . ",\n"
            . "    'db_name' => " . var_export($dbCfg['db_name'], true) . ",\n"
            . "    'db_user' => " . var_export($dbCfg['db_user'], true) . ",\n"
            . "    'db_pass' => " . var_export($dbCfg['db_pass'], true) . ",\n"
            . "    'site_url' => " . var_export($siteUrl ?: 'https://sazbeautycosmetic.com.ng', true) . ",\n"
            . "    'app_secret' => " . var_export($appSecret, true) . ",\n"
            . "];\n";

        if (file_put_contents(SAZ_CONFIG_FILE, $configPhp) === false) {
            throw new RuntimeException('Failed to write config/config.php. Check directory permissions.');
        }
        @chmod(SAZ_CONFIG_FILE, 0640);

        // Create permanent lock file + protect installer directory
        $lockNote = "SAZ BEAUTY BANEX installed cleanly at " . gmdate('c') . "\nAdmin username: " . $adminUser . "\n";
        file_put_contents(SAZ_INSTALL_LOCK, $lockNote);
        @chmod(SAZ_INSTALL_LOCK, 0644);

        unset($_SESSION['saz_install_db']);

        $totalImported = (int)$pdo->query('SELECT COUNT(*) FROM products')->fetchColumn();
        $totalBrands = (int)$pdo->query('SELECT COUNT(*) FROM brands')->fetchColumn();

        json_response([
            'ok' => true,
            'products_count' => $totalImported,
            'brands_count' => $totalBrands,
            'admin_username' => $adminUser,
            'admin_email' => $adminEmail,
            'storefront_url' => '/',
            'admin_url' => '/admin/',
        ]);
    }

    json_response(['ok' => false, 'error' => 'Unknown installation action.'], 400);
} catch (Throwable $ex) {
    json_response(['ok' => false, 'error' => $ex->getMessage()], 500);
}
