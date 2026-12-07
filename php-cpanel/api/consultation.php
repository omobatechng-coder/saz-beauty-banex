<?php
declare(strict_types=1);

require_once dirname(__DIR__) . '/includes/bootstrap.php';
if (!is_app_installed()) {
    json_response(['ok' => false, 'error' => 'Application not installed.'], 503);
}
require_once dirname(__DIR__) . '/includes/db.php';
require_once dirname(__DIR__) . '/includes/mailer.php';

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    json_response(['ok' => false, 'error' => 'Method not allowed.'], 405);
}

$raw = file_get_contents('php://input') ?: '';
$data = json_decode($raw, true);
if (!is_array($data)) {
    $data = $_POST;
}

if (!verify_csrf((string)($data['csrf_token'] ?? ''))) {
    json_response(['ok' => false, 'error' => 'Security token expired. Please refresh the page and try again.'], 403);
}

// Honeypot check
if (!empty($data['website_hp'])) {
    json_response(['ok' => true], 200);
}

$name = trim((string)($data['customer_name'] ?? ''));
$phone = trim((string)($data['phone'] ?? ''));
$email = trim((string)($data['email'] ?? ''));
$skinType = trim((string)($data['skin_type'] ?? ''));
$concerns = is_array($data['concerns'] ?? null) ? array_values(array_filter(array_map('strval', $data['concerns']))) : [];
$routine = trim((string)($data['current_routine'] ?? ''));
$goals = trim((string)($data['goals'] ?? ''));
$preferred = trim((string)($data['preferred_contact'] ?? 'WhatsApp'));

if (mb_strlen($name) < 2) {
    json_response(['ok' => false, 'error' => 'Please enter your full name.'], 422);
}
if (mb_strlen($phone) < 7) {
    json_response(['ok' => false, 'error' => 'Please enter a valid WhatsApp or phone number.'], 422);
}
if ($email !== '' && !filter_var($email, FILTER_VALIDATE_EMAIL)) {
    json_response(['ok' => false, 'error' => 'Please enter a valid email address or leave it blank.'], 422);
}
if ($skinType === '') {
    json_response(['ok' => false, 'error' => 'Please select your skin type.'], 422);
}

$stmt = db()->prepare("
    INSERT INTO consultation_requests
      (name, phone, email, skin_type, concerns, sensitivity, current_routine, goals, status, admin_notes)
    VALUES
      (:name, :phone, :email, :skin, :concerns, :pref, :routine, :goals, 'new', '')
");
$stmt->execute([
    ':name' => mb_substr($name, 0, 140),
    ':phone' => mb_substr($phone, 0, 60),
    ':email' => mb_substr($email, 0, 160),
    ':skin' => mb_substr($skinType, 0, 80),
    ':concerns' => json_encode($concerns, JSON_UNESCAPED_UNICODE),
    ':pref' => mb_substr($preferred, 0, 80),
    ':routine' => mb_substr($routine, 0, 2000),
    ':goals' => mb_substr($goals, 0, 2000),
]);
$newId = (int)db()->lastInsertId();

// Optional SMTP notification if configured in Admin Settings
$settings = get_site_settings();
if (($settings['smtp_enabled'] ?? '0') === '1' && !empty($settings['notification_email'])) {
    $body = "New Free Skincare Consultation Request (#{$newId})\n\n"
        . "Name: {$name}\n"
        . "Phone / WhatsApp: {$phone}\n"
        . "Email: " . ($email ?: 'Not provided') . "\n"
        . "Skin Type: {$skinType}\n"
        . "Concerns: " . (empty($concerns) ? 'None selected' : implode(', ', $concerns)) . "\n"
        . "Current Routine: " . ($routine ?: 'Not provided') . "\n"
        . "Goals: " . ($goals ?: 'Not provided') . "\n"
        . "Preferred Contact: {$preferred}\n";
    @send_smtp_notification($settings, (string)$settings['notification_email'], 'New Skincare Consultation Request — ' . $name, $body);
}

json_response(['ok' => true, 'id' => $newId], 201);
