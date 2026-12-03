// Prueba headless de la landing con Playwright.
// Uso (desde la raíz del repo): python -m http.server 8765  →  node LandingDefy-Anime/tests/smoke.mjs [carpeta-capturas]
import { chromium } from 'playwright';
import assert from 'node:assert/strict';

const URL = process.env.URL || 'http://127.0.0.1:8765/LandingDefy-Anime/';
const OUT = process.argv[2] || '.';
const results = [];
const check = async (name, fn) => {
  try { await fn(); results.push(['OK  ', name]); } catch (e) { results.push(['FAIL', `${name}: ${e.message.split('\n')[0]}`]); }
};

// Lleva el scroll del hero al progreso p (0–1) y espera a que lo pinte.
async function heroTo(page, p) {
  await page.evaluate((p) => {
    const h = document.querySelector('.hero');
    scrollTo({ top: h.offsetTop + p * (h.offsetHeight - innerHeight), behavior: 'instant' });
  }, p);
  await page.waitForTimeout(450);
}
const sectorOpacities = (page) => page.$$eval('.sector', (els) => els.map((e) => +getComputedStyle(e).opacity));
// ¿Se ve el escudo? Cuenta pixeles morados en una captura reducida (un canvas WebGL no se puede leer desde la página).
async function canvasHasShield(page) {
  const b64 = (await page.screenshot({ scale: 'css' })).toString('base64');
  return page.evaluate(async (b64) => {
    const img = new Image(); img.src = `data:image/png;base64,${b64}`; await img.decode();
    const g = document.createElement('canvas'); g.width = 160; g.height = 100;
    const x = g.getContext('2d'); x.drawImage(img, 0, 0, 160, 100);
    const d = x.getImageData(0, 0, 160, 100).data; let n = 0;
    // Morado del escudo: azul alto, verde muy bajo (descarta el texto oscuro y el fondo lila).
    for (let i = 0; i < d.length; i += 4) if (d[i + 2] > 150 && d[i + 1] < 70 && d[i] > 70) n++;
    return n;
  }, b64);
}

async function run(viewport, label, extra = {}) {
  const ctx = await browser.newContext({ viewport, ...extra });
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(`pageerror: ${e.message}`));
  page.on('console', (m) => m.type() === 'error' && errors.push(`console: ${m.text()}`));
  page.on('requestfailed', (r) => errors.push(`404/falló: ${r.url()}`));
  page.on('response', (r) => r.status() >= 400 && errors.push(`${r.status()}: ${r.url()}`));
  await page.goto(URL, { waitUntil: 'networkidle' });
  return { ctx, page, errors };
}

const browser = await chromium.launch({ args: ['--enable-unsafe-swiftshader', '--use-gl=angle', '--use-angle=swiftshader'] });

