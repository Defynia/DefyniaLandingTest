import { mkdirSync, readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';

const root = fileURLToPath(new URL('..', import.meta.url));
const id = process.argv[2];
if (!id) throw new Error('uso: node tools/frames.mjs <producto>');
const src = join(root, 'tools/blender/renders', id);
const out = join(root, 'assets/sequences', id);
const WIDTH = { d: 1920, m: 1080 };
const BUDGET = { d: 6e6, m: 3e6 };
const timeline = JSON.parse(readFileSync(join(src, 'timeline.json'), 'utf8'));
const variants = readdirSync(src).filter((v) => /^[dm]-(light|dark)$/.test(v));
if (!variants.length) throw new Error(`no hay carpetas d-light, d-dark, m-light o m-dark en ${src}`);

for (const v of variants) {
  const pngs = readdirSync(join(src, v)).filter((f) => f.endsWith('.png')).sort();
  if (pngs.length !== timeline.frames) throw new Error(`${v}: ${pngs.length} cuadros, timeline.json dice ${timeline.frames}`);
  mkdirSync(join(out, v), { recursive: true });
  const size = { avif: 0, webp: 0 };
  for (let i = 0; i < pngs.length; i += 4) {
    await Promise.all(pngs.slice(i, i + 4).map(async (f, j) => {
      const name = String(i + j + 1).padStart(4, '0');
      const img = sharp(join(src, v, f)).resize({ width: WIDTH[v[0]], withoutEnlargement: true });
      for (const [ext, opts] of [['avif', { quality: 50, effort: 4 }], ['webp', { quality: 72 }]]) {
        const file = join(out, v, `${name}.${ext}`);
        await img.clone().toFormat(ext, opts).toFile(file);
        size[ext] += statSync(file).size;
      }
    }));
  }
  const mb = (n) => (n / 1e6).toFixed(2);
  const ok = size.avif <= BUDGET[v[0]];
  console.log(`${v}: ${pngs.length} cuadros · AVIF ${mb(size.avif)} MB · WebP ${mb(size.webp)} MB · límite ${mb(BUDGET[v[0]])} MB ${ok ? 'ok' : 'EXCEDIDO'}`);
}
writeFileSync(join(out, 'timeline.json'), JSON.stringify({ ...timeline, formats: ['avif', 'webp'], variants }, null, 2));
console.log(`listo: ${out}`);
