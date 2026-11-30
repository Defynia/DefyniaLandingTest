# LandingDefy (versión sobria) — landing de defynia

> Variante de `../LandingDefy/`: hero, anatomía, servicios (tabla), por qué, contacto y footer con diseño sobrio y estáticos; el apartado 3D (#soluciones) se conserva igual que en la versión original. Detalle en `docs/auditoria-ia.md`. Se abre en `http://127.0.0.1:8765/LandingDefy-sobria/`.

Landing estática (HTML + CSS + módulos ES, sin build) con **Anime.js 4.5** para las animaciones y **Three.js 0.187** (WebGL) para las escenas 3D de producto. Ambas librerías están instaladas con npm en la raíz del proyecto. La maqueta original (`OptionC.dc.html`) no se modificó.

## Ejecutar

Sirve **la raíz del proyecto** (el import map apunta a `../node_modules`):

```bash
# desde la carpeta OpcionDiseño/
npm install            # animejs + three
python -m http.server 8765
# abrir http://127.0.0.1:8765/LandingDefy/
```

- `?motion=1` fuerza la experiencia animada aunque el sistema tenga activado «reducir movimiento» (útil para revisarla).
- Cada `.stage` expone `data-progress` (0–1) en DevTools para depurar el scroll.

## Estructura

```
LandingDefy/
├── index.html                 secciones, SEO/Open Graph; un <div class="stage"> vacío por capítulo
├── css/                       main.css · animations.css · responsive.css
├── js/
│   ├── main.js                createScope de Anime.js: arma o revierte todo por breakpoint/movimiento
│   ├── scroll.js              progreso de scroll normalizado 0–1 por sección (exacto y reversible)
│   ├── animations.js          hero, banda, texto de capítulos, propuesta, servicios, por qué, contacto
│   ├── interactions.js        botones magnéticos y enlaces de contacto (mailto:, wa.me, tel:)
│   ├── three/
│   │   ├── SceneManager.js    monta y desmonta una escena WebGL por capítulo (carga diferida)
│   │   ├── ModelLoader.js     GLB/GLTF según assets/models/manifest.json o modelo procedural
│   │   ├── CameraController.js órbita de cámara por fotogramas clave del progreso
│   │   ├── Lighting.js        entorno PBR, luz clave con sombra, contraluces de marca
│   │   ├── ExplodedView.js    estados A–E de la vista explosionada (función pura del progreso)
│   │   ├── Labels.js          etiquetas técnicas en SVG proyectadas desde 3D
│   │   └── parts.js           materiales y utilidades para construir piezas
│   └── scenes/                FortinetScene · ArubaScene · SentinelOneScene · VeeamScene · VulnerabilitiesScene
├── assets/models/             manifest.json + carpetas para GLB autorizados (ver su README)
└── docs/evidencias/           capturas de la validación en navegador
```

`js/product-scenes.js` es la versión anterior de las escenas. Ya no se importa en ningún sitio y se puede borrar.

## Escenas 3D (capítulos 01–05)

Cada escena es un objeto Three.js formado por **piezas 3D independientes** (mallas o grupos), cada una con posición y rotación de partida, desplazamiento y rotación al separarse, escala, orden de animación y etiqueta. El progreso de scroll del capítulo (0–1) define todo:

| Progreso | Estado |
|---|---|
| 0.00–0.12 | **A**: el producto entra ensamblado |
| 0.12–0.30 | La cámara gira alrededor del producto (de 3/4 frontal a perspectiva lateral) |
| 0.30–0.42 | **B**: la carcasa se separa (piezas de orden 0) |
| 0.42–0.60 | **C**: vista explosionada; las demás piezas salen escalonadas por orden y la cámara se aleja |
| 0.60–0.75 | **D**: vista técnica; aparecen las etiquetas |
| 0.75–0.92 | **E**: reconstrucción en orden inverso (la última pieza en salir es la primera en volver) |
| 0.92–1.00 | Transición al siguiente capítulo |

La pose es una **función pura del progreso**: el scroll hacia atrás reproduce exactamente los estados anteriores. Ya está validado con saltos en ambos sentidos.

| # | Capítulo | Lado del producto | Representación |
|---|---|---|---|
| 01 | Fortinet | derecha | Firewall de escritorio sin ventilador con el **formato de la serie FortiGate 60F** (216 × 38,5 × 160 mm, carcasa blanca, paneles oscuros), sin logotipos. 6 piezas: cubierta con rejillas laterales, chasis con patas, panel de puertos (USB 3.0, CONSOLE, WAN1, WAN2, DMZ, A, B, 1–5), panel de LEDs (PWR, STATUS, HA y enlace por puerto), placa con conectores RJ45 y magnéticos, disipador pasivo. La serigrafía se calcula con las mismas coordenadas que los conectores. Interior ilustrativo. |
| 02 | Aruba | izquierda | Access point Wi-Fi 6 de techo con el **formato de la serie AP-510** (200 × 200 × 46 mm, blanco), sin logotipos. 6 piezas: radomo abombado con LEDs, carcasa con bahía de puertos (E0 PoE, E1, USB, consola), soporte de techo, disipador, placa con blindajes de radio y cables coaxiales, 6 antenas internas que quedan dentro de la carcasa. Interior ilustrativo. |
| 03 | SentinelOne | derecha | **Conceptual**: endpoint genérico, 3 capas de protección, procesos monitorizados y una amenaza que queda aislada en una celda. |
| 04 | Veeam | izquierda | **Conceptual**: servidor de producción, repositorio, envolvente inmutable con candado, 3 copias (regla 3-2-1) y anillo de restauración. |
| 05 | Vulnerabilidades | derecha | **Conceptual**: plataforma de infraestructura, activos, superficie de ataque, capas de protección y puntos de riesgo Crítica/Alta/Media/Baja. |

### Rendimiento y memoria

- **Carga diferida:** un capítulo crea su `WebGLRenderer` solo cuando está cerca del viewport (`IntersectionObserver`, margen del 60 %). Al alejarse se liberan geometrías, materiales, texturas y el contexto (`forceContextLoss`). Al recorrer toda la página se midieron **1 o 2 contextos vivos como máximo**.
- **Render bajo demanda:** sin bucle continuo; se dibuja solo cuando cambia el progreso (con amortiguación que siempre converge).
- **Resolución:** `pixelRatio` limitado a 2 en escritorio y 1.5 en móvil. En móvil también se desactivan las sombras, se reduce la geometría y la cámara se aleja (×1.18).
- **Materiales compartidos** por clave (menos programas de shader) y `THREE.Cache` para los GLB.

### Por qué el scroll no usa `onScroll({ sync })`

Con Anime.js 4.5, `onScroll` con `sync: true` o con un número (suavizado) **no registraba algunos saltos de scroll**: enlaces del menú y del índice, Inicio/Fin, arrastrar la barra. Los timelines quedaban congelados a medio camino. Por eso `js/scroll.js` calcula el progreso 0–1 de cada sección (umbrales con la misma sintaxis: `'top top'`, `'bottom bottom'`…) y hace `seek()` sobre los timelines de Anime.js. Las secuencias, eases y stagger siguen siendo de Anime.js. `onScroll` se sigue usando para las apariciones que solo se reproducen una vez.

## Resto de la página

Hero «defynia», banda cinética, propuesta de valor, anatomía de una respuesta, servicios, cómo trabajamos, por qué defynia, contacto, SEO, navegación, índice lateral y responsive. El acento claro es lila de la marca (`--neon: #A78BFA`), ya no cian.

## Pendiente (no oculto)

- **Modelos oficiales de FortiGate y Aruba:** no se encontró ningún GLB/CAD con licencia comercial y separado por piezas. Ver `assets/models/README.md` (qué se buscó, por qué no sirve y cómo conectar el archivo correcto sin tocar código). Mientras tanto, la página rotula esos modelos como «Modelo 3D ilustrativo, sin marcas del fabricante».
- **SKU:** el contenido original no especifica qué FortiGate ni qué AP Aruba vende DEFYNIA.
- **Contacto:** llenar `data-email` / `data-phone` (formato internacional) en `<section id="contacto">` y `[Ciudad, México]`. Sin datos, los botones no se muestran.
- **Faltan:** logotipos oficiales de partners, imagen Open Graph (PNG 1200×630) y la URL del aviso de privacidad.
- **Sin WebGL** el capítulo muestra «Visualización 3D no disponible» y el texto comercial completo.
- **No probado:** solo se probó en Chrome de escritorio (1440 px) y en un iframe de 390 px; falta Safari/iOS, Firefox y dispositivos reales de gama media.

## Dependencias

`animejs@^4.5.0` y `three@^0.187.0` (npm, en la raíz). Las fuentes se cargan de Google Fonts, igual que en la maqueta original. Para publicar sin `node_modules`, copia `node_modules/animejs/dist/bundles/anime.esm.min.js`, `node_modules/three/build/three.module.js`, `three.core.js` y las *addons* usadas (`GLTFLoader`, `RoomEnvironment`, `RoundedBoxGeometry` y sus dependencias), y ajusta el import map.