for (const [label, viewport] of [['escritorio', { width: 1440, height: 900 }], ['celular', { width: 390, height: 844 }]]) {
  const { ctx, page, errors } = await run(viewport, label, label === 'celular' ? { isMobile: true, hasTouch: true } : {});

  await check(`${label}: el escudo 3D monta (canvas listo)`, async () => {
    await page.waitForSelector('.hero__stage[data-state="ready"] canvas', { timeout: 8000 });
  });
  await page.waitForTimeout(2800); // termina la entrada (se arma el escudo)
  await page.screenshot({ path: `${OUT}/${label}-0-inicio.png` });
  await check(`${label}: el escudo se dibuja armado al entrar`, async () => {
    const n = await canvasHasShield(page); assert.ok(n > 300, `solo ${n} pixeles morados`);
  });
  await check(`${label}: al inicio solo el escudo y «defynia» (sin cejas ni texto de relleno)`, async () => {
    assert.equal(await page.$eval('.hero__word', (e) => getComputedStyle(e).opacity), '1');
    for (const sel of ['.hero__what', '.hero__products', '.sector']) {
      assert.equal(await page.$eval(sel, (e) => getComputedStyle(e).opacity), '0', `${sel} debe estar oculto`);
    }
    assert.equal(await page.$('.eyebrow, .hero__kicker, .chapter__meta, .band'), null, 'no debe haber cejas ni marquesina');
  });
  await check(`${label}: «qué hacemos» aparece después del logo`, async () => {
    await heroTo(page, 0.2);
    assert.ok(+(await page.$eval('.hero__what', (e) => getComputedStyle(e).opacity)) > 0.95);
    assert.ok(+(await page.$eval('.hero__brand', (e) => getComputedStyle(e).opacity)) < 0.05); // se desvanece el contenedor
  });

  // Cada sector aparece solo dentro de su ventana de scroll.
  for (const [i, p] of [[0, 0.35], [1, 0.515], [2, 0.675]]) {
    await heroTo(page, p);
    await page.screenshot({ path: `${OUT}/${label}-${i + 1}-sector.png` });
    await check(`${label}: sector ${i + 1} visible en p=${p} y los demás ocultos`, async () => {
      const o = await sectorOpacities(page);
      assert.ok(o[i] > 0.95, `opacidades ${o}`);
      o.forEach((v, j) => j !== i && assert.ok(v < 0.05, `opacidades ${o}`));
    });
  }
  await heroTo(page, 0.97);
  await page.screenshot({ path: `${OUT}/${label}-4-rearmado.png` });
  await check(`${label}: al final del inicio el escudo se rearma y aparecen las marcas`, async () => {
    const n = await canvasHasShield(page); assert.ok(n > 300, `solo ${n} pixeles morados`);
    assert.ok((await sectorOpacities(page)).every((v) => v < 0.05));
    assert.ok(+(await page.$eval('.hero__products', (e) => getComputedStyle(e).opacity)) > 0.95);
  });

  await check(`${label}: scroll hacia atrás reproduce el mismo estado (sector 1)`, async () => {
    await heroTo(page, 0.35);
    assert.ok((await sectorOpacities(page))[0] > 0.95);
    await heroTo(page, 0);
    assert.equal(await page.$eval('.hero__word', (e) => getComputedStyle(e).opacity), '1');
  });

  if (label === 'celular') await check('celular: el botón de menú abre las secciones, navega y se cierra', async () => {
    await heroTo(page, 0);
    assert.equal(await page.isVisible('.nav__links a[href="#servicios"]'), false, 'cerrado al inicio');
    await page.click('.nav__toggle');
    assert.equal(await page.getAttribute('.nav__toggle', 'aria-expanded'), 'true');
    await page.screenshot({ path: `${OUT}/celular-menu.png` });
    await page.click('.nav__links a[href="#servicios"]');
    await page.waitForFunction(() => Math.abs(document.getElementById('servicios').getBoundingClientRect().top) < 40, null, { timeout: 5000 });
    assert.equal(await page.getAttribute('.nav__toggle', 'aria-expanded'), 'false');
  });

  if (label === 'escritorio') await check('escritorio: el menú "Sectores" lleva al primer sector', async () => {
    await page.click('.nav__links a[href="#sectores"]');
    await page.waitForTimeout(1500);
    assert.ok((await sectorOpacities(page))[0] > 0.95, `opacidades ${await sectorOpacities(page)}`);
  });

  await check(`${label}: sin scroll horizontal`, async () => {
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1));
  });

  // Productos estrella: cada capítulo carga SU modelo de Blender (GLB), no el procedural de respaldo.
  for (const id of ['red', 'aruba', 'nutanix', 'datos']) {
    await check(`${label}: el capítulo #${id} monta su modelo GLB`, async () => {
      await page.evaluate((id) => { const s = document.getElementById(id); scrollTo({ top: s.getBoundingClientRect().top + scrollY + 0.5 * (s.offsetHeight - innerHeight), behavior: 'instant' }); }, id);
      await page.waitForSelector(`#${id} .stage[data-state="ready"]`, { timeout: 10000 });
      const note = await page.$eval(`#${id} [data-model-note]`, (e) => e.textContent);
      assert.match(note, /^Modelo 3D (ilustrativo|conceptual), /, `pie del modelo: "${note}"`);
    });
  }

  await check(`${label}: Aruba: los textos cambian con la cámara (AP → switch → Zero Trust → AIOps)`, async () => {
    const at = async (p) => {
      // Misma fórmula que scroll.js ('top top'→'bottom bottom'; el capítulo también va fijado en celular).
      await page.evaluate((p) => {
        const s = document.getElementById('aruba'), top = s.getBoundingClientRect().top + scrollY;
        scrollTo({ top: top + p * (s.offsetHeight - innerHeight), behavior: 'instant' });
      }, p);
      // Espera a que el scroll se procese (con 4 escenas WebGL por software un tiempo fijo no siempre alcanza).
      await page.waitForFunction((p) => Math.abs(+document.querySelector('#aruba .stage').dataset.progress - p) < 0.01, p, { timeout: 5000 });
      return page.$$eval('#aruba .captions li', (els) => els.map((e) => e.classList.contains('is-on')));
    };
    for (const [p, k] of [[0.2, 0], [0.48, 1], [0.7, 2], [0.88, 3]]) {
      const on = await at(p);
      assert.equal(on.filter(Boolean).length, 1, `p=${p} → ${on}`);
      assert.equal(on.indexOf(true), k, `p=${p} → ${on}`);
    }
  });

  await check(`${label}: formulario valida en línea y no envía mientras está desactivado`, async () => {
    await page.evaluate(() => document.getElementById('contacto').scrollIntoView({ behavior: 'instant' }));
    await page.fill('input[name="correo"]', 'no-es-correo');
    await page.locator('input[name="correo"]').blur();
    assert.match(await page.textContent('.field[data-invalid] .field__error'), /correo válido/);
    await page.fill('input[name="nombre"]', 'Ana');
    await page.fill('input[name="empresa"]', 'Grupo Ejemplo');
    await page.fill('input[name="correo"]', 'ana@ejemplo.com');
    await page.selectOption('select[name="sector"]', 'Finanzas');
    await page.fill('textarea[name="mensaje"]', 'Queremos un diagnóstico de la red.');
    assert.equal(await page.$('.field[data-invalid]'), null, 'ya no debe haber campos marcados');
    let posted = false;
    page.on('request', (r) => { if (r.url().includes('contacto.php')) posted = true; });
    await page.click('.form button[type="submit"]');
    assert.match(await page.textContent('.form__status'), /se activará/);
    assert.equal(posted, false, 'no debe enviar mientras data-enabled="false"');
  });

  await check(`${label}: sin errores de consola ni recursos rotos`, async () => {
    assert.deepEqual(errors, []);
  });
  await ctx.close();
}

