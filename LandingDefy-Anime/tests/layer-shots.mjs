import { chromium } from 'playwright';
const out = process.argv[2];
const url = process.argv[3] ?? 'http://localhost:5173/?lite=0';
const shots = [['aruba', 0.68], ['aruba', 0.86], ['nutanix', 0.76]];
const b = await chromium.launch({ args: ['--enable-unsafe-swiftshader'] });
for (const [w, h, touch] of [[390, 844, true], [360, 740, true], [1440, 900, false]]) {
  const page = await b.newPage({ viewport: { width: w, height: h }, hasTouch: touch, isMobile: touch });
  await page.goto(url);
  await page.waitForTimeout(1500);
  for (const [id, p] of shots) {
    await page.evaluate(([id, p]) => {
      const el = document.getElementById(id);
      const top = el.getBoundingClientRect().top + scrollY;
      scrollTo(0, top + (el.offsetHeight - innerHeight) * p);
    }, [id, p]);
    await page.waitForTimeout(2500);
    await page.screenshot({ path: `${out}/${w}-${id}-${p}.png` });
  }
  await page.close();
}
await b.close();
