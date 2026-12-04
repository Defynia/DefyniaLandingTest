# Estado de las mejoras (prompt "hero 3D + escenas de producto")

Última actualización: 2026-12-03. Nada de esto tiene commit todavía.

Server local: `python -m http.server 8765 --bind 127.0.0.1` desde `LandingDefyV2-AntiSLOP/`, y abrir http://127.0.0.1:8765/LandingDefy-Anime/

## Hecho (revisado con capturas en 1440×900, 1280×720, 390×844 y 360×740, claro y oscuro)

### Prioridad alta
- **A. Indicador de scroll**: "Desliza / Haz scroll para descubrir" con línea y punto en loop, enlace a `#que-hacemos`.
  - Aparece al terminar la entrada (~2.3 s), hace un pulso si no hubo scroll en 4 s y se desvanece con scrub en el primer 4 %.
  - Frase de valor bajo el wordmark: "Redes, seguridad y datos para tu empresa."
  - Sin tramo muerto: algo responde desde el primer píxel de scroll.
  - Barra de progreso de 2 px bajo la nav (hero + productos): `pinProgress()` en `js/animations.js`.
- **B. Menú móvil**: pantalla completa, apertura con Anime.js (clip-path + stagger) y cierre más rápido.
  - Contenido: enlaces grandes, marcas, fila de tema Claro/Oscuro/Sistema, botón "Pedir diagnóstico", y correo/WhatsApp (salen al llenar `data-email` / `data-phone`).
  - Ícono de 44×44 con líneas de 1.5 px que se vuelven X.
  - Comportamiento: bloquea el scroll, usa `inert` en el resto, foco al primer enlace y de regreso al botón, cierra con Esc y al pasar a desktop, y hace scroll suave a la sección.
  - Archivo: `js/interactions.js`.
- `<meta name="robots" content="noindex">` agregado (quitarlo al lanzar).

### 1. Hero nuevo (wordmark → escudo)
- `js/three/ShieldHero.js` reescrito:
  - Wordmark 3D extruido, disolución por ruido con borde emisivo (`onBeforeCompile`) y partículas (`MeshSurfaceSampler` + `ShaderMaterial`, 36k en desktop y 14k en celular).
  - El escudo se condensa con "clic" (rebote + destello).
  - Asignación d,e→left · f→stem+arm · y,n,i,a→right.
- Encuadre por frustum con margen del 7 %. Posiciones en `PLACES` (fracciones del viewport).
- Ventanas en `HERO`:

  | Tramo | Contenido |
  |---|---|
  | 0–0.05 | wordmark quieto |
  | 0.05–0.40 | transformación |
  | 0.40–0.50 | "Diseñamos…" |
  | 0.50–0.80 | sectores |
  | 0.82 | marcas |

- Modo ligero sin partículas si la GPU es débil. `?lite=1` lo fuerza y `?lite=0` fuerza las partículas (necesario en Playwright/SwiftShader).
- Hero a 300vh (260vh en celular). Capítulos a 360vh (320vh en celular).
- Sin WebGL: escudo SVG + wordmark HTML. Con movimiento reducido: estático.
- `assets/wordmark.svg` se genera con `node LandingDefy-Anime/tools/wordmark.mjs`, ejecutado desde `LandingDefyV2-AntiSLOP/`.
  - Usa Outfit 600 (`tools/fonts/Outfit-600.ttf`) con opentype.js.
  - Une los contornos que se enciman rasterizando en Chrome (marching squares + Douglas-Peucker).

### Secciones
- Títulos `.section__title` con `splitText` por palabra.
- Tarjetas con stagger desde el centro.
- Línea SVG de "Así trabajamos" dibujada con scroll (`createDrawable`).
- Animación de layout en el mensaje del formulario (`js/form.js`).

### Pruebas
- `tests/ux-shots.mjs`: primera pantalla, a los 4 s y menú.
- `tests/hero-shots.mjs`: hero por puntos de progreso. Ejemplo: `SIZES=1440x900,390x844 SCHEMES=light,dark node LandingDefy-Anime/tests/hero-shots.mjs <carpeta> "?lite=0"`.

## Hecho el 2026-12-03

- **Vite** (`vite.config.mjs`, `base: './'`, salida en `dist/`). Desde `LandingDefyV2-AntiSLOP/`: `npm run dev`, `npm run build` y `npm run preview`.
- **Veeam en SVG**:
  - Diagrama en `index.html` (`data-layer="veeam"`), animado con scroll en `js/layers.js`.
  - Recorrido: sitio principal → copia local → copia externa → copia inmutable (candado) → restauración en verde con "0 errores" (scramble).
  - Se borraron el modelo 3D de Veeam y `tools/blender/veeam.py`.