// Tema oscuro del sistema: las secciones claras cambian de fondo y el texto sigue legible.
{
  const { ctx, page, errors } = await run({ width: 1440, height: 900 }, 'oscuro', { colorScheme: 'dark' });
  await page.waitForTimeout(2500);
  await page.screenshot({ path: `${OUT}/oscuro-inicio.png` });
  await check('tema oscuro: fondo oscuro y texto claro en el inicio', async () => {
    const [bg, fg] = await page.evaluate(() => [getComputedStyle(document.body).backgroundColor, getComputedStyle(document.querySelector('.hero__word')).color]);
    const lum = (c) => { const [r, g, b] = c.match(/\d+/g).map(Number); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
    assert.ok(lum(bg) < 40, `fondo ${bg}`);
    assert.ok(lum(fg) > 200, `texto ${fg}`);
  });
  await check('interruptor de tema: marca el tema del sistema, cambia a claro y lo recuerda al recargar', async () => {
    const bodyBg = () => page.evaluate(() => getComputedStyle(document.body).backgroundColor);
    assert.equal(await page.getAttribute('.theme-switch', 'aria-checked'), 'true', 'el sistema está en oscuro');
    await page.click('.theme-switch');
    assert.equal(await page.getAttribute('.theme-switch', 'aria-checked'), 'false');
    await page.waitForTimeout(500);
    assert.equal(await bodyBg(), 'rgb(255, 255, 255)');
    await page.reload({ waitUntil: 'networkidle' });
    assert.equal(await bodyBg(), 'rgb(255, 255, 255)', 'la elección debe sobrevivir a la recarga');
    assert.equal(await page.getAttribute('.theme-switch', 'aria-checked'), 'false');
  });
  await check('tema oscuro: sin errores', async () => assert.deepEqual(errors, []));
  await ctx.close();
}

// Movimiento reducido: sin 3D ni pin, escudo en SVG y los tres sectores a la vista.
{
  const { ctx, page, errors } = await run({ width: 1440, height: 900 }, 'reducido', { reducedMotion: 'reduce' });
  await page.waitForTimeout(800);
  await page.screenshot({ path: `${OUT}/reducido.png`, fullPage: false });
  await check('movimiento reducido: escudo SVG visible y sin canvas', async () => {
    assert.ok(await page.isVisible('.hero__shield-fallback'));
    assert.equal(await page.$('.hero__stage canvas'), null);
  });
  await check('movimiento reducido: los 3 sectores visibles', async () => {
    assert.ok((await sectorOpacities(page)).every((v) => v === 1));
  });
  await check('movimiento reducido: sin errores', async () => assert.deepEqual(errors, []));
  await ctx.close();
}

await browser.close();
for (const r of results) console.log(r.join(' '));
const failed = results.filter((r) => r[0] === 'FAIL').length;
console.log(`\n${results.length - failed}/${results.length} pruebas OK`);
process.exit(failed ? 1 : 0);
