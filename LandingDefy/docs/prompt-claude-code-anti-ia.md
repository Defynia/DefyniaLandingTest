# Prompt para Claude Code · LandingDefy sin "cara de IA"

> Copia todo lo que está debajo de la línea y pégalo en Claude Code, abierto en la carpeta que contiene `LandingDefy/` y `node_modules/`.

---

Eres diseñador de producto senior y desarrollador front-end. Vas a quitarle a la landing `LandingDefy/` (HTML + CSS + módulos ES, Anime.js 4.5, Three.js 0.187, sin build) los patrones que delatan un diseño hecho con IA. El resultado debe sentirse como el sitio de una empresa mexicana de ciberseguridad gestionada que opera Fortinet, Aruba, SentinelOne y Veeam: sobrio, específico, con criterio editorial. No es un rediseño de marca: el morado de defynia y el logotipo se quedan.

## 0. Antes de tocar nada

1. Lee `README.md`, `index.html`, `css/main.css`, `css/responsive.css`, `js/animations.js`, `js/main.js` y `js/scroll.js`.
2. Arma una tabla de auditoría (archivo `docs/auditoria-ia.md`) con cada patrón de la sección 2 que encuentres: selector o línea, qué es, qué decides (quitar / sustituir / conservar con justificación). No empieces a editar hasta tener la tabla.
3. Toma capturas "antes" a 1440 × 900 y 390 × 844 de: hero, banda, capítulo 01, propuesta, servicios, por qué, contacto y footer (con Playwright, `?motion=1`). Guárdalas en `docs/antes/`.

## 1. Qué NO se toca

- `js/scroll.js`, `js/three/SceneManager.js`, `ExplodedView.js`, `CameraController.js`, `ModelLoader.js` y la lógica de progreso 0–1. La reversibilidad del scroll está validada; no la rompas.
- Los modelos 3D de `js/scenes/FortinetScene.js` y `js/scenes/ArubaScene.js` ya se rehicieron (formato FortiGate 60F y AP-510, sin logotipos). No los sustituyas. Si los ajustas, sigue las reglas de la sección 6.
- Accesibilidad existente: `skip link`, `aria-*`, `sr-only`, `prefers-reduced-motion`, foco visible, `lang="es-MX"`, metadatos SEO/OG.
- Contenido comercial real (marcas, servicios, regla 3-2-1-1-0, "Servidores en México", "Soporte en español"). Se puede reescribir y reordenar, no inventar.

## 2. Patrones a eliminar (y qué poner en su lugar)

Cada punto indica dónde aparece hoy en este proyecto.

### Estructura y contenedores

1. **Texto de encabezado arriba del título (eyebrow/kicker).** Hoy hay 6 `.eyebrow`, `.hero__kicker` con punto pulsante y `.chapter__meta` ("01 · CAPA DE RED") encima de `.chapter__brand` encima de `.chapter__title`: tres niveles para decir una cosa.
   → Quita todos los eyebrows. Cada bloque lleva **un solo título** que diga lo concreto. En capítulos: un `h3` tipo "Firewall y SD-WAN con Fortinet" y el párrafo. Si una sección necesita contexto, va en el párrafo, no en una etiqueta encima.
2. **Cajas dentro de cajas.** Número encerrado en un recuadro dentro de una etiqueta (`.chapter__meta span`), botón en píldora dentro de una barra en píldora (`.nav` + `.nav__cta`), tarjetas `.process__steps li` con fondo y borde superior de acento dentro de una sección oscura, nodos circulares `.anatomy__steps .node`.
   → Máximo **un nivel de contenedor**. Agrupa con espacio, alineación y líneas divisorias, no con cajas. Los pasos de proceso son una lista ordenada con divisores, sin fondo.
3. **Carrusel/marquesina infinita.** `.band` (dos filas "Prevenir ✦ Detectar ✦…" y etiquetas de tecnología con "/", inclinada con `skewY(-3deg)`).
   → **Elimínala completa** (HTML, CSS y su animación en `animations.js`). Las marcas ya están en el hero. No la sustituyas por una fila de logotipos.
4. **Misma plantilla en todas las secciones** (etiqueta + título enorme + párrafo de entrada + bloque). → Varía la estructura según el contenido: la anatomía es una secuencia, los servicios son una tabla, el "por qué" es una lista de definiciones, el contacto son datos de contacto.
5. **Números decorativos.** `.chapter__ghost` (01–05 gigantes en contorno), `.svc__n`, numeración del índice lateral.
   → Numera **solo lo que es una secuencia real**: anatomía de una respuesta (detección → contención → reversión → recuperación) y "cómo trabajamos". Capítulos y servicios no llevan número.
6. **Repetición de contenido.** El texto de `.chapter__desc` de Fortinet se repite literal en el servicio 01; "Prevenimos, detectamos y te recuperamos" aparece en el hero, en la propuesta de valor y en el meta description; "un solo sistema/una sola operación" aparece 5+ veces.
   → Cada idea se dice una vez, en el lugar donde más pesa. Elimina `.value__statement` (repite el hero) y deja la anatomía. Los servicios dejan de repetir los capítulos (ver sección 3).

