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

if (!empty($data['website_hp'])) {
    json_response(['ok' => true], 200);
}

$name = trim((string)($data['name'] ?? ''));
$email = trim((string)($data['email'] ?? ''));
$phone = trim((string)($data['phone'] ?? ''));
$subject = trim((string)($data['subject'] ?? 'Website Enquiry'));
$message = trim((string)($data['message'] ?? ''));

if (mb_strlen($name) < 2) {
    json_response(['ok' => false, 'error' => 'Please enter your name.'], 422);
}
if (!filter_var($email, FILTER_VALIDATE_EMAIL)) {
    json_response(['ok' => false, 'error' => 'Please enter a valid email address.'], 422);
}
if (mb_strlen($message) < 5) {
    json_response(['ok' => false, 'error' => 'Please enter a message with at least 5 characters.'], 422);
}

$stmt = db()->prepare("
    INSERT INTO contact_messages (name, email, phone, subject, message, status, admin_notes)
    VALUES (:name, :email, :phone, :subject, :message, 'new', '')
");
$stmt->execute([
    ':name' => mb_substr($name, 0, 140),
    ':email' => mb_substr($email, 0, 180),
    ':phone' => mb_substr($phone, 0, 60),
    ':subject' => mb_substr($subject ?: 'Website Enquiry', 0, 180),
    ':message' => mb_substr($message, 0, 4000),
]);
$newId = (int)db()->lastInsertId();

$settings = get_site_settings();
if (($settings['smtp_enabled'] ?? '0') === '1' && !empty($settings['notification_email'])) {
    $body = "New Contact Form Message (#{$newId})\n\n"
        . "Name: {$name}\n"
        . "Email: {$email}\n"
        . "Phone: " . ($phone ?: 'Not provided') . "\n"
        . "Subject: {$subject}\n\n"
        . "Message:\n{$message}\n";
    @send_smtp_notification($settings, (string)$settings['notification_email'], 'Contact Enquiry: ' . $subject, $body);
}

json_response(['ok' => true, 'id' => $newId], 201);