- **Capas 2D** (`js/layers.js`, con estilos al final de `css/main.css`):
  - ClearPass: 3 dispositivos con su política. Aruba, paso 3.
  - Aruba Central: gráfica con anomalía. Aruba, paso 4.
  - Prism: 4 nodos que forman 1 clúster. Nutanix, paso 4.
  - Por ahora quedan encima del 3D viejo. Cuando haya renders, la cámara de Blender debe dejarles espacio abajo a la derecha (desktop) o en la mitad baja del escenario (celular).
- **Reproductor de secuencias** (`js/sequence.js`):
  - Se activa poniendo `data-sequence="<id>"` en el `.chapter`. Si `timeline.json` no carga, usa la escena 3D vieja.
  - Carga primero cada 8º cuadro y después el resto, siempre empezando por los más cercanos al scroll.
  - Decodifica con `createImageBitmap` y libera la memoria al alejarse del capítulo.
  - Elige la variante `d|m`-`light|dark` y cambia al cambiar el tema. Usa AVIF y, si no lo soporta, WebP.
  - Los captions se sincronizan con los `steps` de `timeline.json`.
  - Con movimiento reducido muestra el cuadro `still`.
- **Pipeline de cuadros**:
  1. En Blender, marcadores `paso1`, `paso1-fin`, `paso2`… y `fijo`. Exportar con `blender -b X.blend -P tools/blender/timeline.py -- tools/blender/renders/<id>/timeline.json`.
  2. Renders PNG en `tools/blender/renders/<id>/{d-light,d-dark,m-light,m-dark}/` (carpeta ignorada por git).
  3. `node LandingDefy-Anime/tools/frames.mjs <id>` genera AVIF y WebP en `assets/sequences/<id>/` y revisa el límite (6 MB desktop, 3 MB celular).
- **Referencias** en `tools/blender/refs/<producto>/ficha.md`. Las fotos y los PDF están ignorados por git: GitHub Pages publica el repo completo.
  - Fortinet: completo (datasheet oficial y foto del frente).
  - AP 730: medidas y puertos sí, fotos no.
  - CX 6300: casi nada.
  - Nutanix: specs de la G6, sin fotos.
- Pruebas nuevas:
  - `tests/chapter-shots.mjs <id> <carpeta> [p1,p2,...]` ahora acepta `SIZES`, `SCHEMES`, `REDUCE` y `BASE`.
  - `tests/sequence-check.mjs <carpeta> <capítulo> <secuencia> <p...>`.

## Pendiente

