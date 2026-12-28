<?php
declare(strict_types=1);

ini_set('display_errors', '0');
header('Content-Type: application/json; charset=utf-8');
header('Cache-Control: no-store, no-cache, must-revalidate');
header('X-Content-Type-Options: nosniff');

function respond(int $status, string $error = '', ?int $retryFrom = null): void
{
    http_response_code($status);
    $result = ['ok' => $status === 200, 'success' => $status === 200];
    if ($error !== '') {
        $result['error'] = $error;
        $messages = [
            'validation_error' => 'Please enter a valid Email or a WhatsApp / Phone number so we can reply.',
            'fast_submit_retry' => 'Please wait a second and click Send again to confirm your request.',
            'rate_limit_error' => 'Too many submissions from this connection. Please wait a few minutes or contact sales@pulveron.com or WhatsApp +86 175 0399 6333.',
            'fallback_error' => 'We could not submit the form right now. Please email sales@pulveron.com or message us on WhatsApp at +86 175 0399 6333.',
        ];
        $result['message'] = $messages[$error] ?? $messages['fallback_error'];
    }
    if ($retryFrom !== null) {
        $result['retry_from_ms'] = $retryFrom;
    }
    echo json_encode($result);
    exit;
}

if (($_SERVER['REQUEST_METHOD'] ?? '') !== 'POST') {
    header('Allow: POST');
    respond(405, 'method_not_allowed');
}

$limit = 98304;
if (($_SERVER['CONTENT_LENGTH'] ?? 0) > $limit || $_FILES) {
    respond(400, 'invalid_request');
}
$type = strtolower(trim(explode(';', $_SERVER['CONTENT_TYPE'] ?? '')[0]));
if ($type === 'application/json') {
    $json = file_get_contents('php://input', false, null, 0, $limit + 1);
    if ($json === false || strlen($json) > $limit || !is_object($object = json_decode($json, false, 8))) {
        respond(400, 'invalid_json');
    }
    $input = (array) $object;
} elseif ($type === 'application/x-www-form-urlencoded' || $type === 'multipart/form-data' || $type === '') {
    $input = $_POST;
} else {
    respond(400, 'invalid_request');
}

function field(array $input, string $key, int $max = 254): string
{
    $value = array_key_exists($key, $input) ? $input[$key] : '';
    if (!is_string($value) || !preg_match('/\A.{0,' . $max . '}\z/us', $value)) {
        respond(400, 'invalid_field');
    }
    if ($key === 'message') {
        $value = str_replace(["\r\n", "\r", "\0"], ["\n", "\n", ''], $value);
    } else {
        // Never repair a malformed contact into a different address or number.
        $clean = preg_replace('/[\p{Cc}\p{Zl}\p{Zp}]/u', '', $value);
        do {
            $clean = preg_replace('/%(?:25)*0[ad]/i', '', $clean, -1, $removed);
        } while ($removed);
        if ($clean !== $value) {
            if ($key === 'email' || $key === 'whatsapp') {
                respond(422, 'validation_error');
            }
            return '';
        }
    }
    return preg_replace('/^\s+|\s+$/u', '', $value);
}

function pageUrl(string $url): string
{
    $parts = parse_url($url);
    $path = $parts['path'] ?? '';
    if (($parts['scheme'] ?? '') !== 'https' || ($parts['host'] ?? '') !== 'pulveron.com'
        || !preg_match('~^/(?:[a-z0-9-]+/)*$~D', $path)) {
        return 'https://pulveron.com/contact/';
    }
    return 'https://pulveron.com' . $path;
}

$now = (int) floor(microtime(true) * 1000);
$loaded = $input['form_loaded_at'] ?? '';
if (is_int($loaded)) {
    $loaded = (string) $loaded;
}
$elapsed = is_string($loaded) && preg_match('/^[1-9][0-9]{12}$/D', $loaded) ? $now - (int) $loaded : null;
$flag = '';
if (array_key_exists('website', $input) && $input['website'] !== '') {
    // Quarantine even if the bot omitted or malformed every other field.
    $flag = 'honeypot';
    $fields = $input;
} else {
    $email = field($input, 'email');
    $phone = field($input, 'whatsapp', 64);
    if (($email === '' && $phone === '')
        || ($email !== '' && !filter_var($email, FILTER_VALIDATE_EMAIL))
        || ($phone !== '' && (!preg_match('/^\+?[0-9 ().-]+$/D', $phone) || strlen(preg_replace('/\D/', '', $phone)) < 6))) {
        respond(422, 'validation_error');
    }
    $product = field($input, 'inferred_product', 120);
    if (strlen($product) > 180 || !preg_match('~^[\p{L}\p{N}][\p{L}\p{N} &(),./+–-]*$~uD', $product)) {
        $product = '';
    }
    $fields = [
        'name' => field($input, 'name'),
        'email' => $email,
        'whatsapp' => $phone,
        'message' => field($input, 'message', 4000),
        'page_url' => pageUrl(field($input, 'page_url', 2048)),
        'page_lang' => 'en',
        'inferred_product' => $product,
        'form_loaded_at' => $loaded,
        'website' => '',
    ];
    if ($elapsed === null || $elapsed < 2000) {
        $flag = 'fast_submit';
    }
}

