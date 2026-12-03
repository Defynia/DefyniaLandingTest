# LandingDefy-Anime — landing B2B de defynia

Landing estática (HTML + CSS + módulos ES, sin build), con **Anime.js 4.5** y **Three.js 0.187** instalados con npm en la raíz del repo. El formulario usa **PHP 8** (`contacto.php`). Plan, decisiones y pendientes en [`PLAN.md`](PLAN.md).

## Ejecutar

Sirve **la raíz del repo** (el import map apunta a `../node_modules`):

```bash
npm install
python -m http.server 8765
# http://127.0.0.1:8765/LandingDefy-Anime/
```

`?motion=1` fuerza la animación completa aunque el sistema pida «reducir movimiento».

## Estructura

```
LandingDefy-Anime/
├── index.html              secciones y SEO
├── contacto.php            formulario: límites, captcha, filtrado y correo (ver PLAN.md)
├── css/main.css            tokens (tema claro/oscuro), componentes, estados de animación y responsivo
├── js/
│   ├── main.js             createScope de Anime.js: arma o revierte todo por breakpoint/movimiento
│   ├── scroll.js           progreso de scroll 0–1 por sección (exacto y reversible)
│   ├── animations.js       inicio, entrada de capítulos y textos sincronizados, apariciones, «Hablemos.»
│   ├── form.js             validación en línea y envío del formulario
│   ├── interactions.js     interruptor de tema, menú en celular, enlaces de contacto
│   ├── three/              ShieldHero (escudo 3D), SceneManager, ModelLoader, Choreo (coreografía), Labels…
│   └── scenes/             recorrido de cada producto: fotogramas de cámara y piezas + ventanas de texto
├── assets/
│   ├── logo-shield.svg     escudo trazado (4 piezas)
│   └── models/             GLB de Blender + manifest.json
├── tools/blender/          scripts que generan los GLB (build-all.sh)
└── tests/                  Playwright (smoke.mjs) y PHP (contacto.test.mjs)
```

## Modelos 3D

Se generan con Blender por script, sin abrir la interfaz: `sh tools/blender/build-all.sh`. Cada objeto de primer nivel del GLB es una pieza con un id estable y las propiedades `explode` ([x, y, z] en metros, con Y hacia arriba y Z hacia el frente) y `label`.

La animación de cada producto vive en `js/scenes/<Producto>Scene.js`. Son fotogramas clave por progreso con:
- **por pieza:** `x` (separación), `o` (opacidad) y `l` (etiqueta visible);
- **cámara:** `az`, `el`, `dist` y `focus` (la pieza a la que mira);
- **`steps`:** las ventanas de los textos.

`Choreo.js` los interpola y es función pura del progreso, así que el scroll hacia atrás reproduce lo mismo.
