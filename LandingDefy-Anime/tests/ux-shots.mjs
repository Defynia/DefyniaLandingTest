import { chromium } from 'playwright';
const out = process.argv[2];
const b = await chromium.launch({ args: ['--enable-unsafe-swiftshader'] });
const errors = [];
for (const scheme of ['light', 'dark']) {
  for (const [w, h, touch] of [[390, 844, true], [360, 740, true], [1440, 900, false]]) {
    const page = await b.newPage({ viewport: { width: w, height: h }, colorScheme: scheme, hasTouch: touch, isMobile: touch });
    page.on('pageerror', (e) => errors.push(`${w} ${scheme}: ${e.message}`));
    page.on('console', (m) => m.type() === 'error' && errors.push(`${w} ${scheme}: ${m.text()}`));
    await page.goto('http://127.0.0.1:8765/LandingDefy-Anime/');
    const tag = `${w}-${scheme}`;
    await page.waitForTimeout(800); await page.screenshot({ path: `${out}/${tag}-0s.png` });
    await page.waitForTimeout(3800); await page.screenshot({ path: `${out}/${tag}-4s.png` });
    await page.evaluate(() => scrollTo(0, innerHeight * 0.25)); await page.waitForTimeout(700);
    await page.screenshot({ path: `${out}/${tag}-scroll.png` });
    await page.evaluate(() => scrollTo(0, 0)); await page.waitForTimeout(500);
    if (touch) {
      await page.click('.nav__toggle'); await page.waitForTimeout(150);
      await page.screenshot({ path: `${out}/${tag}-menu-opening.png` });
      await page.waitForTimeout(600);
      await page.screenshot({ path: `${out}/${tag}-menu-open.png` });
      const st = await page.evaluate(() => ({ focus: document.activeElement.textContent, overflow: document.documentElement.style.overflow, inert: document.querySelector('main').inert }));
      await page.keyboard.press('Escape'); await page.waitForTimeout(500);
      const after = await page.evaluate(() => ({ focus: document.activeElement.className, open: document.getElementById('nav').classList.contains('is-open'), inert: document.querySelector('main').inert }));
      await page.click('.nav__toggle'); await page.waitForTimeout(600);
      await page.click('.nav__links a[href="#servicios"]'); await page.waitForTimeout(1500);
      const nav = await page.evaluate(() => ({ y: Math.round(document.getElementById('servicios').getBoundingClientRect().top), overflow: document.documentElement.style.overflow }));
      console.log(tag, JSON.stringify({ st, after, nav }));
    } else {
      await page.screenshot({ path: `${out}/${tag}-nav.png`, clip: { x: 0, y: 0, width: w, height: 60 } });
    }
    await page.close();
  }
}
console.log('errors', errors);
await b.close();
