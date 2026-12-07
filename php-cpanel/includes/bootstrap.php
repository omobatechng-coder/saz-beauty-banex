<?php
declare(strict_types=1);

define('SAZ_ROOT', dirname(__DIR__));
define('SAZ_CONFIG_FILE', SAZ_ROOT . '/config/config.php');
define('SAZ_INSTALL_LOCK', SAZ_ROOT . '/installation/installed.lock');

function is_https_request(): bool {
    if (!empty($_SERVER['HTTPS']) && $_SERVER['HTTPS'] !== 'off') return true;
    if (!empty($_SERVER['HTTP_X_FORWARDED_PROTO']) && strtolower($_SERVER['HTTP_X_FORWARDED_PROTO']) === 'https') return true;
    if (!empty($_SERVER['SERVER_PORT']) && (int)$_SERVER['SERVER_PORT'] === 443) return true;
    return false;
}

if (session_status() === PHP_SESSION_NONE && PHP_SAPI !== 'cli') {
    session_set_cookie_params([
        'lifetime' => 60 * 60 * 12,
        'path' => '/',
        'secure' => is_https_request(),
        'httponly' => true,
        'samesite' => 'Lax',
    ]);
    session_name('SAZ_BEAUTY_SESS');
    session_start();
}

function e(?string $str): string {
    return htmlspecialchars((string)$str, ENT_QUOTES | ENT_SUBSTITUTE, 'UTF-8');
}

function slugify(string $text): string {
    $text = html_entity_decode($text, ENT_QUOTES | ENT_HTML5, 'UTF-8');
    $text = strtolower(trim($text));
    $text = str_replace(["'", '’'], '', $text);
    $text = preg_replace('/[^a-z0-9]+/', '-', $text) ?? '';
    return substr(trim($text, '-'), 0, 110);
}

function format_stock_label(string $status): string {
    return match ($status) {
        'confirmed_available' => 'Confirmed Available',
        'restocking_needed' => 'Restocking Soon',
        'discontinued' => 'Discontinued',
        default => 'Confirm Stock via WhatsApp',
    };
}

function csrf_token(): string {
    if (empty($_SESSION['saz_csrf_token'])) {
        $_SESSION['saz_csrf_token'] = bin2hex(random_bytes(32));
    }
    return $_SESSION['saz_csrf_token'];
}

function verify_csrf(?string $token): bool {
    if (empty($_SESSION['saz_csrf_token']) || !$token) return false;
    return hash_equals($_SESSION['saz_csrf_token'], $token);
}

function is_app_installed(): bool {
    return file_exists(SAZ_CONFIG_FILE);
}

function app_config(): array {
    static $cfg = null;
    if ($cfg !== null) return $cfg;
    if (!file_exists(SAZ_CONFIG_FILE)) {
        return [];
    }
    $loaded = require SAZ_CONFIG_FILE;
    $cfg = is_array($loaded) ? $loaded : [];
    return $cfg;
}

function db(): PDO {
    static $pdo = null;
    if ($pdo instanceof PDO) return $pdo;
    $cfg = app_config();
    if (empty($cfg['db_name'])) {
        throw new RuntimeException('Database configuration is missing. Run /installation/ first.');
    }
    $host = $cfg['db_host'] ?? 'localhost';
    $port = (int)($cfg['db_port'] ?? 3306);
    $name = $cfg['db_name'];
    $user = $cfg['db_user'] ?? '';
    $pass = $cfg['db_pass'] ?? '';

    $dsn = "mysql:host={$host};port={$port};dbname={$name};charset=utf8mb4";
    $pdo = new PDO($dsn, $user, $pass, [
        PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,
        PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
        PDO::ATTR_EMULATE_PREPARES => false,
    ]);
    return $pdo;
}

function base_url(string $path = ''): string {
    $cfg = app_config();
    $configured = rtrim((string)($cfg['site_url'] ?? ''), '/');
    if ($configured === '' && !empty($_SERVER['HTTP_HOST'])) {
        $scheme = is_https_request() ? 'https' : 'http';
        $configured = $scheme . '://' . $_SERVER['HTTP_HOST'];
    }
    if ($configured === '') {
        $configured = 'https://sazbeautycosmetic.com.ng';
    }
    if ($path === '') return $configured;
    return $configured . '/' . ltrim($path, '/');
}

function current_origin(): string {
    if (!empty($_SERVER['HTTP_HOST'])) {
        $scheme = is_https_request() ? 'https' : 'http';
        return $scheme . '://' . $_SERVER['HTTP_HOST'];
    }
    return base_url();
}

function json_response(array $payload, int $status = 200): never {
    http_response_code($status);
    header('Content-Type: application/json; charset=utf-8');
    header('Cache-Control: no-store');
    echo json_encode($payload, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
    exit;
}

function is_admin_logged_in(): bool {
    return !empty($_SESSION['saz_admin_id']) && !empty($_SESSION['saz_admin_username']);
}

function require_admin_json(): void {
    if (!is_admin_logged_in()) {
        json_response(['error' => 'Unauthorized administrator session.'], 401);
    }
}

function client_ip_hash(): string {
    $ip = $_SERVER['REMOTE_ADDR'] ?? '0.0.0.0';
    $cfg = app_config();
    $salt = (string)($cfg['app_secret'] ?? 'saz-beauty');
    return hash('sha256', $ip . '|' . $salt);
}

function validate_and_save_upload(array $file, string $subDir = 'products'): array {
    if (($file['error'] ?? UPLOAD_ERR_NO_FILE) !== UPLOAD_ERR_OK) {
        return ['ok' => false, 'error' => 'Upload failed or no file received.'];
    }
    if (($file['size'] ?? 0) > 5 * 1024 * 1024) {
        return ['ok' => false, 'error' => 'Image exceeds 5MB maximum limit.'];
    }
    $allowedSub = ['products', 'brands', 'banners'];
    if (!in_array($subDir, $allowedSub, true)) {
        $subDir = 'products';
    }
    $tmpPath = (string)($file['tmp_name'] ?? '');
    if (!is_uploaded_file($tmpPath)) {
        return ['ok' => false, 'error' => 'Invalid upload source.'];
    }

    $finfo = finfo_open(FILEINFO_MIME_TYPE);
    $mime = $finfo ? (string)finfo_file($finfo, $tmpPath) : '';
    if ($finfo) finfo_close($finfo);

    $mimeMap = [
        'image/jpeg' => 'jpg',
        'image/png' => 'png',
        'image/webp' => 'webp',
        'image/gif' => 'gif',
    ];
    if (!isset($mimeMap[$mime])) {
        return ['ok' => false, 'error' => 'Unsupported image type. Upload JPG, PNG, WebP, or GIF.'];
    }
    if (@getimagesize($tmpPath) === false) {
        return ['ok' => false, 'error' => 'Uploaded file is not a valid image.'];
    }

    $ext = $mimeMap[$mime];
    $targetDir = SAZ_ROOT . '/uploads/' . $subDir;
    if (!is_dir($targetDir)) {
        @mkdir($targetDir, 0755, true);
    }
    $filename = 'saz-' . date('YmdHis') . '-' . bin2hex(random_bytes(4)) . '.' . $ext;
    $dest = $targetDir . '/' . $filename;
    if (!move_uploaded_file($tmpPath, $dest)) {
        return ['ok' => false, 'error' => 'Unable to write uploaded image. Check uploads/ permissions.'];
    }
    @chmod($dest, 0644);
    return ['ok' => true, 'url' => '/uploads/' . $subDir . '/' . $filename];
}