1. **Blender, FortiGate 400F (en curso)**: exterior modelado con las medidas y el frente del datasheet.
   - `tools/blender/fortigate_hd.py`: chasis, frente con Boolean MANIFOLD, puertos RJ45/SFP/USB como instancias de colección, LEDs, etiquetas y logo.
   - `tools/blender/studio.py`: HDRI de Poly Haven `studio_small_09_2k.hdr` (en `tools/blender/textures/`, ignorada por git; se baja de dl.polyhaven.org), fondo infinito, 4 luces de área, AgX Medium High Contrast y temas `light`/`dark`.
   - Se ejecutan desde la sesión del MCP: `import fortigate_hd, studio; fortigate_hd.build(); studio.setup('light'); studio.camera(...)`. Antes hay que agregar `tools/blender` a `sys.path`.
   - Escenas: `tools/blender/scenes/fortigate-400f_v00N.blend`. Renders de prueba: `tools/blender/renders/pruebas/`.
   - CPU solamente (i5-13420H): 1280×720 a 64 muestras tarda ~4 min por cuadro. Con 200 cuadros × 4 variantes, hay que decidir resolución y muestras antes de las secuencias.
   - Falta: interior (NP7 y CP9), parte trasera, horneado y animación de cámara.
   - **2026-12-03 (v004, en la GPU remota)**:
     - Corregido: piso oscuro negro puro (`Specular IOR Level` 0 en `studio.backdrop`).
     - Corregido: logo de la tapa y etiquetas en tinta mate (`spec=0.15` en `node_mat`).
     - Corregido: astilla en el puerto HA. Era el Boolean MANIFOLD del bisel; ahora usa EXACT.
     - Agregado: orejas de rack EIA (482.6 mm en total, ranuras a 6.35 y 38.1 mm).
     - Renders: `renders/pruebas/fg_34_{light,dark}.png`, `fg_frente_*.png` y `fg_ears_*.png`.
     - Cámara de acercamiento: `(-0.10,-0.46,0.075)` → `(-0.10,-0.1935,0.022)`, lente 70, f/5.6.
   - **Interior ilustrativo (v005)**: no hay fotos internas públicas del 400F. Se usó como referencia de estilo un teardown de un **100D** que dejó el usuario (`refs/fortinet/teardown-100d.jpg`; la placa dice FG-100D-GEN2).
     - El chasis ahora es charola (`tray_*`) con tapa `cover` hija de `cover_rig`; el logo de la tapa se mueve con ella. Para abrirla, animar `cover_rig.location`.
     - Contenido: PCB verde; disipadores `np7_sink`, `cp9_sink` y `cpu_sink` con chips `*_chip` marcados "NP7"/"CP9"; 2 DIMM, 4 ventiladores, 2 fuentes redundantes atrás, magnéticos, ICs y capacitores (semilla fija 400).
     - Renders: `renders/pruebas/int_open.png` (tapa levantada) e `int_front.png`.
     - Interior aprobado por el usuario ("el diseño me gusta").
     - **v006**: `highlight('np7'|'cp9', t, frame=None)` pasa el chip de níquel a rojo Fortinet con un contorno rojo; con `frame` inserta keyframes. Emisión máxima 2, porque con más el AgX lo vuelve rosa. Para destapar un chip, mover `np7_sink_rig` o `cp9_sink_rig`. Render: `renders/pruebas/np7_onoff.png`.
     - Siguiente: la animación de cámara siguiendo `keys` de `js/scenes/FortinetScene.js`, con marcadores `paso1..4`.
   - Renders de prueba entregados al usuario (sin respuesta todavía): `fortigate_34_light.png`, `fortigate_34_dark.png` y `fortigate_frente_light.png`.
     - Correcciones ya identificadas:
       - Tema oscuro: el piso negro refleja luz y se ve gris (debe ser negro puro).
       - Acercamiento: el foco cae en las rejillas y el interior de los puertos sale gris.
       - Logo de la tapa y etiquetas poco contrastados.
     - Cámara del 3/4 que funcionó: `studio.camera(col, (-0.42, -0.9, 0.26), (0.0, -0.01, 0.018), lens=60)`.
   - Lecciones del modelo:
     - Los cortadores no deben encimarse: el paso de los SFP 17–24 es 14.3 mm, por eso el hueco SFP es de 13.8 mm.
     - Boolean MANIFOLD, sin bevel en la placa ULL.
     - La caja `vent_shadow` va a 24 mm del frente.
   - **GPU remota**: el usuario tiene otra PC en la misma red con GPU y Blender, donde corre otra sesión de Claude Code con el MCP. Opciones:
     1. `/remote-control` en ambas sesiones y mandarle trabajo con SendMessage.
     2. SSH desde aquí con túnel `ssh -L 9876:localhost:9876 usuario@IP`, apagando antes el MCP del Blender local. Se necesitan IP, usuario, OpenSSH Server encendido y la llave `~/.ssh/id_ed25519.pub` en `authorized_keys`.
     - Para secuencias largas conviene `blender -b ... -P ...` allá y traer los PNG.
     - **Hecho (2026-12-03), opción 2**: PC `MSI` en 192.168.100.119, usuario `axel_`, RTX 3060 Laptop 6 GB, Blender 5.3 en `C:\Program Files\Blender Foundation\Blender 5.3\`.
       - Llave ya autorizada. Túnel: `ssh -N -L 9876:127.0.0.1:9876 axel_@192.168.100.119`, con el Blender local cerrado.
       - Scripts, HDRI y escenas copiados con `scp` a `C:\Users\axel_\defy-blender\` (agregar esa ruta a `sys.path`). Volver a copiar cada vez que se editen aquí.
       - OptiX activado en las preferencias. `studio.setup` usa la GPU si hay una.
       - 1920×1080 a 128 muestras: ~18 s por cuadro (en la CPU de aquí, 1280×720 a 64 muestras tardaba ~4 min).
2. **Aruba y Nutanix**: faltan fotos (AP 730, CX 6300, chasis NX), el datasheet del CX 6300 y confirmar qué modelo NX venden.
3. **Security Compute Rating (9×, 7×, 4×)**: no viene en el datasheet del 400F. Verificar en la página de gama media de Fortinet.
4. Renders finales, `frames.mjs` y `data-sequence` en cada capítulo. Al final, borrar `SceneManager` y las escenas 3D viejas (Three.js solo para el hero).
5. Decidir cómo publicar `dist/` en GitHub Pages.

## Bloqueos

- Claude Code bloqueó instalar paquetes y cargar pdf.js desde CDN. Los PDF se leen con un extractor local (`python -I tools/pdftext.py entrada.pdf salida.txt`).
- Vite y sharp ya están instalados.
- Opcional: `pip install pypdf` para leer los datasheets en PDF.
- Agregado como dependencia de desarrollo en `LandingDefyV2-AntiSLOP/package.json`: `opentype.js`, que solo usa `tools/wordmark.mjs`.

## Notas

- Regla del prompt: no agregar comentarios al código nuevo.
- Regla del proyecto: no poner líneas de co-autoría de Claude en commits ni PRs.
- Los fps no se midieron en un celular real; las capturas usan GPU por software.

## 2026-12-03 (tarde)
- Se quitaron las notas "Modelo 3D ilustrativo" (capítulos y pie de página) y `SceneManager.setCaption`. Se quedan los asteriscos de las cifras y el "Ejemplo ilustrativo." de la gráfica de Central.
- Celular: las tarjetas 2D (ClearPass, Central, Prism) tapaban el 3D.
  - `card()` en `js/layers.js` anima `--shrink` en el `.stage` y el CSS de ≤833px lo encoge (`scale`) y lo sube (`translate`). No toca `transform`, que ya usa `animations.js`.
  - La tarjeta baja a `calc(9vh + 6rem)`.
  - Capturas: `node LandingDefy-Anime/tests/layer-shots.mjs <carpeta>` con el server de Vite levantado.
  - Pendiente menor: en 360×740, una etiqueta del modelo de Aruba cruza el subtítulo durante el movimiento de cámara.

## Animación FortiGate (2026-12-03)
- `tools/blender/fortigate_anim.py`: 200 cuadros con la coreografía de `FortinetScene.js`.
  - Pasos: 3/4 → puertos → la tapa se va → disipador fuera y NP7 en rojo, con 10 paquetes de luz de los puertos al chip → CP9 → se rearma.
  - Marcadores `paso1..4`, `pasoN-fin` y `fijo` (0.44), con las mismas ventanas que los captions.
  - Cámara con Track To a `cam_target` y DOF enfocado ahí. En desktop, `shift_x -0.12` (producto a la derecha); en celular, 1080×1200 sin shift y lente ×0.95.
  - Fondo transparente (`studio.setup(..., transparent=True)`, piso como shadow catcher). El canvas deja ver el color real del capítulo (`#f5f5f7` / `#161617`), así que no hay rectángulo de otro color.
