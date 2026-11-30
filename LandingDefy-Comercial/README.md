# LandingDefy-Comercial — versión de prueba basada en los videos

Landing estática (HTML + CSS + JS sin build). Three.js solo para el globo del hero (import map → `../node_modules`).

```bash
# desde LandingDefyV2-AntiSLOP/
python -m http.server 8777
# http://127.0.0.1:8777/LandingDefy-Comercial/        (?motion=1 fuerza animaciones si el sistema pide movimiento reducido)
```

## Qué se tomó de los videos

| Video | Uso |
|---|---|
| `DEFYNIA - Comercial 1.mp4` | Guion (pregunta, riesgos, +10 años, sectores, portafolio, acompañamiento, método, compromiso) y **5 clips de B-roll** recortados sin textos ni avatar: `sala`, `soc`, `ciudad`, `rack`, `cables` (≈0.9 MB en total, 720–1280 px, sin audio). |
| `DEFYNIA - Tecnología que protege…mp4` | Estética (violeta + teal, serif editorial, diagramas de red/Veeam/Nutanix redibujados en SVG) y la **presentación completa** comprimida a 720p (`defynia-presentacion.mp4`, 10.9 MB) que solo se descarga al abrir el modal. |

Los originales (275 MB) no se usan en la página. No se puso el video del avatar en automático: pesa, tiene audio y compite con el relato; queda como «Ver presentación 3:33».

## Estructura de la página

Hero con globo 3D → relato fijado de 3 estados (pregunta, impacto, riesgos) → empresa y 6 sectores → portafolio con escenario fijo (video + diagrama por capa) → servicios (órbita) → cómo trabajamos → presentación → contacto.

## Revisión anti-"cara de IA" (taste-skill + ui-ux-pro-max)

Skills instaladas en `.claude/skills/` con `npx skills add` (design-taste-frontend y ui-ux-pro-max).

- **Colores de marca** (blanco + morado del logo `#6d28d9`, turquesa `#00c2a8` de los videos) cargados con `start.mjs brand` de taste-skill; **tipografía** `SUSE + JetBrains Mono` del mismo repartidor. Lo que las skills marcan como cliché de IA es el morado en degradados, brillos y tintes lavanda: aquí el morado va plano y sólido (botones, íconos, bloque de contacto) y la banda del relato usa el morado oscuro `#140a2e`. Una versión oscura anterior (negro + carmesí) se descartó porque la marca es blanca y morada.
- **Quitado:** etiquetas sobre los títulos («Empresa mexicana · …», «01 · La pregunta»), palabras en cursiva resaltadas, la fila de cifras (10+ / 6 / 5), números en elementos paralelos, títulos «X. Y.», frases de contraste («No entregamos… y nos vamos»), rótulos bajo las imágenes, apariciones al hacer scroll en cada sección, carrusel de marcas.
- **Se queda:** entrada del hero al cargar, dos momentos fijados (relato y portafolio), globo WebGL como el único efecto, botón «Pausar animación».
- `copy-lint.mjs`: 0 FAIL, 0 WARN (el linter está hecho para inglés, así que en español revisa menos).
- `consistency.mjs` marca además fallos de estructura propios de su kit (secciones de exactamente 1 o 2 pantallas, sus `assets/`), que no se adoptaron porque implican rehacer la página sobre su plantilla.
- Los scripts de taste-skill no corren dentro de este proyecto porque el `package.json` raíz declara `"type": "commonjs"`; se corrieron desde una copia temporal.

## Pendiente

- Correo real en «Agendar una sesión» (`mailto:contacto@defynia.example` en `index.html`).
- Logotipos oficiales de partners (ahora son texto) y aviso de privacidad.
- El B-roll parece material de stock: confirmar licencia para uso web.
- Probado solo en Chrome escritorio (1568 px) y en un iframe de 390 px.
