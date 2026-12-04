import opentype from 'opentype.js';
import { chromium } from 'playwright';
import { readFileSync, writeFileSync } from 'node:fs';

const font = opentype.parse(readFileSync(new URL('./fonts/Outfit-600.ttf', import.meta.url)).buffer);
const size = 200;
const tracking = -0.045 * size;
const word = 'defynia';
const glyphs = [...word].map((c) => font.charToGlyph(c));
let x = 0;
const letters = glyphs.map((g, i) => {
  const p = g.getPath(x, 0, size);
  x += (g.advanceWidth / font.unitsPerEm) * size + tracking;
  if (glyphs[i + 1]) x += (font.getKerningValue(g, glyphs[i + 1]) / font.unitsPerEm) * size;
  const d = p.commands.map((c) => (c.type === 'Z' ? 'Z' : c.type === 'Q' ? `Q ${c.x1} ${c.y1} ${c.x} ${c.y}` : c.type === 'C' ? `C ${c.x1} ${c.y1} ${c.x2} ${c.y2} ${c.x} ${c.y}` : `${c.type} ${c.x} ${c.y}`)).join(' ');
  return { id: word[i], d, box: p.getBoundingBox() };
});

function trace(letter, k) {
  const pad = 4;
  const { x1, y1, x2, y2 } = letter.box;
  const w = Math.ceil((x2 - x1) * k) + pad * 2, h = Math.ceil((y2 - y1) * k) + pad * 2;
  const c = new OffscreenCanvas(w, h);
  const g = c.getContext('2d');
  g.setTransform(k, 0, 0, k, pad - x1 * k, pad - y1 * k);
  g.fill(new Path2D(letter.d), 'nonzero');
  const a = g.getImageData(0, 0, w, h).data;
  const v = (i, j) => a[(j * w + i) * 4 + 3] / 255;
  const pts = new Map();
  const adj = new Map();
  const point = (key, px, py) => { if (!pts.has(key)) pts.set(key, [px, py]); return key; };
  const cross = (edge, i, j) => {
    if (edge === 't') { const p = v(i, j), q = v(i + 1, j); return point(`h${i},${j}`, i + (0.5 - p) / (q - p), j); }
    if (edge === 'b') { const p = v(i, j + 1), q = v(i + 1, j + 1); return point(`h${i},${j + 1}`, i + (0.5 - p) / (q - p), j + 1); }
    if (edge === 'l') { const p = v(i, j), q = v(i, j + 1); return point(`v${i},${j}`, i, j + (0.5 - p) / (q - p)); }
    const p = v(i + 1, j), q = v(i + 1, j + 1); return point(`v${i + 1},${j}`, i + 1, j + (0.5 - p) / (q - p));
  };
  const link = (m, n) => { adj.set(m, [...(adj.get(m) || []), n]); adj.set(n, [...(adj.get(n) || []), m]); };
  const SEG = { 1: [['l', 'b']], 2: [['b', 'r']], 3: [['l', 'r']], 4: [['t', 'r']], 6: [['t', 'b']], 7: [['t', 'l']], 8: [['t', 'l']], 9: [['t', 'b']], 11: [['t', 'r']], 12: [['l', 'r']], 13: [['b', 'r']], 14: [['l', 'b']] };
  for (let j = 0; j < h - 1; j++) {
    for (let i = 0; i < w - 1; i++) {
      const tl = v(i, j) >= 0.5, tr = v(i + 1, j) >= 0.5, br = v(i + 1, j + 1) >= 0.5, bl = v(i, j + 1) >= 0.5;
      const code = (tl << 3) | (tr << 2) | (br << 1) | bl;
      if (code === 0 || code === 15) continue;
      let segs = SEG[code];
      if (code === 5 || code === 10) {
        const center = (v(i, j) + v(i + 1, j) + v(i + 1, j + 1) + v(i, j + 1)) / 4 >= 0.5;
        segs = (code === 10) === center ? [['t', 'r'], ['l', 'b']] : [['t', 'l'], ['r', 'b']];
      }
      for (const [e1, e2] of segs) link(cross(e1, i, j), cross(e2, i, j));
    }
  }
  const seen = new Set();
  const loops = [];
  for (const start of adj.keys()) {
    if (seen.has(start)) continue;
    const loop = [start];
    seen.add(start);
    let prev = null, cur = start;
    for (;;) {
      const next = adj.get(cur).find((n) => n !== prev && !seen.has(n));
      if (!next) break;
      prev = cur; cur = next; seen.add(cur); loop.push(cur);
    }
    if (loop.length > 8) loops.push(loop.map((key) => { const [px, py] = pts.get(key); return [(px - pad) / k + x1, (py - pad) / k + y1]; }));
  }
  return loops;
}

