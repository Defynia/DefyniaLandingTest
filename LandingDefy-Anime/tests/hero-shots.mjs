import { chromium } from 'playwright';
const [out, query = '', ...ps] = process.argv.slice(2);
const points = ps.length ? ps.map(Number) : [0, 0.03, 0.12, 0.2, 0.3, 0.38, 0.45, 0.55, 0.65, 0.75, 0.9];
const sizes = (process.env.SIZES || '1440x900,390x844').split(',').map((s) => s.split('x').map(Number));
const b = await chromium.launch({ args: ['--enable-unsafe-swiftshader', '--use-angle=swiftshader', '--ignore-gpu-blocklist'] });
const errors = [];
for (const scheme of (process.env.SCHEMES || 'light').split(',')) {
  for (const [w, h] of sizes) {
    const touch = w < 600;
    const page = await b.newPage({ viewport: { width: w, height: h }, colorScheme: scheme, hasTouch: touch, isMobile: touch });
    page.on('pageerror', (e) => errors.push(e.message));
    page.on('console', (m) => (m.type() === 'error' || m.type() === 'warning') && errors.push(m.text()));
    await page.goto(`${process.env.BASE ?? 'http://127.0.0.1:8765/LandingDefy-Anime/'}${query}`);
    await page.waitForSelector('.hero__stage[data-state="ready"]', { timeout: 30000 }).catch(() => errors.push('no ready'));
    await page.waitForTimeout(3200);
    for (const p of points) {
      await page.evaluate((p) => { const el = document.querySelector('.hero'); scrollTo(0, el.offsetTop + p * (el.offsetHeight - innerHeight)); }, p);
      await page.waitForTimeout(900);
      await page.screenshot({ path: `${out}/h-${w}-${scheme}-${String(p).padEnd(4, '0')}.png` });
    }
    await page.close();
  }
}
console.log('errors', [...new Set(errors)]);
await b.close();
