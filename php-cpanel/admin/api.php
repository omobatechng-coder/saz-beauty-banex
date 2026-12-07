<?php
declare(strict_types=1);

require_once dirname(__DIR__) . '/includes/bootstrap.php';
if (!is_app_installed()) {
    json_response(['ok' => false, 'error' => 'Not installed yet.'], 503);
}
require_once dirname(__DIR__) . '/includes/db.php';
require_once dirname(__DIR__) . '/includes/mailer.php';

$method = $_SERVER['REQUEST_METHOD'] ?? 'GET';
$action = (string)($_GET['action'] ?? $_POST['action'] ?? '');

// Support JSON payloads for POST
$jsonBody = [];
if ($method === 'POST' && str_contains((string)($_SERVER['CONTENT_TYPE'] ?? ''), 'application/json')) {
    $decoded = json_decode(file_get_contents('php://input') ?: '', true);
    if (is_array($decoded)) {
        $jsonBody = $decoded;
        if ($action === '' && !empty($jsonBody['action'])) {
            $action = (string)$jsonBody['action'];
        }
    }
}
$in = array_merge($_POST, $jsonBody);

// Login action (does not require prior admin session, DOES require CSRF + rate limit)
if ($method === 'POST' && $action === 'login') {
    if (!verify_csrf((string)($in['csrf_token'] ?? ''))) {
        json_response(['ok' => false, 'error' => 'Session token expired. Reload the page.'], 403);
    }
    if (is_login_rate_limited()) {
        json_response(['ok' => false, 'error' => 'Too many failed login attempts. Please wait 15 minutes before trying again.'], 429);
    }
    $username = trim((string)($in['username'] ?? ''));
    $password = (string)($in['password'] ?? '');
    $user = authenticate_admin($username, $password);
    if (!$user) {
        record_failed_login($username);
        json_response(['ok' => false, 'error' => 'Invalid administrator username or password.'], 401);
    }
    clear_failed_logins();
    session_regenerate_id(true);
    $_SESSION['saz_admin_id'] = (int)$user['id'];
    $_SESSION['saz_admin_username'] = (string)$user['username'];
    $_SESSION['saz_admin_email'] = (string)$user['email'];
    json_response(['ok' => true, 'username' => $user['username']]);
}

// All other admin API actions require active admin session
require_admin_json();

if ($method === 'POST') {
    $token = (string)($in['csrf_token'] ?? $_SERVER['HTTP_X_CSRF_TOKEN'] ?? '');
    if (!verify_csrf($token)) {
        json_response(['ok' => false, 'error' => 'Invalid CSRF security token.'], 403);
    }
}

$pdo = db();