- Cuadros clave de prueba: `renders/pruebas/key_desktop.png`, `key_mobile.png` y `key2.png` (con ajustes). Unos 20 s por cuadro a 1920×1080 y 48 muestras.
- **Esperando aprobación** antes de la secuencia completa: 4 variantes, unas 3 h en la MSI.
  - Comando en la MSI, por variante: `blender -b -P C:\Users\axel_\defy-blender\fortigate_anim.py -- light d C:\Users\axel_\defy-blender\renders\fortinet 48`. Eso guarda `fortinet_d-light.blend`; luego `blender -b ...\fortinet_d-light.blend -a`.
  - Después: traer los PNG a `tools/blender/renders/fortinet/`, exportar `timeline.json` con `timeline.py`, correr `node LandingDefy-Anime/tools/frames.mjs fortinet` y poner `data-sequence="fortinet"` en `#red`.

## Render FortiGate en curso (2026-12-03, 17:00)
- Aprobado por el usuario ("que se vea como comercial de producto de Apple").
- Corre en la MSI: `C:\Users\axel_\defy-blender\render-fortinet.cmd`, lanzado por SSH en segundo plano. Variantes en orden: d-light, d-dark, m-light, m-dark, a 64 muestras.
- Salida: `C:\Users\axel_\defy-blender\renders\fortinet\<variante>\0001.png…`, con logs `log_<variante>.txt`. Unos 30 s por cuadro en desktop.
- **No cambiar `fortigate_anim.py` en la MSI hasta que termine**: cada variante lo vuelve a cargar.
- El error de `mcp/__init__.py unregister` al cerrar Blender en modo `-b` es ruido del add-on y no afecta.

