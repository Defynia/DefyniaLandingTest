<?php
// Formulario de contacto de defynia (Hostinger, PHP 8+ con pdo_sqlite).
// Orden de defensa: método → límites (global y por IP) → captcha → campo trampa → validación y filtrado → correo.
// Configuración: edita CONFIG abajo, o crea contacto.local.php junto a este archivo que devuelva un array con
// las claves a sobrescribir (no lo subas al repositorio si lleva secretos). Ver PLAN.md › «Pasos al subir a Hostinger».
declare(strict_types=1);

const CONFIG = [
    'contact_to'        => '',          // correo que recibe las solicitudes (pendiente)
    'mail_from'         => '',          // remitente del dominio, p. ej. no-reply@tudominio.com
    'turnstile_secret'  => '',          // clave secreta de Cloudflare Turnstile
    'captcha_required'  => true,        // nunca false en producción
    'global_max'        => 5,           // intentos totales…
    'global_window'     => 300,         // …por 5 minutos (protege de ataques distribuidos desde muchas IP/países)
    'ip_max'            => 5,           // intentos por IP…
    'ip_window'         => 86400,       // …por 24 horas
    'ip_header'         => 'REMOTE_ADDR', // 'HTTP_CF_CONNECTING_IP' solo si el sitio va detrás de Cloudflare
    'data_dir'          => __DIR__ . '/../contacto-data', // fuera de public_html; debe poder escribirse
    'mail_dry_run'      => false,       // true: escribe el correo en data_dir/outbox.log en vez de enviarlo (pruebas)
];

$cfg = CONFIG;
if (is_file(__DIR__ . '/contacto.local.php')) {
    $cfg = array_replace($cfg, (array) require __DIR__ . '/contacto.local.php');
}

header('Content-Type: application/json; charset=utf-8');
header('X-Content-Type-Options: nosniff');
header('Cache-Control: no-store');

function reply(int $code, array $body, array $headers = []): never {
    http_response_code($code);
    foreach ($headers as $h) header($h);
    echo json_encode($body, JSON_UNESCAPED_UNICODE);
    exit;
}

if (($_SERVER['REQUEST_METHOD'] ?? '') !== 'POST') {
    reply(405, ['error' => 'Método no permitido.'], ['Allow: POST']);
}
if ($cfg['contact_to'] === '' || ($cfg['captcha_required'] && $cfg['turnstile_secret'] === '')) {
    reply(503, ['error' => 'El formulario todavía no está configurado. Escríbenos por correo o teléfono.']);
}

// ── 1. Límites (antes de cualquier trabajo caro). La IP se guarda como hash: no se almacena en claro.
$ip = (string) ($_SERVER[$cfg['ip_header']] ?? $_SERVER['REMOTE_ADDR'] ?? '');
$ip = trim(explode(',', $ip)[0]);
if (filter_var($ip, FILTER_VALIDATE_IP) === false) $ip = (string) ($_SERVER['REMOTE_ADDR'] ?? '0.0.0.0');

if (!is_dir($cfg['data_dir']) && !mkdir($cfg['data_dir'], 0700, true) && !is_dir($cfg['data_dir'])) {
    reply(500, ['error' => 'No pudimos procesar tu solicitud. Intenta más tarde.']);
}
// Si la carpeta de datos quedó dentro del sitio, se bloquea su acceso web.
$deny = $cfg['data_dir'] . '/.htaccess';
if (!is_file($deny)) @file_put_contents($deny, "Require all denied\n");

$saltFile = $cfg['data_dir'] . '/salt';
if (!is_file($saltFile)) file_put_contents($saltFile, bin2hex(random_bytes(32)), LOCK_EX);
$ipHash = hash('sha256', trim((string) file_get_contents($saltFile)) . '|' . $ip);

