// Prueba de contacto.php con el servidor de PHP: método, captcha, campo trampa, filtrado, límites global y por IP.
// Uso: node LandingDefy-Anime/tests/contacto.test.mjs   (requiere `php` en el PATH con pdo_sqlite y mbstring)
import { spawn } from 'node:child_process';
import { mkdtempSync, copyFileSync, writeFileSync, readFileSync, existsSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import assert from 'node:assert/strict';

const here = dirname(fileURLToPath(import.meta.url));
const dir = mkdtempSync(join(tmpdir(), 'contacto-'));
const data = join(dir, 'data');
copyFileSync(join(here, '..', 'contacto.php'), join(dir, 'contacto.php'));
const setConfig = (over) => writeFileSync(join(dir, 'contacto.local.php'), `<?php return ${phpArray({
  contact_to: 'ventas@example.com', mail_from: 'no-reply@example.com', turnstile_secret: '', captcha_required: false,
  ip_header: 'HTTP_X_TEST_IP', data_dir: data.replaceAll('\\', '/'), mail_dry_run: true, ...over,
})};`);
function phpArray(o) {
  return '[' + Object.entries(o).map(([k, v]) => `'${k}' => ${typeof v === 'string' ? `'${v}'` : JSON.stringify(v)}`).join(', ') + ']';
}
const resetLimits = () => { for (const f of ['limites.sqlite', 'limites.sqlite-journal', 'outbox.log']) if (existsSync(join(data, f))) rmSync(join(data, f)); };

const PORT = 8790;
const php = spawn('php', ['-S', `127.0.0.1:${PORT}`, '-t', dir], { stdio: 'ignore' });
await new Promise((r) => setTimeout(r, 900));

const good = { nombre: 'Ana López', empresa: 'Grupo Ejemplo', correo: 'ana@ejemplo.com', telefono: '+52 55 1234 5678', sector: 'Finanzas', mensaje: 'Queremos revisar el firewall de 3 sucursales.' };
async function post(fields, ip = '203.0.113.1', method = 'POST') {
  const res = await fetch(`http://127.0.0.1:${PORT}/contacto.php`, {
    method, headers: { 'X-Test-IP': ip }, body: method === 'POST' ? new URLSearchParams(fields) : undefined,
  });
  return { status: res.status, body: await res.json().catch(() => ({})) };
}

const results = [];
const check = async (name, fn) => {
  try { await fn(); results.push(['OK  ', name]); } catch (e) { results.push(['FAIL', `${name}: ${e.message.split('\n')[0]}`]); }
};

try {
  setConfig({ global_max: 100 });
  await check('GET responde 405', async () => assert.equal((await post({}, '1.1.1.1', 'GET')).status, 405));
  await check('envío válido responde 200 y llega al buzón', async () => {
    resetLimits();
    assert.equal((await post(good)).status, 200);
    assert.match(readFileSync(join(data, 'outbox.log'), 'utf8'), /Grupo Ejemplo/);
  });
  await check('campo trampa: 200 falso y no se envía nada', async () => {
    resetLimits();
    assert.equal((await post({ ...good, sitio_web: 'http://spam' })).status, 200);
    assert.equal(existsSync(join(data, 'outbox.log')), false);
  });
  await check('correo inválido responde 400 y marca el campo', async () => {
    const r = await post({ ...good, correo: 'no-es-correo' }, '203.0.113.2');
    assert.equal(r.status, 400); assert.deepEqual(r.body.campos, ['correo']);
  });
  await check('sector fuera de la lista responde 400', async () => assert.equal((await post({ ...good, sector: "x' OR 1=1" }, '203.0.113.3')).status, 400));
  for (const [i, msg] of ["Hola' OR '1'='1", 'test; DROP TABLE usuarios; --', 'UNION SELECT password FROM users', '<script>alert(1)</script> hola hola', 'algo SLEEP(5) mas texto'].entries()) {
    await check(`filtro de inyección: «${msg}» → 400`, async () => assert.equal((await post({ ...good, mensaje: msg }, `203.0.113.${10 + i}`)).status, 400));
  }
  await check('texto normal con palabras parecidas pasa (sin falsos positivos)', async () => {
    assert.equal((await post({ ...good, mensaje: 'Queremos seleccionar un proveedor; actualizar la red y borrar equipos viejos -- urgente.' }, '203.0.113.30')).status, 200);
  });
  await check('salto de línea en el nombre (inyección de cabeceras) → 400', async () => assert.equal((await post({ ...good, nombre: 'Ana\nBcc: x@y.com' }, '203.0.113.31')).status, 400));

  await check('por IP: 5 intentos permitidos, el 6.º responde 429', async () => {
    resetLimits();
    for (let i = 0; i < 5; i++) assert.equal((await post(good, '198.51.100.7')).status, 200, `intento ${i + 1}`);
    const r = await post(good, '198.51.100.7');
    assert.equal(r.status, 429);
    assert.equal((await post(good, '198.51.100.8')).status, 200, 'otra IP sí puede');
  });

  setConfig({ global_max: 5, global_window: 300 });
  await check('global: 5 intentos en 5 min desde IP distintas, el 6.º (otra IP, otro país) responde 429', async () => {
    resetLimits();
    for (const ip of ['5.8.18.1', '1.180.0.1', '8.128.0.1', '45.33.0.1', '200.1.1.1']) assert.equal((await post(good, ip)).status, 200, ip);
    assert.equal((await post(good, '102.0.0.1')).status, 429);
  });
  await check('los intentos inválidos también cuentan para el límite global', async () => {
    resetLimits();
    for (let i = 0; i < 5; i++) await post({ ...good, correo: 'malo' }, `192.0.2.${i}`);
    assert.equal((await post(good, '192.0.2.99')).status, 429);
  });

  setConfig({ captcha_required: true, turnstile_secret: 'secreto-de-prueba', global_max: 100 });
  await check('captcha requerido: sin token responde 403', async () => { resetLimits(); assert.equal((await post(good, '203.0.113.50')).status, 403); });
  setConfig({ captcha_required: true, turnstile_secret: '' });
  await check('captcha sin configurar: el formulario no abre (503)', async () => assert.equal((await post(good, '203.0.113.51')).status, 503));
  setConfig({ contact_to: '' });
  await check('sin correo destino: 503', async () => assert.equal((await post(good, '203.0.113.52')).status, 503));
  await check('la IP no se guarda en claro', async () => {
    setConfig({ global_max: 100 }); resetLimits();
    await post(good, '203.0.113.77');
    assert.equal(readFileSync(join(data, 'limites.sqlite')).includes(Buffer.from('203.0.113.77')), false);
  });
} finally {
  php.kill();
}

for (const r of results) console.log(r.join(' '));
const failed = results.filter((r) => r[0] === 'FAIL').length;
console.log(`\n${results.length - failed}/${results.length} pruebas OK`);
process.exit(failed ? 1 : 0);
