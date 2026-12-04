import { cpSync, existsSync, readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { defineConfig, loadEnv } from 'vite';

const root = fileURLToPath(new URL('.', import.meta.url));
const pages = ['index.html', 'aviso-de-privacidad.html'];

const htaccess = `Options -Indexes
AddType image/avif .avif
<IfModule mod_headers.c>
  Header always set X-Content-Type-Options "nosniff"
  Header always set Referrer-Policy "strict-origin-when-cross-origin"
  Header always set X-Frame-Options "SAMEORIGIN"
  Header always set Permissions-Policy "camera=(), microphone=(), geolocation=()"
  <FilesMatch "-[A-Za-z0-9_-]{8}\\.(js|css)$">
    Header set Cache-Control "public, max-age=31536000, immutable"
  </FilesMatch>
  <FilesMatch "\\.(avif|webp|jpg|png|svg|woff2)$">
    Header set Cache-Control "public, max-age=2592000"
  </FilesMatch>
  <FilesMatch "\\.html$">
    Header set Cache-Control "no-cache"
  </FilesMatch>
</IfModule>
<IfModule mod_deflate.c>
  AddOutputFilterByType DEFLATE text/html text/css application/javascript application/json image/svg+xml
</IfModule>
<FilesMatch "^contacto\\.local\\.php$">
  Require all denied
</FilesMatch>
`;

export default defineConfig(({ command, mode }) => {
  const site = (loadEnv(mode, root, '').SITE_URL || '').replace(/\/+$/, '');
  const url = (page) => `${site}/${page === 'index.html' ? '' : page}`;
  return {
    root,
    base: './',
    publicDir: false,
    build: {
      outDir: 'dist',
      emptyOutDir: true,
      assetsDir: 'static',
      target: 'es2022',
      rolldownOptions: { input: Object.fromEntries(pages.map((p) => [p.replace('.html', ''), `${root}${p}`])) },
    },
    plugins: [{
      name: 'defy-static',
      transformIndexHtml(html, ctx) {
        html = html.replace(/<script type="importmap">[\s\S]*?<\/script>\s*/, '');
        if (command !== 'build') return html;
        html = html.replace(/<meta name="robots" content="noindex">\s*/, '');
        if (!site) return html;
        const page = ctx.filename.split(/[\\/]/).pop();
        const tags = [
          `<link rel="canonical" href="${url(page)}">`,
          `<meta property="og:url" content="${url(page)}">`,
          `<meta property="og:image" content="${site}/assets/og.jpg">`,
          '<meta property="og:image:width" content="1200">',
          '<meta property="og:image:height" content="630">',
        ].join('\n');
        return html.replace('<meta name="twitter:card" content="summary">', '<meta name="twitter:card" content="summary_large_image">').replace('</head>', `${tags}\n</head>`);
      },
      closeBundle() {
        if (command !== 'build') return;
        const dist = `${root}dist/`;
        cpSync(`${root}assets`, `${dist}assets`, { recursive: true });
        cpSync(`${root}contacto.php`, `${dist}contacto.php`);
        writeFileSync(`${dist}.htaccess`, htaccess);
        writeFileSync(`${dist}robots.txt`, `User-agent: *\nAllow: /\n${site ? `Sitemap: ${site}/sitemap.xml\n` : ''}`);
        if (site) {
          const entries = pages.map((p) => `  <url><loc>${url(p)}</loc></url>`).join('\n');
          writeFileSync(`${dist}sitemap.xml`, `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${entries}\n</urlset>\n`);
        }
        const pending = [];
        if (!site) pending.push('SITE_URL (canonical, og:image y sitemap.xml)');
        for (const p of pages) {
          const html = readFileSync(`${dist}${p}`, 'utf8');
          for (const m of html.matchAll(/data-pendiente>([^<]*)</g)) pending.push(`${p}: ${m[1]}`);
          for (const m of html.matchAll(/data-(email|phone|city)=""/g)) pending.push(`${p}: data-${m[1]} de #contacto`);
          if (/data-enabled="false"/.test(html)) pending.push(`${p}: formulario desactivado (data-enabled="false")`);
        }
        if (!existsSync(`${root}contacto.local.php`)) pending.push('contacto.local.php (se sube a mano al servidor, no va en dist)');
        if (pending.length) console.warn(`\nPendiente antes de publicar:\n${pending.map((s) => `  - ${s}`).join('\n')}\n`);
      },
    }],
  };
});
