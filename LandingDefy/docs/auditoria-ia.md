# Auditoría de patrones "cara de IA" · LandingDefy

> **Actualización (2026-11-26): se revirtió a la versión mezclada.** El cliente prefirió conservar el diseño original (wordmark gigante animado, banda, animaciones, toda la información). De esta auditoría solo se mantienen: cian → lila de marca (`--neon: #A78BFA`, luces y escenas 3D), textos repetidos reescritos (propuesta y servicios) y botones de contacto reales (`mailto:` / `wa.me`, ocultos sin datos). La tabla de abajo describe la versión anti-IA que se descartó; las capturas de `docs/despues/` son de la versión mezclada.

Estado de partida: `index.html` 411 líneas, `main.css` 242, altura del documento 26 391 px a 1440 × 900 (29,3 pantallas). Capturas en `docs/antes/`.

| # | Patrón | Dónde estaba | Decisión | Resultado |
|---|---|---|---|---|
| 1 | Eyebrows / kicker / meta encima del título | 6 × `.eyebrow` (soluciones, propuesta, anatomía, servicios, por qué, contacto); `.hero__kicker` + `.dot` pulsante; `.chapter__meta` + `.chapter__brand` + `.chapter__title` en los 5 capítulos | Quitar. Un solo título por bloque; la marca entra en el `h3` || Hecho. 0 eyebrows; cada capítulo es `h3` con la marca + párrafo + lista |
| 2 | Cajas dentro de cajas | `.chapter__meta span` (número en recuadro), `.nav` píldora + `.nav__cta` píldora, `.process__steps li` con fondo y borde de acento, `.anatomy__steps .node` circulares | Quitar. Un nivel de contenedor; divisores de 1 px || Hecho. Nav de barra completa; pasos en `<ol>` con divisor de 1 px, sin fondo ni nodos |
| 3 | Marquesina infinita | `.band` (HTML, CSS, `band()` en `animations.js`, `skewY(-3deg)`) | Eliminar completa, sin sustituto || Hecho. Eliminada (HTML, CSS y `band()`) |
| 4 | Misma plantilla en cada sección | etiqueta + `.display` + párrafo + bloque en soluciones, servicios, por qué, contacto | Sustituir: secuencia (anatomía), `<table>` (servicios), `<dl>` (por qué), datos (contacto) || Hecho. Anatomía `<ol>`, servicios `<table>`, por qué `<dl>` a 2 columnas, contacto `<dl>` de datos |
| 5 | Números decorativos | `.chapter__ghost` 01–05, `.svc__n`, números del `.rail` | Quitar. Numerar solo anatomía y "cómo trabajamos" || Hecho. Solo anatomía y "cómo trabajamos" llevan número (contador CSS) |
| 6 | Contenido repetido | `.chapter__desc` Fortinet = servicio 01; Veeam/Vuln = servicios 03/04; "Prevenimos, detectamos y te recuperamos" en hero, `.value__statement` y meta; "una sola operación / un solo sistema" ×6 | Quitar `.value__statement`; servicios pasan a describir entrega, no tecnología || Hecho. Script de comparación: 0 textos repetidos en `<main>` |
| 7 | Mono en mayúsculas con tracking | 11 `text-transform: uppercase`: eyebrow, kicker, rail, band, meta, figcaption, svc__code, anatomy em, channels dt, scroll-cue, etiquetas 3D | Sustituir por fuente de texto en tipo oración; mono solo para `3-2-1-1-0` || Hecho. 0 `uppercase`; mono del sistema solo en `<code>3-2-1-1-0</code>`; etiquetas 3D en tipo oración |
| 8 | Cuatro familias (Sora, Inter, DM Mono, Outfit) + `clamp()` sueltos | `<link>` de Google Fonts, `--f-*`, ~30 `clamp()` | IBM Plex Sans para todo; mono del sistema para datos técnicos; Outfit solo en el wordmark (cargada con `text=defynia`). Escala `--fs-1…6` || Hecho. IBM Plex Sans + mono del sistema; Outfit solo en el wordmark. `--fs-1…6`, 0 `clamp()` |
| 9 | Texto con contorno y palabra gigante | `.band .o`, `.chapter__ghost`, `.footer__word` | Quitar los tres || Hecho. Sin `text-stroke`; footer con logo pequeño |
| 10 | Titulares de frase corta con punto | "Cuatro servicios. Cero puntos ciegos.", "Hablemos.", "Escaneo continuo. Remediación priorizada.", "Cada capa, desarmada pieza por pieza." | Sustituir por titulares informativos de una oración || Hecho. Titulares de una oración con marca o entregable |
| 11 | Cian neón + degradado morado→cian | `--neon`, `.btn--neon`, `.progress__bar`, `.anatomy__line span`, `.dot`, `.rail .is-active`, `.chapter__link`, `.contact::before`, luz cian en `Lighting.js`, brillos `#22d3ee` en escenas conceptuales | Quitar. Morado de marca como único acento || Hecho. Sin `--neon` ni `gradient(`; luz cian de `Lighting.js` → luz neutra; `#22d3ee` → `#a78bfa` en escenas conceptuales (Fortinet/Aruba sin tocar) |
| 12 | Texturas de relleno | rejilla de puntos en `.hero__pin::before`, rejilla 64 px en `.solutions::before`, `.hero__geo`, `.hero__cubes`, `.emblem` | Quitar || Hecho. Fondos planos |
| 13 | Nav de vidrio flotante | `.nav` con `backdrop-filter`, borde translúcido y `.progress` | Barra fija a todo el ancho, fondo sólido || Hecho. Barra fija sólida, 0 `backdrop-filter`, sin barra de progreso |
| 14 | Todo en píldora | `border-radius: 999px` en `.btn`, `.nav`, `.nav__links a` | Radio único de 4 px || Hecho. `--radius: 4px`; 0 `999px` |
| 15 | Flechas y separadores decorativos | "→" en 5 `.chapter__link`, "↗" SVG en 2 botones, "A · B" en figcaption, guiones `::before` en `.chapter__list li` y `.svc__body li`, "Volver arriba ↑" | Quitar || Hecho. Sin flechas; listas con viñeta normal; pie de figura en texto simple |
| 16 | Animación en todo | `hero()` letra por letra, `data-split-words` ×3, 19 `data-reveal`, `magnets()`, "Hablemos." letra por letra, `.scroll-cue`, emblema, filas de servicios | Solo las escenas 3D ligadas al scroll; el resto estático || Hecho. Sin `splitText`, `magnets`, `data-reveal`, `scroll-cue`. Solo la entrada/salida del escenario 3D y las escenas |
| 17 | Scroll secuestrado | hero 175vh, capítulos 5 × 340vh, propuesta 230vh, por qué 260vh | Hero 100svh sin sticky; propuesta y por qué sin pin; capítulos más cortos || Hecho. Hero 100svh; propuesta y por qué sin pin; capítulos 160vh → 11 054 px = 12,3 pantallas (antes 29,3) |
| 18 | Muletillas | "prevenimos, detectamos y te recuperamos", "pieza por pieza", "cero puntos ciegos", "un solo sistema", "se adelanta", "inteligente", "con IA" | Reescribir || Hecho. Ninguna muletilla de la lista en la página |
| 19 | Titulares genéricos | "Perímetro inteligente…", "Recuperación garantizada…" | Marca del fabricante o entregable en cada titular || Hecho. Cada titular nombra fabricante, cliente o entregable; `[PENDIENTE]` donde falta dato |
| 20 | Botones vagos / dos primarios juntos | "Empezar diagnóstico" + "Ver soluciones"; "Solicitar diagnóstico" + "Solicitar cotización" apuntando a `#canales` | Verbo real (`mailto:`, `wa.me`) y un solo primario || Hecho. "Agendar diagnóstico" (`mailto:`) + "Escribir por WhatsApp" (`wa.me`), ocultos sin datos |