## Nutanix en Blender (2026-12-03)
- `tools/blender/nutanix_hd.py`: chasis 2U de 438 × 760 × 87.9 mm, basado en el Intel H2224 y el NX G5 de las fotos.
  - Frente: 24 bahías SFF (instancias de `proto_drive`), con LED en tira por grupo de 6 (`disk_led_0..3`, morado de marca) y orejas con NODE 1–4.
  - Atrás: 4 nodos de media anchura (instancias de `proto_node`: 2 CPU con disipador de níquel, 16 DIMM, 3 ventiladores, RJ45, VGA, riser) y 2 fuentes al centro.
  - `glow(material, t, frame, peak)` anima la emisión; `node_glow` es la luz de las manijas de los 4 nodos.
- `tools/blender/anim.py`: helpers compartidos (`fr`, `key_loc`, `camera`, `markers`, `stage`). `fortigate_anim.py` sigue con su copia propia para no tocar el render en curso; migrarlo después.
- `tools/blender/nutanix_anim.py`: misma interfaz que el de Fortinet (`-- <tema> <d|m> <salida> [muestras]`).
  - Paso 1: chasis 3/4.
  - Paso 2: bahías al frente con los LED encendiéndose por grupo.
  - Paso 3: vuelta a la parte trasera; el `node4` sale 40 cm y hay macro de CPU y RAM.
  - Paso 4: el nodo regresa, se encienden juntos los 4 nodos y todos los discos, y el producto queda arriba a la derecha para dejar libre la tarjeta de Prism.
- Escena: `tools/blender/scenes/nutanix-nx_v001.blend`. Cuadros clave: `renders/pruebas/nxkey*.png` (`nxkey5_zones.png` marca la tarjeta y los captions).
- **Esperando aprobación** de los cuadros clave antes de la secuencia (se encola después de Fortinet).

## Cola de render y Aruba (2026-12-03, 18:10)
- Nutanix aprobado con la vista previa en la web: `data-sequence="nutanix"` en `#nutanix` y cuadros de prueba en `assets/sequences/nutanix/`. La versión final los reemplaza.
- Cola en la MSI: `render-all.cmd` hace Fortinet (4 variantes) y luego Nutanix (4). Usa `use_persistent_data` y `use_overwrite=False`: si se corta, se relanza y sigue donde iba.
  - Los cuadros de la vista previa de Nutanix quedaron en `renders/nutanix_preview` en la MSI, para que no se confundan con los finales.
  - La GPU ya va al 97 % (P0, conectada). Unos 21 s por cuadro en desktop y unos 13 s en celular. Las pruebas en el Blender abierto van por CPU para no quitarle GPU.
- Aruba:
  - `tools/blender/aruba_hd.py`: AP 730 de 240 × 240 × 56 mm, cuadrado redondeado blanco. Base de aluminio y tapa (`ap_shell_rig`) que se levanta. Interior con PCB, disipador, thermal pad azul, 2 escudos RF y 3 antenas (estilo del teardown del AP cuadrado).
  - Switch CX 6300M: 1U, 442 × 385 mm, 48 RJ45 en 2 bloques de 12×2, 4 SFP56, consola/USB y LEDs PoE (`sw_led`). Huecos con Boolean EXACT.
  - Cable `link` (curva Bézier, `bevel_factor_end` animado) del AP al switch.
  - `tools/blender/aruba_anim.py`:
    - Paso 1: AP abierto.
    - Paso 2: frente del switch con PoE encendiéndose.
    - Paso 3: el cable de luz se dibuja (Zero Trust).
    - Paso 4: vista amplia.
    - Desde el paso 3, los equipos van arriba para dejar libres las tarjetas de ClearPass y Central.
  - Sin fotos del exterior del AP 730 ni del CX 6300: la forma sale de las medidas de la ficha.
  - Escena `tools/blender/scenes/aruba_v001.blend`; cuadros clave `renders/pruebas/arkey2.png`. **Esperando aprobación.**

## Aruba v002 (2026-12-03)
- Fotos nuevas en `tools/blender/refs/aruba/`: exterior del AP 730, frente del CX 6300M, CX 5420 e interior del Instant On 1960. Se sacaron de `assets/models` porque esa carpeta se publica.
- AP: tapa blanca con petalos en espiral (bump procedural), base negra con aletas, logo HPE aruba networking, LEDs al frente y puerto lateral.
- Switch: negro, 4 bloques de 6x2 RJ45, 4 SFP, puertos de consola y gestion, pestaña naranja y logo aruba arriba.
- Cable de red real: curva gris oscuro que va por el piso desde el AP, con conector RJ45 transparente.
  - Entre 0.60 y 0.70 el conector se levanta, se alinea y entra al puerto 1, con la camara de cerca. En 0.71 se enciende el LED del puerto.
  - De 0.71 a 0.84, 5 pulsos morados viajan por el cable (Follow Path).
