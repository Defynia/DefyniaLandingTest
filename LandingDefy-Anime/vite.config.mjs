import { cpSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vite';

const root = fileURLToPath(new URL('.', import.meta.url));

export default defineConfig({
  root,
  base: './',
  publicDir: false,
  build: { outDir: 'dist', emptyOutDir: true, assetsDir: 'static', target: 'es2022' },
  plugins: [{
    name: 'defy-static',
    transformIndexHtml: (html) => html.replace(/<script type="importmap">[\s\S]*?<\/script>\s*/, ''),
    closeBundle() { cpSync(`${root}assets`, `${root}dist/assets`, { recursive: true }); },
  }],
});
