<?php
declare(strict_types=1);

/**
 * Lightweight, zero-dependency SMTP client for cPanel PHP 8.2+ shared hosting.
 * Sends optional email notifications when SMTP settings are configured in Admin Settings.
 * Never blocks form storage in MySQL if SMTP is unconfigured or unreachable.
 */
function send_smtp_notification(array $settings, string $subject, string $bodyText): array {
    if (($settings['smtp_enabled'] ?? '0') !== '1') {
        return ['sent' => false, 'reason' => 'SMTP notifications disabled'];
    }
    $host = trim((string)($settings['smtp_host'] ?? ''));
    $port = (int)($settings['smtp_port'] ?? 587);
    $enc = strtolower(trim((string)($settings['smtp_encryption'] ?? 'tls')));
    $user = trim((string)($settings['smtp_username'] ?? ''));
    $pass = (string)($settings['smtp_password'] ?? '');
    $fromEmail = trim((string)($settings['smtp_from_email'] ?? $user));
    $fromName = trim((string)($settings['smtp_from_name'] ?? 'SAZ BEAUTY BANEX'));
    $toEmail = trim((string)($settings['notification_email'] ?? $fromEmail));

    if ($host === '' || $fromEmail === '' || $toEmail === '') {
        return ['sent' => false, 'reason' => 'SMTP settings incomplete'];
    }

    $remote = ($enc === 'ssl' ? 'ssl://' : 'tcp://') . $host . ':' . $port;
    $fp = @stream_socket_client($remote, $errno, $errstr, 8);
    if (!$fp) {
        return ['sent' => false, 'reason' => "Connection failed: {$errstr}"];
    }
    stream_set_timeout($fp, 8);

    $read = static function () use ($fp): string {
        $resp = '';
        while (($line = fgets($fp, 515)) !== false) {
            $resp .= $line;
            if (isset($line[3]) && $line[3] === ' ') break;
        }
        return $resp;
    };
    $cmd = static function (string $c) use ($fp, $read): string {
        fwrite($fp, $c . "\r\n");
        return $read();
    };

    try {
        $read(); // banner
        $ehloHost = $_SERVER['SERVER_NAME'] ?? 'sazbeautycosmetic.com.ng';
        $cmd("EHLO {$ehloHost}");

        if ($enc === 'tls') {
            $tlsResp = $cmd('STARTTLS');
            if (str_starts_with($tlsResp, '220')) {
                @stream_socket_enable_crypto($fp, true, STREAM_CRYPTO_METHOD_TLS_CLIENT);
                $cmd("EHLO {$ehloHost}");
            }
        }

        if ($user !== '' && $pass !== '') {
            $authResp = $cmd('AUTH LOGIN');
            if (str_starts_with($authResp, '334')) {
                $cmd(base64_encode($user));
                $passResp = $cmd(base64_encode($pass));
                if (!str_starts_with($passResp, '235')) {
                    fclose($fp);
                    return ['sent' => false, 'reason' => 'SMTP authentication rejected'];
                }
            }
        }

        $cmd("MAIL FROM:<{$fromEmail}>");
        $cmd("RCPT TO:<{$toEmail}>");
        $dataResp = $cmd('DATA');
        if (!str_starts_with($dataResp, '354')) {
            fclose($fp);
            return ['sent' => false, 'reason' => 'SMTP DATA rejected'];
        }

        $safeSubject = str_replace(["\r", "\n"], '', $subject);
        $safeFromName = str_replace(["\r", "\n", '"'], '', $fromName);
        $headers = [
            "Date: " . date('r'),
            "From: \"{$safeFromName}\" <{$fromEmail}>",
            "To: <{$toEmail}>",
            "Subject: =?UTF-8?B?" . base64_encode($safeSubject) . "?=",
            "MIME-Version: 1.0",
            "Content-Type: text/plain; charset=UTF-8",
            "Content-Transfer-Encoding: 8bit",
        ];
        $escapedBody = preg_replace('/^\./m', '..', str_replace("\r\n", "\n", $bodyText));
        $payload = implode("\r\n", $headers) . "\r\n\r\n" . str_replace("\n", "\r\n", (string)$escapedBody) . "\r\n.";
        $sendResp = $cmd($payload);
        $cmd('QUIT');
        fclose($fp);

        return ['sent' => str_starts_with($sendResp, '250'), 'reason' => trim($sendResp)];
    } catch (Throwable $e) {
        @fclose($fp);
        return ['sent' => false, 'reason' => $e->getMessage()];
    }
}
