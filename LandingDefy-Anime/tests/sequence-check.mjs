import { chromium } from 'playwright';
const [out, chapter, seq, ...ps] = process.argv.slice(2);
const sizes = (process.env.SIZES || '1440x900,390x844').split(',').map((s) => s.split('x').map(Number));
const b = await chromium.launch();
const errors = [];
for (const [w, h] of sizes) {
  const touch = w < 600;
  const page = await b.newPage({ viewport: { width: w, height: h }, hasTouch: touch, isMobile: touch });
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
  await page.addInitScript(([chapter, seq]) => {
    new MutationObserver((_, mo) => {
      const el = document.getElementById(chapter);
      if (el) { el.dataset.sequence = seq; mo.disconnect(); }
    }).observe(document, { childList: true, subtree: true });
  }, [chapter, seq]);
  await page.goto(`${process.env.BASE ?? 'http://127.0.0.1:8765/LandingDefy-Anime/'}?lite=1`);
  await page.waitForTimeout(1000);
  for (const p of ps.map(Number)) {
    await page.evaluate(([id, p]) => { const el = document.getElementById(id); scrollTo(0, el.getBoundingClientRect().top + scrollY + p * (el.offsetHeight - innerHeight)); }, [chapter, p]);
    await page.waitForTimeout(1500);
    const info = await page.evaluate((id) => { const el = document.getElementById(id); return { steps: el.dataset.steps, on: [...el.querySelectorAll('.captions li')].findIndex((li) => li.classList.contains('is-on')), state: el.querySelector('.stage').dataset.state }; }, chapter);
    console.log(w, p, JSON.stringify(info));
    await page.screenshot({ path: `${out}/seq-${w}-${p}.png` });
  }
  await page.close();
}
console.log('errors', [...new Set(errors)]);
await b.close();
