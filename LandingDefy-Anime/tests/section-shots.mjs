// Capturas (revisión visual) del borde superior de varias secciones. node section-shots.mjs <outdir> <ancho> <id[:offsetPx]>...
import { chromium } from 'playwright';
const [out, width, ...ids] = process.argv.slice(2);
const b = await chromium.launch({ args: ['--enable-unsafe-swiftshader'] });
const page = await b.newPage({ viewport: { width: +width, height: width < 600 ? 844 : 900 }, colorScheme: process.env.SCHEME || 'light' });
await page.goto('http://127.0.0.1:8765/LandingDefy-Anime/', { waitUntil: 'networkidle' });
for (const spec of ids) {
  const [id, off = '0'] = spec.split(':');
  await page.evaluate(([id, off]) => scrollTo({ top: document.getElementById(id).getBoundingClientRect().top + scrollY + +off, behavior: 'instant' }), [id, off]);
  await page.waitForTimeout(1600);
  await page.screenshot({ path: `${out}/s-${width}-${process.env.SCHEME || 'light'}-${id}.png` });
}
await b.close();