try {
    $db = new PDO('sqlite:' . $cfg['data_dir'] . '/limites.sqlite', null, null, [PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION]);
    $db->exec('PRAGMA busy_timeout = 3000');
    $db->exec('CREATE TABLE IF NOT EXISTS intentos (ip TEXT NOT NULL, ts INTEGER NOT NULL)');
    $db->exec('CREATE INDEX IF NOT EXISTS intentos_ts ON intentos (ts)');
    $now = time();
    $db->exec('BEGIN IMMEDIATE'); // serializa el conteo: dos envíos simultáneos no pueden pasar ambos el límite
    $db->prepare('DELETE FROM intentos WHERE ts < ?')->execute([$now - max($cfg['ip_window'], $cfg['global_window'])]);
    $count = function (string $sql, array $args) use ($db): int { $st = $db->prepare($sql); $st->execute($args); return (int) $st->fetchColumn(); };
    $global = $count('SELECT COUNT(*) FROM intentos WHERE ts >= ?', [$now - $cfg['global_window']]);
    $perIp = $count('SELECT COUNT(*) FROM intentos WHERE ip = ? AND ts >= ?', [$ipHash, $now - $cfg['ip_window']]);
    if ($global >= $cfg['global_max']) {
        $db->exec('COMMIT');
        reply(429, ['error' => 'Estamos recibiendo muchas solicitudes. Intenta de nuevo en unos minutos.'], ['Retry-After: ' . $cfg['global_window']]);
    }
    if ($perIp >= $cfg['ip_max']) {
        $db->exec('COMMIT');
        reply(429, ['error' => 'Alcanzaste el límite de solicitudes por hoy. Escríbenos por correo o teléfono.'], ['Retry-After: ' . $cfg['ip_window']]);
    }
    $db->prepare('INSERT INTO intentos (ip, ts) VALUES (?, ?)')->execute([$ipHash, $now]); // cuenta el intento, sea válido o no
    $db->exec('COMMIT');
} catch (Throwable $e) {
    error_log('[contacto] límites: ' . $e->getMessage());
    reply(500, ['error' => 'No pudimos procesar tu solicitud. Intenta más tarde.']);
}

// ── 2. Captcha (Cloudflare Turnstile)
if ($cfg['captcha_required']) {
    $token = (string) ($_POST['cf-turnstile-response'] ?? '');
    if ($token === '' || strlen($token) > 2048) reply(403, ['error' => 'Completa la verificación de seguridad.']);
    $ctx = stream_context_create(['http' => [
        'method' => 'POST', 'timeout' => 8,
        'header' => "Content-Type: application/x-www-form-urlencoded\r\n",
        'content' => http_build_query(['secret' => $cfg['turnstile_secret'], 'response' => $token, 'remoteip' => $ip]),
    ]]);
    $res = json_decode((string) @file_get_contents('https://challenges.cloudflare.com/turnstile/v0/siteverify', false, $ctx), true);
    if (empty($res['success'])) reply(403, ['error' => 'No pudimos verificar que eres una persona. Recarga la página e intenta de nuevo.']);
}

// ── 3. Campo trampa: un bot lo llena; se le responde como si todo saliera bien y no se envía nada.
if (trim((string) ($_POST['sitio_web'] ?? '')) !== '') reply(200, ['ok' => true]);

