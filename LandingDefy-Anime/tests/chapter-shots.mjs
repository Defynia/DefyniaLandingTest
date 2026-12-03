// Capturas (revisión visual) de un capítulo en varios puntos de su progreso. node chapter-shots.mjs <id> <outdir> [p1,p2,...]
import { chromium } from 'playwright';
const [id, out, ps = '0.05,0.35,0.5,0.66,0.85'] = process.argv.slice(2);
const b = await chromium.launch({ args: ['--enable-unsafe-swiftshader', '--use-gl=angle', '--use-angle=swiftshader'] });
const page = await b.newPage({ viewport: { width: 1440, height: 900 } });
const errs = []; page.on('pageerror', (e) => errs.push(e.message)); page.on('console', (m) => m.type() === 'error' && errs.push(m.text()));
await page.goto('http://127.0.0.1:8765/LandingDefy-Anime/', { waitUntil: 'networkidle' });
for (const p of ps.split(',').map(Number)) {
  await page.evaluate(([id, p]) => { const s = document.getElementById(id); scrollTo({ top: s.getBoundingClientRect().top + scrollY + p * (s.offsetHeight - innerHeight), behavior: 'instant' }); }, [id, p]);
  await page.waitForTimeout(p === +ps.split(',')[0] ? 3200 : 1100);
  await page.screenshot({ path: `${out}/${id}-${p}.png` });
}
console.log(JSON.stringify({ model: await page.$eval(`#${id} [data-model-note]`, (e) => e.textContent).catch(() => null), state: await page.$eval(`#${id} .stage, #${id} .hero__stage`, (e) => e.dataset.state).catch(() => null), errs }));
await b.close();