const area = (p) => p.reduce((s, [x0, y0], i) => { const [x1, y1] = p[(i + 1) % p.length]; return s + x0 * y1 - x1 * y0; }, 0) / 2;
const inside = ([px, py], poly) => poly.reduce((c, [x0, y0], i) => { const [x1, y1] = poly[(i + 1) % poly.length]; return (y0 > py) !== (y1 > py) && px < ((x1 - x0) * (py - y0)) / (y1 - y0) + x0 ? !c : c; }, false);

function rdp(pts, eps) {
  if (pts.length < 3) return pts;
  const [ax, ay] = pts[0], [bx, by] = pts.at(-1);
  const len = Math.hypot(bx - ax, by - ay) || 1;
  let best = 0, idx = 0;
  for (let i = 1; i < pts.length - 1; i++) {
    const d = Math.abs((bx - ax) * (ay - pts[i][1]) - (ax - pts[i][0]) * (by - ay)) / len;
    if (d > best) { best = d; idx = i; }
  }
  if (best <= eps) return [pts[0], pts.at(-1)];
  return [...rdp(pts.slice(0, idx + 1), eps).slice(0, -1), ...rdp(pts.slice(idx), eps)];
}
function simplifyClosed(loop, eps) {
  let far = 0, best = -1;
  loop.forEach(([px, py], i) => { const d = Math.hypot(px - loop[0][0], py - loop[0][1]); if (d > best) { best = d; far = i; } });
  return [...rdp(loop.slice(0, far + 1), eps).slice(0, -1), ...rdp([...loop.slice(far), loop[0]], eps).slice(0, -1)];
}

const K = 10;
const b = await chromium.launch();
const page = await b.newPage();
const traced = await page.evaluate(([letters, src, K]) => {
  const trace = new Function(`return (${src})`)();
  return letters.map((l) => trace(l, K));
}, [letters, trace.toString(), K]);
await b.close();

const n = (v) => +v.toFixed(2);
const paths = letters.map((l, li) => {
  const loops = traced[li].map((lp) => simplifyClosed(lp, 0.06));
  const parts = loops.map((lp) => {
    const depth = loops.filter((o) => o !== lp && inside(lp[0], o)).length;
    const want = depth % 2 === 0 ? -1 : 1;
    const oriented = area(lp) * want < 0 ? [...lp].reverse() : lp;
    return 'M ' + oriented.map(([px, py]) => `${n(px)} ${n(py)}`).join(' L ') + ' Z';
  });
  console.log(l.id, loops.length, 'loops', loops.reduce((s, lp) => s + lp.length, 0), 'pts');
  return `  <path id="${l.id}" d="${parts.join(' ')}"/>`;
});
const minX = Math.min(...letters.map((l) => l.box.x1)), maxX = Math.max(...letters.map((l) => l.box.x2));
const minY = Math.min(...letters.map((l) => l.box.y1)), maxY = Math.max(...letters.map((l) => l.box.y2));
const vb = [minX - 4, minY - 4, maxX - minX + 8, maxY - minY + 8].map(n);
writeFileSync(new URL('../assets/wordmark.svg', import.meta.url), `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${vb.join(' ')}" width="${vb[2]}" height="${vb[3]}" fill="#6610F2">\n${paths.join('\n')}\n</svg>\n`);
console.log('OK', vb.join(' '));