// ── 4. Validación y filtrado
function clean(string $v, int $max): string {
    $v = strip_tags($v);
    $v = preg_replace('/[^\P{C}\n\t]/u', '', $v) ?? '';   // quita caracteres de control (conserva saltos de línea)
    return mb_substr(trim($v), 0, $max);
}
$in = fn(string $k) => is_string($_POST[$k] ?? null) ? $_POST[$k] : '';
$f = [
    'nombre'   => clean($in('nombre'), 80),
    'empresa'  => clean($in('empresa'), 120),
    'correo'   => clean($in('correo'), 160),
    'telefono' => clean($in('telefono'), 20),
    'sector'   => clean($in('sector'), 20),
    'mensaje'  => clean($in('mensaje'), 2000),
];
$errors = [];
if (mb_strlen($f['nombre']) < 2) $errors[] = 'nombre';
if (mb_strlen($f['empresa']) < 2) $errors[] = 'empresa';
if (filter_var($f['correo'], FILTER_VALIDATE_EMAIL) === false) $errors[] = 'correo';
if ($f['telefono'] !== '' && !preg_match('/^[0-9 +()\-]{7,20}$/', $f['telefono'])) $errors[] = 'telefono';
if (!in_array($f['sector'], ['Gobierno', 'Finanzas', 'Industria', 'Retail', 'Otro'], true)) $errors[] = 'sector';
if (mb_strlen($f['mensaje']) < 10) $errors[] = 'mensaje';
// Saltos de línea en campos de una línea = intento de inyectar cabeceras de correo.
foreach (['nombre', 'empresa', 'correo', 'telefono'] as $k) if (preg_match('/[\r\n]/', $f[$k])) $errors[] = $k;
if ($errors) reply(400, ['error' => 'Revisa los datos del formulario.', 'campos' => array_values(array_unique($errors))]);

// Filtro de contenido: patrones típicos de inyección SQL o de scripts. Los datos nunca tocan una consulta SQL
// (los límites usan consultas preparadas), pero se rechazan para que no lleguen a otros sistemas (CRM, hojas, correo).
$attack = '/\b(union\s+(all\s+)?select|select\s+[\w\*,\s]+\s+from|insert\s+into|drop\s+(table|database)|delete\s+from|update\s+\w+\s+set|truncate\s+table|exec(ute)?\s*\(|xp_cmdshell|information_schema|sleep\s*\(\s*\d|benchmark\s*\(|waitfor\s+delay)\b'
        . '|[\'"]\s*(or|and)\s+[\'"]?\w+[\'"]?\s*=\s*[\'"]?\w+|;\s*--|\/\*.*\*\/|<\s*script|javascript\s*:/i';
foreach (array_keys($f) as $k) {
    // Se revisa el texto tal como llegó: strip_tags ya habría borrado un <script> sin avisar.
    if (preg_match($attack, $in($k))) reply(400, ['error' => 'Tu mensaje contiene texto no permitido. Reescríbelo sin código, por favor.']);
}

// ── 5. Envío del correo (texto plano, cabeceras fijas; el correo de la persona solo va en Reply-To ya validado)
$body = "Nueva solicitud de diagnóstico\n\n"
      . "Nombre: {$f['nombre']}\nEmpresa: {$f['empresa']}\nCorreo: {$f['correo']}\n"
      . 'Teléfono: ' . ($f['telefono'] ?: '—') . "\nSector: {$f['sector']}\n\nMensaje:\n{$f['mensaje']}\n";
$from = $cfg['mail_from'] ?: ('no-reply@' . preg_replace('/[^a-z0-9.\-]/i', '', $_SERVER['SERVER_NAME'] ?? 'localhost'));
$headers = "From: defynia <{$from}>\r\nReply-To: {$f['correo']}\r\nContent-Type: text/plain; charset=UTF-8\r\nX-Mailer: defynia";
$subject = '=?UTF-8?B?' . base64_encode('Solicitud de diagnóstico — ' . $f['empresa']) . '?=';

if ($cfg['mail_dry_run']) {
    file_put_contents($cfg['data_dir'] . '/outbox.log', "To: {$cfg['contact_to']}\n{$headers}\nSubject: {$subject}\n\n{$body}\n-----\n", FILE_APPEND | LOCK_EX);
    $sent = true;
} else {
    $sent = mail($cfg['contact_to'], $subject, $body, $headers);
}
if (!$sent) {
    error_log('[contacto] mail() falló');
    reply(500, ['error' => 'No pudimos enviar tu solicitud. Escríbenos por correo o teléfono.']);
}
reply(200, ['ok' => true]);