### Tipografía

7. **Monoespaciada en mayúsculas con tracking para "verse técnico".** Hoy: eyebrows, índice lateral, `figcaption`, `.svc__code`, `.channels dt`, `.anatomy em`, `.process em`, `.scroll-cue`, etiquetas 3D (11 `text-transform: uppercase` en `main.css`).
   → La monoespaciada se reserva para **datos técnicos reales** (nombres de puerto, comandos, IPs, códigos). Etiquetas y navegación en la fuente de texto, en tipo oración. Máximo 2 usos de mayúsculas en todo el sitio.
8. **Cuatro familias tipográficas** (Sora, Inter, DM Mono, Outfit). → Máximo dos: una sans para todo el texto y la monoespaciada solo para lo técnico. Outfit queda solo dentro del SVG del logotipo. Evita las elecciones "por defecto" de IA para titulares (Inter, Space Grotesk, Geist, Sora); Inter puede quedarse para texto corrido si así se usa en el CRM de defynia. Define una escala de 5–6 tamaños en variables CSS y úsala; elimina los `clamp()` sueltos.
9. **Texto con contorno** (`-webkit-text-stroke` en `.band .o`, `.chapter__ghost`, `.footer__word`) y **palabra gigante en el footer**. → Fuera los tres.
10. **Titulares de frase corta con punto para efecto** ("Cuatro servicios. Cero puntos ciegos.", "Hablemos.", "Escaneo continuo. Remediación priorizada."). → Titulares informativos, una sola oración.

### Color y efectos

