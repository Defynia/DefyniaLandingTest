import { chromium } from 'playwright';
const [id, out, list = '0.05,0.35,0.5,0.66,0.85'] = process.argv.slice(2);
const ps = list.split(',');
const sizes = (process.env.SIZES || '1440x900,390x844').split(',').map((s) => s.split('x').map(Number));
const b = await chromium.launch({ args: ['--enable-unsafe-swiftshader', '--use-angle=swiftshader', '--ignore-gpu-blocklist'] });
const errors = [];
for (const scheme of (process.env.SCHEMES || 'light').split(',')) {
  for (const [w, h] of sizes) {
    const touch = w < 600;
    const page = await b.newPage({ viewport: { width: w, height: h }, colorScheme: scheme, reducedMotion: process.env.REDUCE ? 'reduce' : 'no-preference', hasTouch: touch, isMobile: touch });
    page.on('pageerror', (e) => errors.push(e.message));
    page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
    await page.goto(`${process.env.BASE ?? 'http://127.0.0.1:8765/LandingDefy-Anime/'}?lite=1`);
    await page.waitForTimeout(1500);
    for (const p of ps.map(Number)) {
      await page.evaluate(([id, p]) => { const el = document.getElementById(id); scrollTo(0, el.getBoundingClientRect().top + scrollY + p * (el.offsetHeight - innerHeight)); }, [id, p]);
      await page.waitForTimeout(2500);
      await page.screenshot({ path: `${out}/${id}-${w}-${scheme}-${p}.png` });
    }
    console.log(w, scheme, JSON.stringify({ state: await page.$eval(`#${id} .stage`, (e) => e.dataset.state).catch(() => null) }));
    await page.close();
  }
}
console.log('errors', [...new Set(errors)]);
await b.close();