try {
    /* ==================== READ / EXPORT ENDPOINTS ==================== */
    if ($method === 'GET') {
        if ($action === 'overview') {
            $stats = get_catalogue_stats();
            $consultCount = (int)$pdo->query("SELECT COUNT(*) FROM consultation_requests WHERE status = 'new'")->fetchColumn();
            $contactCount = (int)$pdo->query("SELECT COUNT(*) FROM contact_messages WHERE status = 'new'")->fetchColumn();
            json_response([
                'ok' => true,
                'stats' => $stats,
                'newConsultations' => $consultCount,
                'newContacts' => $contactCount,
                'categories' => get_all_categories_flat(),
                'brands' => get_brands_with_counts(false),
                'settings' => get_site_settings(),
            ]);
        }

        if ($action === 'products') {
            $res = query_products([
                'q' => trim((string)($_GET['q'] ?? '')),
                'category' => trim((string)($_GET['category'] ?? '')),
                'brand' => trim((string)($_GET['brand'] ?? '')),
                'stockStatus' => trim((string)($_GET['stockStatus'] ?? '')),
                'sort' => trim((string)($_GET['sort'] ?? 'newest')),
                'page' => max(1, (int)($_GET['page'] ?? 1)),
                'pageSize' => max(10, min(100, (int)($_GET['pageSize'] ?? 25))),
                'includeHidden' => true,
            ]);
            json_response(['ok' => true, 'data' => $res]);
        }

        if ($action === 'product_get') {
            $id = (int)($_GET['id'] ?? 0);
            $prod = get_product_by_id($id);
            if (!$prod) json_response(['ok' => false, 'error' => 'Product not found.'], 404);
            json_response(['ok' => true, 'product' => $prod]);
        }

        if ($action === 'duplicates') {
            json_response(['ok' => true, 'duplicates' => get_duplicate_alerts()]);
        }

        if ($action === 'intelligence') {
            json_response([
                'ok' => true,
                'demand' => get_demand_intelligence_report(),
                'trends' => list_market_trends(),
                'candidates' => list_discovery_candidates(),
            ]);
        }

        if ($action === 'analytics') {
            json_response(['ok' => true, 'analytics' => get_customer_analytics_report()]);
        }

        if ($action === 'enquiries') {
            $consults = $pdo->query("SELECT * FROM consultation_requests ORDER BY created_at DESC LIMIT 200")->fetchAll();
            foreach ($consults as &$c) {
                $c['concerns'] = json_decode((string)($c['concerns'] ?? '[]'), true) ?: [];
            }
            $contacts = $pdo->query("SELECT * FROM contact_messages ORDER BY created_at DESC LIMIT 200")->fetchAll();
            json_response(['ok' => true, 'consultations' => $consults, 'contacts' => $contacts]);
        }

        if ($action === 'export_products_csv') {
            header('Content-Type: text/csv; charset=utf-8');
            header('Content-Disposition: attachment; filename="saz-beauty-catalogue-' . date('Y-m-d') . '.csv"');
            $out = fopen('php://output', 'w');
            fputcsv($out, ['id', 'sku', 'name', 'brand', 'category_slug', 'product_type', 'size_volume', 'stock_status', 'supplier_name', 'is_visible', 'is_featured', 'main_image', 'short_description']);
            $q = $pdo->query("
                SELECT p.id, p.sku, p.name, b.name AS brand_name, c.slug AS category_slug,
                       p.product_type, p.size_volume, p.stock_status, p.supplier_name,
                       p.is_visible, p.is_featured, p.main_image, p.short_description
                FROM products p
                JOIN brands b ON b.id = p.brand_id
                JOIN categories c ON c.id = p.category_id
                ORDER BY p.id ASC
            ");
            while ($r = $q->fetch()) {
                fputcsv($out, [
                    $r['id'], $r['sku'], $r['name'], $r['brand_name'], $r['category_slug'],
                    $r['product_type'], $r['size_volume'], $r['stock_status'], $r['supplier_name'],
                    $r['is_visible'], $r['is_featured'], $r['main_image'], $r['short_description'],
                ]);
            }
            fclose($out);
            exit;
        }

        if ($action === 'export_stock_csv') {
            header('Content-Type: text/csv; charset=utf-8');
            header('Content-Disposition: attachment; filename="saz-beauty-stock-sync-' . date('Y-m-d') . '.csv"');
            $out = fopen('php://output', 'w');
            fputcsv($out, ['id', 'sku', 'slug', 'name', 'brand', 'stock_status', 'supplier_name', 'supplier_contact', 'last_stock_verified_at']);
            $q = $pdo->query("
                SELECT p.id, p.sku, p.slug, p.name, b.name AS brand_name,
                       p.stock_status, p.supplier_name, p.supplier_contact, p.last_stock_verified_at
                FROM products p
                JOIN brands b ON b.id = p.brand_id
                ORDER BY p.stock_status ASC, p.id ASC
            ");
            while ($r = $q->fetch()) {
                fputcsv($out, array_values($r));
            }
            fclose($out);
            exit;
        }

        json_response(['ok' => false, 'error' => 'Unknown GET action.'], 400);
    }

    /* ==================== WRITE ENDPOINTS ==================== */
    if ($method === 'POST') {
        // Image Upload
        if ($action === 'upload_image') {
            $subDir = (string)($_POST['folder'] ?? 'products');
            if (empty($_FILES['image'])) {
                json_response(['ok' => false, 'error' => 'No image file provided.'], 400);
            }
            $res = validate_and_save_upload($_FILES['image'], $subDir);
            json_response($res, $res['ok'] ? 200 : 422);
        }

        // Product Create / Update / Delete
        if ($action === 'product_save') {
            $id = (int)($in['id'] ?? 0);
            if ($id > 0) {
                $updated = update_product($id, $in);
                if (!$updated) json_response(['ok' => false, 'error' => 'Product not found.'], 404);
                json_response(['ok' => true, 'product' => $updated]);
            } else {
                $created = create_product($in);
                json_response(['ok' => true, 'product' => $created], 201);
            }
        }

        if ($action === 'product_delete') {
            $id = (int)($in['id'] ?? 0);
            $stmt = $pdo->prepare('DELETE FROM products WHERE id = :id');
            $stmt->execute([':id' => $id]);
            json_response(['ok' => true, 'deleted' => $stmt->rowCount()]);
        }

        // Quick Stock Update with audit log
        if ($action === 'stock_update') {
            $id = (int)($in['id'] ?? 0);
            $status = (string)($in['stock_status'] ?? 'confirmation_required');
            $allowed = ['confirmed_available', 'confirmation_required', 'restocking_needed', 'discontinued'];
            if (!in_array($status, $allowed, true)) {
                json_response(['ok' => false, 'error' => 'Invalid stock status.'], 422);
            }
            $existing = get_product_by_id($id);
            if (!$existing) json_response(['ok' => false, 'error' => 'Product not found.'], 404);

            $supplier = trim((string)($in['supplier_name'] ?? $existing['supplier_name']));
            $contact = trim((string)($in['supplier_contact'] ?? $existing['supplier_contact']));
            $notes = trim((string)($in['notes'] ?? 'Updated in Admin Stock Dashboard'));
            $verifiedAt = date('Y-m-d H:i:s');
            $restockFlag = $status === 'restocking_needed' ? 1 : 0;

            $pdo->prepare("
                UPDATE products
                SET stock_status = :st, availability_status = :lbl,
                    supplier_name = :sup, supplier_contact = :cnt,
                    last_stock_verified_at = :va, restock_flag = :rf
                WHERE id = :id
            ")->execute([
                ':st' => $status,
                ':lbl' => format_stock_label($status),
                ':sup' => $supplier,
                ':cnt' => $contact,
                ':va' => $verifiedAt,
                ':rf' => $restockFlag,
                ':id' => $id,
            ]);

            $pdo->prepare("
                INSERT INTO stock_logs (product_id, previous_status, new_status, supplier_name, notes, changed_by)
                VALUES (:pid, :prev, :next, :sup, :notes, :by)
            ")->execute([
                ':pid' => $id,
                ':prev' => (string)$existing['stock_status'],
                ':next' => $status,
                ':sup' => $supplier,
                ':notes' => mb_substr($notes, 0, 250),
                ':by' => (string)($_SESSION['saz_admin_username'] ?? 'admin'),
            ]);

            json_response(['ok' => true, 'product' => get_product_by_id($id)]);
        }

        // Brand CRUD
        if ($action === 'brand_save') {
            $id = (int)($in['id'] ?? 0);
            $name = trim((string)($in['name'] ?? ''));
            if ($name === '') json_response(['ok' => false, 'error' => 'Brand name is required.'], 422);
            $slug = slugify((string)($in['slug'] ?? '') ?: $name);
            $desc = trim((string)($in['description'] ?? ''));
            $logo = trim((string)($in['logo_url'] ?? ''));
            $featured = !empty($in['is_featured']) ? 1 : 0;

            if ($id > 0) {
                $pdo->prepare("UPDATE brands SET name=:n, slug=:s, description=:d, logo_url=:l, is_featured=:f WHERE id=:id")
                    ->execute([':n' => $name, ':s' => $slug, ':d' => $desc, ':l' => $logo, ':f' => $featured, ':id' => $id]);
            } else {
                $pdo->prepare("INSERT INTO brands (name, slug, description, logo_url, is_featured) VALUES (:n, :s, :d, :l, :f)")
                    ->execute([':n' => $name, ':s' => $slug, ':d' => $desc, ':l' => $logo, ':f' => $featured]);
                $id = (int)$pdo->lastInsertId();
            }
            json_response(['ok' => true, 'id' => $id]);
        }

        if ($action === 'brand_delete') {
            $id = (int)($in['id'] ?? 0);
            $cnt = (int)$pdo->query("SELECT COUNT(*) FROM products WHERE brand_id = " . $id)->fetchColumn();
            if ($cnt > 0) {
                json_response(['ok' => false, 'error' => "Cannot delete brand while {$cnt} products are assigned to it."], 409);
            }
            $pdo->prepare('DELETE FROM brands WHERE id = :id')->execute([':id' => $id]);
            json_response(['ok' => true]);
        }

        // Category CRUD
        if ($action === 'category_save') {
            $id = (int)($in['id'] ?? 0);
            $name = trim((string)($in['name'] ?? ''));
            if ($name === '') json_response(['ok' => false, 'error' => 'Category name is required.'], 422);
            $slug = slugify((string)($in['slug'] ?? '') ?: $name);
            $parentId = !empty($in['parent_id']) ? (int)$in['parent_id'] : null;
            $desc = trim((string)($in['description'] ?? ''));
            $img = trim((string)($in['image_url'] ?? ''));
            $sortOrder = (int)($in['sort_order'] ?? 0);
            $featured = !empty($in['is_featured']) ? 1 : 0;

            if ($id > 0) {
                $pdo->prepare("UPDATE categories SET name=:n, slug=:s, parent_id=:p, description=:d, image_url=:i, sort_order=:so, is_featured=:f WHERE id=:id")
                    ->execute([':n' => $name, ':s' => $slug, ':p' => $parentId, ':d' => $desc, ':i' => $img, ':so' => $sortOrder, ':f' => $featured, ':id' => $id]);
            } else {
                $pdo->prepare("INSERT INTO categories (name, slug, parent_id, description, image_url, sort_order, is_featured) VALUES (:n, :s, :p, :d, :i, :so, :f)")
                    ->execute([':n' => $name, ':s' => $slug, ':p' => $parentId, ':d' => $desc, ':i' => $img, ':so' => $sortOrder, ':f' => $featured]);
                $id = (int)$pdo->lastInsertId();
            }
            json_response(['ok' => true, 'id' => $id]);
        }

        // Market Trend Save
        if ($action === 'trend_save') {
            save_market_trend($in);
            json_response(['ok' => true]);
        }

        // Discovery Candidate Add / Review
        if ($action === 'discovery_add') {
            $id = add_discovery_candidate($in);
            json_response(['ok' => true, 'id' => $id], 201);
        }

        if ($action === 'discovery_review') {
            $id = (int)($in['id'] ?? 0);
            $decision = (string)($in['decision'] ?? '');
            $notes = trim((string)($in['notes'] ?? ''));
            $res = review_discovery_candidate($id, $decision, $notes);
            json_response(array_merge(['ok' => true], $res));
        }

        // Consultation / Contact Status Update
        if ($action === 'enquiry_status') {
            $kind = (string)($in['kind'] ?? '');
            $id = (int)($in['id'] ?? 0);
            $status = (string)($in['status'] ?? 'reviewed');
            $notes = trim((string)($in['admin_notes'] ?? ''));
            if (!in_array($status, ['new', 'reviewed', 'responded', 'archived'], true)) {
                json_response(['ok' => false, 'error' => 'Invalid status.'], 422);
            }
            $table = $kind === 'contact' ? 'contact_messages' : 'consultation_requests';
            $pdo->prepare("UPDATE {$table} SET status = :s, admin_notes = :n WHERE id = :id")
                ->execute([':s' => $status, ':n' => $notes, ':id' => $id]);
            json_response(['ok' => true]);
        }

        // Bulk CSV Import (Products or Stock Sync)
        if ($action === 'bulk_csv_import') {
            $mode = (string)($_POST['mode'] ?? 'products');
            if (empty($_FILES['csv_file']) || ($_FILES['csv_file']['error'] ?? UPLOAD_ERR_NO_FILE) !== UPLOAD_ERR_OK) {
                json_response(['ok' => false, 'error' => 'Please upload a valid CSV file.'], 422);
            }
            $fh = fopen($_FILES['csv_file']['tmp_name'], 'r');
            if (!$fh) json_response(['ok' => false, 'error' => 'Could not read CSV file.'], 500);

            $headers = fgetcsv($fh);
            if (!is_array($headers)) {
                fclose($fh);
                json_response(['ok' => false, 'error' => 'CSV file is empty.'], 422);
            }
            $headers = array_map(static fn($h) => strtolower(trim((string)$h)), $headers);
            $processed = 0;
            $skipped = 0;

            while (($row = fgetcsv($fh)) !== false) {
                if (count($row) < 2) continue;
                $assoc = [];
                foreach ($headers as $idx => $h) {
                    $assoc[$h] = trim((string)($row[$idx] ?? ''));
                }

                if ($mode === 'stock') {
                    $pid = (int)($assoc['id'] ?? 0);
                    $sku = $assoc['sku'] ?? '';
                    $slug = $assoc['slug'] ?? '';
                    $st = $assoc['stock_status'] ?? '';
                    if (!in_array($st, ['confirmed_available', 'confirmation_required', 'restocking_needed', 'discontinued'], true)) {
                        $skipped++;
                        continue;
                    }
                    $where = $pid > 0 ? 'id = :k' : ($sku !== '' ? 'sku = :k' : 'slug = :k');
                    $keyVal = $pid > 0 ? $pid : ($sku !== '' ? $sku : $slug);
                    if (!$keyVal) { $skipped++; continue; }
                    $u = $pdo->prepare("
                        UPDATE products SET stock_status = :st, availability_status = :lbl,
                            supplier_name = COALESCE(NULLIF(:sup, ''), supplier_name),
                            supplier_contact = COALESCE(NULLIF(:cnt, ''), supplier_contact),
                            last_stock_verified_at = :va
                        WHERE {$where}
                    ");
                    $u->execute([
                        ':st' => $st,
                        ':lbl' => format_stock_label($st),
                        ':sup' => $assoc['supplier_name'] ?? '',
                        ':cnt' => $assoc['supplier_contact'] ?? '',
                        ':va' => date('Y-m-d H:i:s'),
                        ':k' => $keyVal,
                    ]);
                    if ($u->rowCount() > 0) $processed++; else $skipped++;
                } else {
                    if (empty($assoc['name']) || empty($assoc['brand'])) { $skipped++; continue; }
                    create_product([
                        'name' => $assoc['name'],
                        'brand_name' => $assoc['brand'],
                        'category_slug' => $assoc['category_slug'] ?: 'skincare',
                        'product_type' => $assoc['product_type'] ?? '',
                        'size_volume' => $assoc['size_volume'] ?? '',
                        'main_image' => $assoc['main_image'] ?? '',
                        'short_description' => $assoc['short_description'] ?? '',
                        'description' => $assoc['description'] ?? ($assoc['short_description'] ?? ''),
                        'stock_status' => in_array($assoc['stock_status'] ?? '', ['confirmed_available', 'confirmation_required', 'restocking_needed', 'discontinued'], true)
                            ? $assoc['stock_status']
                            : 'confirmation_required',
                        'supplier_name' => $assoc['supplier_name'] ?? '',
                        'is_visible' => ($assoc['is_visible'] ?? '1') !== '0' ? 1 : 0,
                        'is_featured' => ($assoc['is_featured'] ?? '0') === '1' ? 1 : 0,
                    ]);
                    $processed++;
                }
            }
            fclose($fh);
            json_response(['ok' => true, 'processed' => $processed, 'skipped' => $skipped]);
        }

        // Settings Update
        if ($action === 'settings_save') {
            $allowedKeys = [
                'business_name', 'site_url', 'whatsapp_number', 'phone_number', 'store_address',
                'email', 'instagram_url', 'tiktok_url', 'facebook_url', 'opening_hours',
                'hero_headline', 'hero_subheadline', 'hero_image', 'announcements',
                'smtp_enabled', 'smtp_host', 'smtp_port', 'smtp_encryption',
                'smtp_username', 'smtp_password', 'smtp_from_email', 'smtp_from_name', 'notification_email',
            ];
            $patch = [];
            foreach ($allowedKeys as $k) {
                if (array_key_exists($k, $in)) {
                    $patch[$k] = $in[$k];
                }
            }
            $updated = update_site_settings($patch);
            json_response(['ok' => true, 'settings' => $updated]);
        }

        // SMTP Test Email
        if ($action === 'smtp_test') {
            $to = trim((string)($in['to'] ?? ''));
            if (!filter_var($to, FILTER_VALIDATE_EMAIL)) {
                json_response(['ok' => false, 'error' => 'Please enter a valid recipient email address for the test.'], 422);
            }
            $settings = get_site_settings();
            $res = send_smtp_notification(
                $settings,
                $to,
                'SAZ BEAUTY BANEX — SMTP Email Test Successful',
                "Hello,\n\nThis is a live test email from your SAZ BEAUTY BANEX PHP & MySQL Admin Dashboard.\nYour SMTP configuration is working properly.\n\nSent at: " . date('Y-m-d H:i:s')
            );
            json_response($res, $res['ok'] ? 200 : 422);
        }

        // Change Admin Password
        if ($action === 'change_password') {
            $cur = (string)($in['current_password'] ?? '');
            $new = (string)($in['new_password'] ?? '');
            if (strlen($new) < 8) {
                json_response(['ok' => false, 'error' => 'New password must be at least 8 characters.'], 422);
            }
            $adminId = (int)$_SESSION['saz_admin_id'];
            $row = $pdo->query("SELECT password_hash FROM admin_users WHERE id = {$adminId}")->fetch();
            if (!$row || !password_verify($cur, (string)$row['password_hash'])) {
                json_response(['ok' => false, 'error' => 'Current password is incorrect.'], 403);
            }
            $pdo->prepare('UPDATE admin_users SET password_hash = :h WHERE id = :id')
                ->execute([':h' => password_hash($new, PASSWORD_DEFAULT), ':id' => $adminId]);
            json_response(['ok' => true]);
        }

        json_response(['ok' => false, 'error' => 'Unknown POST action.'], 400);
    }
} catch (Throwable $ex) {
    json_response(['ok' => false, 'error' => $ex->getMessage()], 500);
}