11. **Cian neón sobre fondo casi negro + degradado morado→cian.** `--neon #22D3EE`, `.btn--neon`, `.progress__bar`, `.anatomy__line span`, `.dot` con halo, resplandor radial en `.contact::before`.
    → El morado de marca (#6D28D9 y su variante oscura) es el único acento. El cian desaparece salvo, si acaso, como anillo de foco. Ningún degradado en texto, botones, barras o fondos (los únicos degradados permitidos son la luz de las escenas 3D).
12. **Texturas de relleno**: rejilla de puntos con máscara radial en el hero, rejilla de 64 px en `.solutions::before`, líneas de "circuito" y círculos en `.hero__geo`, cubos flotantes `.hero__cubes`, el emblema de 4 cuadros que giran en `.emblem`. → Quítalas. Si un fondo necesita algo, que sea un color plano distinto, no un patrón.
13. **Barra de navegación de vidrio en píldora flotante** (`backdrop-filter`, borde translúcido, barra de progreso dentro). → Barra fija normal a todo el ancho, fondo sólido, sin blur, sin barra de progreso. El CTA es un botón normal.
14. **Todo en píldora** (`border-radius: 999px` en botones, nav y enlaces). → Un solo radio pequeño (4–6 px) para controles; secciones y listas sin radio.
15. **Flechas y separadores decorativos**: "→" en cada enlace, "↗" en cada botón, cadenas "A · B" en `figcaption`, guiones de 22 px antes de cada `li` (`::before`). → Flecha solo en enlaces que llevan a otra página; listas con viñeta normal o sin viñeta; pies de figura como texto simple.

### Movimiento

16. **Animación en todo.** Hero letra por letra, títulos palabra por palabra (`data-split-words`), 19 `data-reveal`, botones magnéticos (`data-magnet`), "Hablemos." letra por letra, indicador "Desplázate" animado.
    → Presupuesto de movimiento: **las escenas 3D ligadas al scroll son el único momento coreografiado del sitio**. El resto aparece sin animación o con un único fundido corto (≤ 250 ms, sin desplazamiento, sin escalonado). Elimina `splitText`, `magnets()` y el indicador de scroll.
17. **Scroll secuestrado de más.** Hero 175vh + 5 capítulos × 340vh + propuesta 230vh + por qué 260vh ≈ 24 pantallas para una landing.
    → Hero sin `sticky` (100svh como máximo). Capítulos a ~220vh (ajusta `.chapter { height }`; las fases de `ExplodedView` son proporcionales, no hay que tocarlas). "Por qué" sin pin. Meta: ≤ 13 pantallas en escritorio.

### Texto (español de México)

18. Prohibido: tricolones de eslogan ("prevenimos, detectamos y te recuperamos"), "pieza por pieza", "cero puntos ciegos", "un solo sistema", "se adelanta", "solución integral", "de punta a punta", "sin fricción", "potencia/impulsa/eleva/transforma", "inteligente" como adjetivo comodín, "con IA" si no explica qué hace la IA.
19. Cada titular debe poder leerse **solo en el sitio de defynia**: menciona la marca del fabricante, el tipo de empresa cliente, una cifra verificable o un entregable concreto. Si no hay dato, escribe la oración simple y deja `[PENDIENTE: dato]` en un comentario HTML. No inventes cifras, clientes ni testimonios.
20. Botones con el verbo de lo que pasa: "Agendar diagnóstico", "Escribir por WhatsApp", "Enviar correo". Nada de dos botones primarios juntos.

## 3. Cambios por sección

- **Hero**: el `h1` deja de ser la palabra "defynia" (el logotipo ya está en la barra). Titular = propuesta concreta, p. ej. "Operamos la seguridad de tu red, tus equipos y tus respaldos con Fortinet, Aruba, SentinelOne y Veeam." Un párrafo de apoyo, un botón principal y un enlace de texto. Sin kicker, sin cubos, sin geometría, sin indicador de scroll. Alineado a la izquierda, ancho de línea ≤ 60 caracteres.
- **Banda**: eliminada.
- **Intro de soluciones**: un párrafo de transición o nada. Sin "Cada capa, desarmada pieza por pieza."
- **Capítulos 01–05**: título único + párrafo + lista de máximo 3 puntos sin decoración + enlace "Cotizar". Quita `.chapter__ghost`, `.chapter__meta` y el tamaño gigante de `.chapter__brand` (la marca va dentro del título). El pie de la escena 3D es texto pequeño en tipo oración. El índice lateral se queda, en la fuente de texto, tipo oración y sin números.
- **Propuesta de valor**: quita `.value__statement`. La anatomía de una respuesta sube y conserva su numeración (es una secuencia real); línea de tiempo con una línea simple de 1 px en el morado de marca, sin degradado ni círculos.
- **Servicios**: deja de repetir los capítulos. Conviértelo en una tabla real (`<table>`): Servicio | Qué hacemos nosotros | Qué recibes | Frecuencia. Lo que no esté en el contenido actual va como `[PENDIENTE]` en comentario, no inventado. Sin hover que mueva el texto.
- **Cómo trabajamos**: lista ordenada con divisores, sin tarjetas. El "Entregable" es texto normal.
- **Por qué defynia**: la lista de definiciones a todo el ancho en dos columnas; quita el emblema SVG.
- **Contacto**: sin "Hablemos." gigante ni resplandor. Título informativo, datos de contacto visibles y botones que hagan algo real (`mailto:`, `tel:`, WhatsApp `https://wa.me/`) leyendo `data-email` / `data-phone`; hoy apuntan a `#canales` dentro de la misma página. Si los datos siguen vacíos, el botón no se muestra.
- **Footer**: logotipo pequeño, enlaces, aviso de privacidad (`[PENDIENTE: URL]`), año. Sin wordmark gigante.

## 4. Sistema visual resultante

Deja en `:root` solo variables con rol: `--bg`, `--bg-dark`, `--text`, `--text-muted`, `--brand`, `--brand-dark`, `--line`, `--ok`, `--warn`, `--risk` (estos tres solo en la escena de vulnerabilidades y en estados), escala tipográfica (`--fs-1`…`--fs-6`) y espaciado (`--space-1`…`--space-7`). Borra variables sin uso. Alterna secciones claras y oscuras por contenido, no por costumbre; el bloque de soluciones con 3D puede seguir oscuro.

## 5. Criterios de aceptación (verifícalos tú)

- `grep -c 'eyebrow' index.html` = 0; no existe `.band`, `.hero__cubes`, `.hero__geo`, `.chapter__ghost`, `.footer__word`, `.emblem`.
- `grep -E 'text-stroke|backdrop-filter|gradient\(' css/*.css` sin resultados.
- `text-transform: uppercase` ≤ 2 en todo el CSS; `border-radius: 999px` = 0.
- Sin `splitText`, `magnets`, `data-magnet`, `data-split-*` en HTML/JS.
- Ningún texto aparece dos veces en la página (compara párrafos con un script).
- Altura total del documento a 1440 × 900 ≤ 13 × 900 px.
- Contraste AA en todo el texto (incluye el texto secundario sobre fondo oscuro).
- Consola sin errores; con `prefers-reduced-motion` todo es visible.
- Capturas "después" en `docs/despues/` con los mismos encuadres que el paso 0, y un `docs/auditoria-ia.md` actualizado con lo que se hizo en cada punto.

## 6. Reglas para los modelos 3D (si los tocas)

- Proporciones de los equipos reales: FortiGate serie 60F 216 × 38,5 × 160 mm, carcasa blanca con paneles oscuros; Aruba AP-510 200 × 200 × 46 mm, blanco. Sin logotipos ni marcas registradas en texturas.
- La serigrafía (rótulos de puertos y LEDs) se dibuja con las mismas coordenadas que las piezas: nunca un rótulo escrito a mano en otra posición. Si un rótulo no cabe en el ancho de su puerto, se comprime; nunca invade al vecino.
- Nada interno atraviesa la carcasa en el estado ensamblado (antenas, disipadores, cables).
- Despiece con 5–7 piezas con significado (cubierta, chasis, paneles, placa, disipador, soporte), no decenas de piezas sueltas volando.
- Materiales PBR con rugosidad realista (plástico 0.4–0.55, metal 0.3–0.45); sin brillos de neón; LEDs emisivos pequeños.
- Verifica con capturas en p = 0.05, 0.3 y 0.66 a 1440 px y con `mobile: true`.

Al terminar, dame: resumen de cambios por sección, lista de `[PENDIENTE]` que necesito llenar y las capturas antes/después.