function openPrivateFile(string $dir, string $filename)
{
    if (@is_link($dir) || (!@is_dir($dir) && !@mkdir($dir, 0700) && !@is_dir($dir))) {
        return false;
    }
    $path = $dir . '/' . $filename;
    if (!@chmod($dir, 0700) || @is_link($path) || (file_exists($path) && !is_file($path))) {
        return false;
    }
    $stream = @fopen($path, 'ab');
    if ($stream && !@chmod($path, 0600)) {
        fclose($stream);
        return false;
    }
    return $stream;
}

function appendRecord($stream, array $record): bool
{
    $line = json_encode($record, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES | JSON_INVALID_UTF8_SUBSTITUTE);
    if ($line === false || !@flock($stream, LOCK_EX)) {
        return false;
    }
    try {
        $line .= "\n";
        $before = fstat($stream);
        if (!$before) {
            return false;
        }
        if (@fwrite($stream, $line) === strlen($line) && @fflush($stream)
            && (!function_exists('fsync') || @fsync($stream))) {
            return true;
        }
        @ftruncate($stream, $before['size']);
        return false;
    } finally {
        flock($stream, LOCK_UN);
    }
}

// Serialize the check and reservation across PHP workers. Replace the rolling
// window atomically and release its lock before calling the mail transport.
function storeValid(string $dir, array $record)
{
    $lock = openPrivateFile($dir, 'rate-limit.lock');
    if (!$lock || !@flock($lock, LOCK_EX)) {
        return false;
    }
    try {
        $path = $dir . '/rate-limit.json';
        if (is_link($path)) {
            throw new RuntimeException('rate_storage');
        }
        $window = file_exists($path) ? json_decode(file_get_contents($path), true, 8, JSON_THROW_ON_ERROR) : [];
        $now = (int) floor(microtime(true) * 1000);
        foreach ($window as $key => $times) {
            $recent = array_values(array_filter($times, static function ($time) use ($now) {
                return $time > $now - 300000;
            }));
            if ($recent) {
                $window[$key] = $recent;
            } else {
                unset($window[$key]);
            }
        }
        // Do not trust a client-supplied forwarding header.
        $ip = hash('sha256', (string) @inet_pton($_SERVER['REMOTE_ADDR'] ?? ''));
        $times = $window[$ip] ?? [];
        if (count($times) >= 5) {
            $retry = max(1, (int) ceil(($times[0] + 300000 - $now) / 1000));
            $record['flag'] = 'rate_limit';
            $record['retry_after'] = $retry;
            $stream = openPrivateFile($dir, 'quarantine.jsonl');
            if (!$stream || !appendRecord($stream, $record)) {
                throw new RuntimeException('quarantine_storage');
            }
            return [$stream, $retry];
        }

        $stream = openPrivateFile($dir, 'inquiries.jsonl');
        if (!$stream) {
            return false;
        }
        $window[$ip][] = $now;
        $json = json_encode($window, JSON_THROW_ON_ERROR);
        $tmp = $path . '.' . $record['id'];
        if (@file_put_contents($tmp, $json, LOCK_EX) !== strlen($json)) {
            @unlink($tmp);
            return false;
        }
        if (!appendRecord($stream, $record)) {
            @unlink($tmp);
            return false;
        }
        if (!@rename($tmp, $path)) {
            @unlink($tmp);
            appendRecord($stream, ['id' => $record['id'], 'mail_accepted' => false]);
            throw new RuntimeException('rate_storage');
        }
        return [$stream, 0];
    } finally {
        flock($lock, LOCK_UN);
        fclose($lock);
    }
}

