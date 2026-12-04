# LandingDefy-Anime — landing B2B de defynia

Landing de HTML, CSS y módulos ES con **Anime.js 4.5** y **Three.js 0.187** (solo para el escudo del inicio). Los productos son secuencias de imágenes renderizadas en **Blender 5.3 / Cycles** que avanzan con el scroll. El formulario usa **PHP 8** (`contacto.php`). Plan, decisiones y pendientes en [`PLAN.md`](PLAN.md).

## Ejecutar

Desde la raíz del repo:

```bash
npm install
npm run dev                       # Vite en http://localhost:5173/
```

También funciona sin build, sirviendo la raíz del repo (el import map apunta a `../node_modules`), que es lo que publica GitHub Pages:

```bash
python -m http.server 8765        # http://127.0.0.1:8765/LandingDefy-Anime/
```

- `?motion=1` fuerza la animación completa aunque el sistema pida «reducir movimiento».
- `?lite=1` monta el escudo 3D aunque la GPU sea por software (de lo contrario se queda el SVG).

## Publicar en Hostinger

```bash
SITE_URL=https://dominio.mx npm run build     # o SITE_URL en LandingDefy-Anime/.env.production.local
```

Genera `LandingDefy-Anime/dist/` listo para subir a `public_html`: las dos páginas sin `noindex`, `canonical` y `og:image` absolutos, `robots.txt`, `sitemap.xml`, `.htaccess` (cabeceras de seguridad, caché y AVIF) y `contacto.php`. Al terminar, el build lista lo que falta llenar antes de publicar. `contacto.local.php` (correo y claves) se sube a mano; los pasos del formulario están en `PLAN.md`.

## Estructura

```
LandingDefy-Anime/
├── index.html                  secciones y SEO
├── aviso-de-privacidad.html
├── contacto.php                formulario: límites, captcha, filtrado y correo
├── vite.config.mjs             build de producción
├── css/main.css                tokens (claro/oscuro), componentes, estados de animación y responsivo
├── js/
│   ├── main.js                 createScope de Anime.js: arma o revierte todo por breakpoint o movimiento
│   ├── scroll.js               progreso de scroll 0–1 por sección (exacto y reversible)
│   ├── hero.js                 ventanas del inicio, compartidas por animations.js y ShieldHero.js
│   ├── animations.js           inicio, entrada de capítulos y textos sincronizados, apariciones
│   ├── products.js             monta la secuencia de cada producto cuando su capítulo está cerca
│   ├── sequence.js             reproduce una secuencia AVIF/WebP en canvas según el progreso
│   ├── layers.js               tarjetas de SentinelOne y Vulnerabilidades
│   ├── form.js                 validación en línea y envío del formulario
│   ├── interactions.js         interruptor de tema, menú en celular, datos de contacto
│   └── three/ShieldHero.js     escudo 3D del inicio
├── assets/
│   ├── sequences/<producto>/   timeline.json + 4 variantes (d|m × light|dark) en AVIF y WebP
│   └── og.jpg, logo-shield.svg, wordmark.svg, icons/
├── tools/
│   ├── blender/                escenas por script (*_hd.py modelo, *_anim.py cámara y animación)
│   ├── frames.mjs              PNG de Blender → AVIF/WebP en assets/sequences
│   └── wordmark.mjs            wordmark SVG a partir de Outfit
└── tests/                      Playwright (smoke.mjs) y PHP (contacto.test.mjs)
```

## Secuencias de producto

1. Construir la escena: `blender -b -P tools/blender/<producto>_anim.py -- <light|dark> <d|m> <salida.blend> 64`.
2. Renderizar los 200 cuadros con `blender -b <salida.blend> -P tools/blender/fast.py -a` (GPU OptiX) en `tools/blender/renders/<producto>/<d|m>-<light|dark>/`.
3. Exportar los marcadores de pasos: `blender -b <salida.blend> -P tools/blender/timeline.py -- tools/blender/renders/<producto>/timeline.json`.
4. Convertir: `node tools/frames.mjs <producto>`.

Las ventanas de los textos de cada capítulo están en `data-steps` del `<section>` (progreso 0–1, iguales a los marcadores de Blender).