**Se conserva:** `js/scroll.js`, `SceneManager.js`, `ExplodedView.js`, `CameraController.js`, `ModelLoader.js`, modelos Fortinet/Aruba, skip link, `aria-*`, `sr-only`, `prefers-reduced-motion`, `lang="es-MX"`, SEO/OG, índice lateral (sin números).

## Desviaciones conscientes

- **Capítulos a 160vh, no 220vh.** Con 5 × 220vh solo los capítulos suman 11 pantallas y la meta de ≤ 13 es imposible. A 160vh cada despiece dura 0,6 pantallas de scroll. Se ajusta con `--chapter-h` en `.chapter`.
- **`--ok`, `--warn`, `--risk` no se crearon**: los colores de riesgo viven dentro de `VulnerabilitiesScene.js` (canvas) y el CSS no los usa; una variable sin uso habría que borrarla.
- **Variables extra** `--text-inv`, `--text-inv-muted`, `--line-inv`: texto y divisores sobre fondo oscuro, necesarias para AA.
- **Contraste:** todo el texto pasa AA. El índice lateral aparece como falso positivo en el script porque se mide contra el fondo claro del `body`, pero solo es visible sobre la sección oscura.

## Verificación (1440 × 900 y 390 × 844, Chrome)

- Altura: 11 054 px a 1440 (12,3 pantallas); 9 786 px a 390.
- Consola sin errores con `?motion=1` y con `prefers-reduced-motion` (todo visible, escenas 3D en vista técnica fija).
- Botones de contacto probados inyectando datos: `mailto:…?subject=…`, `https://wa.me/525512345678`, `tel:+525512345678`.
- Capturas en `docs/despues/` con los mismos encuadres que `docs/antes/` (la banda ya no existe, por eso no tiene captura "después").