function persist(array $record)
{
    $root = realpath(($_SERVER['DOCUMENT_ROOT'] ?? '') ?: dirname(__DIR__));
    $dirs = [];
    if ($root && dirname($root) !== $root && basename($root) !== 'pulveron-inquiries') {
        $dirs[] = dirname($root) . '/pulveron-inquiries';
    }
    $fallback = __DIR__ . '/.logs';
    $rules = @file_get_contents($fallback . '/.htaccess');
    if ($rules && strpos($rules, 'Require all denied') !== false && strpos($rules, 'Deny from all') !== false) {
        $dirs[] = $fallback;
    }
    $mask = umask(0077);
    try {
        foreach ($dirs as $dir) {
            if (isset($record['flag'])) {
                $stream = openPrivateFile($dir, 'quarantine.jsonl');
                if ($stream && appendRecord($stream, $record)) {
                    return [$stream, 0];
                }
            } else {
                $result = storeValid($dir, $record);
                if ($result) {
                    return $result;
                }
            }
        }
    } finally {
        umask($mask);
    }
    return false;
}

try {
    $id = bin2hex(random_bytes(16));
    $submitted = gmdate('c');
    $record = ['id' => $id, 'received_at' => $submitted, 'elapsed_ms' => $elapsed, 'fields' => $fields];
    if ($flag !== '') {
        $record['flag'] = $flag;
    }
    $stored = persist($record);
} catch (Throwable $error) {
    $stored = false;
}
if (!$stored) {
    respond(500, 'storage_failed');
}
[$log, $retry] = $stored;
if ($flag !== '' || $retry) {
    fclose($log);
    if ($retry) {
        header('Retry-After: ' . $retry);
        respond(429, 'rate_limit_error');
    }
    if ($flag === 'fast_submit') {
        // A missing timer or a client clock ahead of PHP would otherwise block every retry.
        respond(422, 'fast_submit_retry', $elapsed === null || $elapsed < 0 ? $now : null);
    }
    respond(200);
}

// Each encoded word fits RFC 2047, with no line breaks in mail()'s subject.
function encodedSubject(string $subject): string
{
    $words = [];
    $word = '';
    foreach (preg_split('//u', $subject, -1, PREG_SPLIT_NO_EMPTY) as $char) {
        if (strlen($word . $char) > 45) {
            $words[] = '=?UTF-8?B?' . base64_encode($word) . '?=';
            $word = '';
        }
        $word .= $char;
    }
    $words[] = '=?UTF-8?B?' . base64_encode($word) . '?=';
    return implode(' ', $words);
}

$accepted = false;
try {
    $sender = 'PULVERON Website <no-reply@pulveron.com>';
    $headers = [
        'From' => $sender,
        'Reply-To' => $sender,
        'MIME-Version' => '1.0',
        'Content-Type' => 'text/plain; charset=UTF-8',
        'Content-Transfer-Encoding' => 'quoted-printable',
    ];
    $subject = encodedSubject('[PULVERON Inquiry] ' . ($product !== '' ? $product : 'General') . ' — ' . ($email ?: $phone));
    $body = [
        'Note: Reply directly to Buyer Email or WhatsApp below (do not reply to no-reply@pulveron.com).',
        '',
        'Buyer Email: ' . ($email ?: '(not provided)'),
        'WhatsApp / Phone: ' . ($phone ?: '(not provided)'),
        'Buyer Name: ' . ($fields['name'] !== '' ? $fields['name'] : '(not provided)'),
        'Language / Page URL: ' . $fields['page_lang'] . ' | ' . $fields['page_url'],
        'Product / Model (Page Context): ' . ($product !== '' ? $product : 'General (verify with buyer)'),
        'Inquiry ID: ' . $id,
        'Submitted (UTC): ' . $submitted,
        '',
        'Message:',
        $fields['message'] !== '' ? str_replace("\n", "\r\n", $fields['message']) : '(empty)',
    ];
    $message = quoted_printable_encode(implode("\r\n", $body));
    $accepted = function_exists('mail') && @mail('sales@pulveron.com', $subject, $message, $headers);
} catch (Throwable $error) {
    $accepted = false;
}
// Append the outcome by ID without holding a lock during mail delivery.
if (!appendRecord($log, ['id' => $id, 'mail_accepted' => $accepted])) {
    error_log('PULVERON mail_accepted=' . ($accepted ? 'true' : 'false') . ' id=' . $id);
}
fclose($log);
respond(200);
