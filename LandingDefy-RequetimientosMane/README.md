# LandingDefy-RequetimientosMane: página de Inicio según los requerimientos de Emmanuel (v3.1)

Página estática (HTML + CSS + JS sin dependencias). Se sirve desde la carpeta raíz:

```bash
# desde LandingDefyV2-AntiSLOP/
python -m http.server 8777
# http://127.0.0.1:8777/LandingDefy-RequetimientosMane/
node LandingDefy-RequetimientosMane/js/search.test.mjs   # prueba del buscador y de los datos
```

## Diseño (taste-skill + ui-ux-pro-max)

- Colores de marca con `start.mjs brand`: blanco, morado `#6d28d9` en botones y detalles, un solo fondo oscuro (Emergencias) para contraste (Paso 10).
- Tipografía repartida por taste-skill para servicios técnicos: **Familjen Grotesk + IBM Plex Mono** (distinta de la landing comercial).
- Sin WebGL, carruseles ni efectos: el brief pide «sin efectos innecesarios». Lo único animado: entrada del banner y pulsos del mapa (con botón de pausa; quieto con movimiento reducido).
- `copy-lint.mjs`: 0 FAIL, 0 WARN. Avisa de un título «X. Y.» («Protegemos su operación. Impulsamos su crecimiento.»): es el mensaje que propone el documento y es el único.

## Qué cubre del documento

| Paso | Dónde |
|---|---|
| 2 · Menú en orden y botón «Solicitar diagnóstico gratuito» siempre visible | header; en celular el botón pasa a barra fija abajo |
| 3 · Los 11 bloques de Inicio en orden | banner · fabricantes · ¿qué necesita resolver? · nosotros + 5 pasos · servicios · diagnóstico · por qué · industrias · emergencias · dónde trabajamos · contacto |
| 5 · Soluciones por lo que busca el cliente | selector «¿Qué necesita resolver?» con subcategorías y productos |
| 6 · Dos caminos a la misma ficha, buscador, nunca salir del sitio | `#productos`: buscador + fabricante + solución; los logotipos filtran; la ficha se abre en un panel lateral |
| 7 · Ficha con niveles comercial / técnico / complementario | FortiGate completa con el texto del documento |
| 8 · Diagnóstico: qué incluye y qué no | bloque morado |
| 9 · Formulario con los campos pedidos, anti-spam, confirmación | `#contacto` |

Se agregó una sección `#productos` que no está en el esquema de Inicio: el menú «Productos» necesita llevar a algo real y el Paso 6 pide el buscador.

## Pendiente (no oculto)

- **Esta es solo la página de Inicio.** Las páginas por solución, por servicio y por producto (Pasos 5–8) no existen aún; los enlaces del menú llevan a secciones de esta misma página.
- **Formulario sin servidor:** al enviar se abre el correo del visitante con la solicitud lista para `administracion@defynia.com`. Falta conectarlo a un servicio de formularios con anti-spam real (hoy solo hay un campo trampa).
- **Sesión 5:** teléfonos de Zapopan y CDMX, número de emergencias, WhatsApp, Facebook e Instagram. Se llenan en `data-phone` / `data-href` de `index.html`; mientras estén vacíos, los botones no se muestran.
- **Aviso de privacidad:** sin texto ni enlace todavía (sesión 5).
- **Logotipos y fotografías oficiales** de los fabricantes (los consigue Raúl): hoy los fabricantes van como texto y el banner usa un diagrama en vez de foto.
- **Descripciones cortas de productos** (todos menos FortiGate) redactadas por el equipo web: las validan los ingenieros en la sesión 3. Respaldo no tiene productos hasta confirmar fabricante.
- **Servicios administrados:** qué incluye Advance y qué incluye + (sesión 4).
- Probado en Chrome de escritorio y en un iframe de 390 px; falta Safari, Firefox y celulares reales.