- Escena `tools/blender/scenes/aruba_v002.blend`; cuadros `renders/pruebas/arkey6.png`. **Esperando aprobacion.**

## Cola v2 y FortiGate en la web (2026-12-03, noche)
- Aruba v003: el cable entra al puerto del AP con su bota (antes empezaba flotando a 10 mm). Celular con `mobile_lens=1.3`.
- Cola nueva `render-all2.cmd` (Fortinet, Nutanix y Aruba). Cada variante carga `fast.py` (GPU, persistent data, sin sobrescribir). Si se corta, se relanza igual y sigue donde iba.
- CPU+GPU juntos lo hace más lento: 15.4 s contra 13.3 s por cuadro en la misma escena, porque la GPU espera al CPU. `fast.py` quedó solo con OptiX.
- El render en esta laptop (i5-13420H, sin GPU NVIDIA) tarda 8 min por cuadro contra 13–21 s en la MSI, así que no conviene. Esta máquina se usa para convertir cuadros (`frames.mjs`, unos 9 min por variante).
- FortiGate en la web: `data-sequence="fortinet"` en `#red`, por ahora solo con `d-light` (AVIF 4.49 MB).
  - `sequence.js` usa otra variante disponible mientras falta la que corresponde.
- En escritorio hay un degradado del color del capítulo (`--chap`) detrás del texto, en `.stage:has(.product-canvas)::before`, para que se lea sobre los acercamientos.
- WebP: el peso viene del alfa con pérdida cero, unos 21 MB. Con alfa con pérdida baja a 7 MB pero se ven bandas en las sombras, así que se queda como está. Solo lo usan navegadores sin AVIF.

## Rendimiento y cola de render (2026-12-04)
- Lighthouse (servidor local que sirve el código tal cual, como GitHub Pages):
  - Celular: rendimiento 53–56 → 63–68.
  - Escritorio: 47–57 → 63–76.
  - Accesibilidad y buenas prácticas en 100.
  - SEO en 54 solo por `noindex`; quitarlo al publicar en el dominio real.
- axe-core (reglas WCAG 2.2 AA, en lugar de WAVE): 0 errores en claro, oscuro y celular, medido con los colores finales.
- Técnicas aplicadas:
  - three.js, el escudo y las escenas se cargan con `import()` cuando el navegador queda libre.
  - `HERO` vive en `js/hero.js` para no cargar three.js antes de tiempo.
  - Sin GPU real (SwiftShader, llvmpipe) se queda el escudo SVG.
  - Los shaders se compilan con `compileAsync`.
  - El PMREM del escudo se calcula en una tarea aparte.
  - `scroll.js` no recalcula los timelines lejanos.
  - La fuente de Google carga sin bloquear el pintado y la imagen LCP lleva `fetchpriority="high"`.
- El costo que queda: compilar el PMREM, cerca de 1 s en celular simulado. Se podría guardar ya calculado.
- Cola en la MSI: tarea programada `defy-render` que corre `render-hidden.ps1` sin ventana; no depende de SSH. Log en `renders\chain.log`.
- FortiGate y Nutanix completos (4 variantes cada uno). Aruba en render.

## Cierre (2026-12-04, commit dadfdd3)

- Renders terminados: FortiGate, Nutanix y Aruba con sus 4 variantes, publicados.
- Limpieza: fuera el sistema GLB (SceneManager, ModelLoader, Choreo, Labels, Lighting, CameraController, js/scenes, assets/models, scripts de exportación), scripts de capturas sueltos, docs de la auditoría descartada y escenas .blend viejas (quedan aruba_v003, fortigate-400f_v006, nutanix-nx_v001). Los pasos de los textos están en `data-steps` del HTML.
- Antes de publicar: aviso de privacidad, `npm run build` con `SITE_URL` genera dist para Hostinger (SEO, robots, sitemap, .htaccess, contacto.php) y lista los pendientes.
- Pruebas: smoke 40/40, axe 0 violaciones (index y aviso, claro/oscuro/celular).
- Falta de defynia: correo/teléfono/ciudad, datos legales del aviso, SITE_URL, Security Compute Rating, modelo de Nutanix, revisión de textos. Captcha y límite por IP al subir a Hostinger.
