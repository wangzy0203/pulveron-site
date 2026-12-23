<?php
declare(strict_types=1);

ini_set('display_errors', '0');
header('Content-Type: application/json; charset=utf-8');
header('Cache-Control: no-store, no-cache, must-revalidate');
header('X-Content-Type-Options: nosniff');

function respond(int $status, string $error = ''): void
{
    http_response_code($status);
    $result = ['ok' => $status === 200, 'success' => $status === 200];
    if ($error !== '') {
        $result['error'] = $error;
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
if (array_key_exists('website', $input) && $input['website'] !== '') {
    respond(400, 'invalid_request');
}

function field(array $input, string $key, int $max = 254): string
{
    $value = array_key_exists($key, $input) ? $input[$key] : '';
    if (!is_string($value) || !preg_match('/\A.{0,' . $max . '}\z/us', $value)) {
        respond(400, 'invalid_field');
    }
    if ($key === 'requirements') {
        $value = str_replace(["\r\n", "\r", "\0"], ["\n", "\n", ''], $value);
    } else {
        // Strip control characters first, then remove even nested encoded CR/LF.
        $value = preg_replace('/[\x00-\x1f\x7f\p{Zl}\p{Zp}]/u', '', $value);
        do {
            $value = preg_replace('/%(?:25)*0[ad]/i', '', $value, -1, $removed);
        } while ($removed);
    }
    return preg_replace('/^\s+|\s+$/u', '', $value);
}

$fields = [];
foreach (['name', 'email', 'company', 'phone', 'equipment', 'mineral'] as $key) {
    $fields[$key] = field($input, $key);
}
$fields['requirements'] = field($input, 'requirements', 4000);
if ($fields['name'] === '' || $fields['email'] === '' || $fields['requirements'] === '') {
    respond(400, 'missing_fields');
}
if (!filter_var($fields['email'], FILTER_VALIDATE_EMAIL)) {
    respond(400, 'invalid_email');
}

// Only a known selection can supply a subject. Prefilled mill names may be plural.
$categories = [
    'PV-RM European Raymond Mill' => 'PV-RM',
    'PV-UM Ring-Roller Ultrafine Mill' => 'PV-UM',
    'PV-VM Standard Vertical Roller Mill' => 'PV-VM',
    'PV-VMX Ultrafine Vertical Roller Mill' => 'PV-VMX',
    'Auxiliary Systems & Turnkey Lines' => 'Auxiliary Systems & Turnkey Lines',
    'Limestone, Dolomite & Construction Mineral Powder (80–400 Mesh)' => 'Limestone, Dolomite & Construction Mineral Powder',
    'Ground Calcium Carbonate (GCC) & White Calcite Fillers (325–2500 Mesh)' => 'Ground Calcium Carbonate (GCC) & White Calcite Fillers',
    'Talc, Kaolin & Barite Specialty Industrial Minerals (325–2000 Mesh)' => 'Talc, Kaolin & Barite Specialty Industrial Minerals',
    'Gypsum, Bentonite & Feldspar Dry Processing (80–400 Mesh)' => 'Gypsum, Bentonite & Feldspar Dry Processing',
    '' => 'general',
];
$equipment = preg_replace('/ Mills$/', ' Mill', $fields['equipment']);
if (!isset($categories[$equipment])) {
    respond(400, 'invalid_equipment');
}

function openInquiryLog(string $dir)
{
    if (@is_link($dir) || (!@is_dir($dir) && !@mkdir($dir, 0700) && !@is_dir($dir))) {
        return false;
    }
    $path = $dir . '/inquiries.jsonl';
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
    $line = json_encode($record, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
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
            $stream = openInquiryLog($dir);
            if ($stream) {
                if (appendRecord($stream, $record)) {
                    return $stream;
                }
                fclose($stream);
            }
        }
    } finally {
        umask($mask);
    }
    return false;
}

try {
    $id = bin2hex(random_bytes(16));
    $log = persist(['id' => $id, 'received_at' => gmdate('c'), 'fields' => $fields]);
} catch (Throwable $error) {
    $log = false;
}
if (!$log) {
    respond(500, 'storage_failed');
}

$accepted = false;
try {
    $headers = [
        'From' => 'PULVERON Website <no-reply@pulveron.com>',
        'Reply-To' => $fields['email'],
        'MIME-Version' => '1.0',
        'Content-Type' => 'text/plain; charset=UTF-8',
        'Content-Transfer-Encoding' => 'quoted-printable',
    ];
    $subject = 'PULVERON | Engineering Inquiry | ' . $categories[$equipment];
    $body = [
        'Full Name: ' . $fields['name'],
        'Work Email: ' . $fields['email'],
        'Company & Country: ' . $fields['company'],
        'WhatsApp / Phone: ' . $fields['phone'],
        'Equipment Series or Solution: ' . $fields['equipment'],
        'Raw Mineral & Target Fineness (Mesh / D97): ' . $fields['mineral'],
        'Required Output (t/h) & Project Notes:',
        $fields['requirements'],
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
