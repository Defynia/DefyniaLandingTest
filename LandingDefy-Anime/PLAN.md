# Plan — LandingDefy-Anime

Web B2B de defynia:
- **Diseño, texto y claridad:** de página de producto de Apple. Fondos blanco y `#f5f5f7` (claro) o negro y `#161617` (oscuro), títulos cortos, sin cejas ni texto de relleno. Sigue la skill `apple-design` (`.agents/skills/apple-design`).
- **Animación y 3D:** al estilo de animejs.com. El logo se arma y se desarma, y cada producto tiene su propio recorrido de cámara ligado al scroll.

## Decisiones tomadas

| Tema | Decisión |
|---|---|
| Base | Copia de `LandingDefy/` (el original no se toca) |
| Logo | `Defynia black@4x.png` → trazado a `assets/logo-shield.svg` (4 piezas, 98 % de coincidencia) → extruido en Three.js |
| Modelos de producto | No hay modelos de marca utilizables (ver paso 2) → se modelan en **Blender 5.3** por script a partir de fotos y datasheets |
| Animación | Productos: secuencias de 200 cuadros renderizadas en Cycles (estilo comercial de Apple), en AVIF con respaldo WebP, que avanzan con el scroll. Three.js solo para el escudo del inicio. Anime.js para textos y transiciones |
| Diseño | Tipografía de Apple: SF Pro del sistema en dispositivos Apple; en Windows y Android, **Inter** (SF Pro no se puede alojar en un sitio web por su licencia). Outfit solo en el wordmark. Valores de Apple: cuerpo 17 px/-0.022em, títulos 600, tarjetas con radio de 28 px, menú delgado y translúcido, enlaces «Cotizar ›». Sin cejas, sin marquesina, sin cuadrículas ni brillos de fondo |
| Tema | Por defecto el del sistema; un **interruptor** en el menú lo cambia y la elección se guarda en `localStorage`. También se respetan `prefers-reduced-motion`, `prefers-reduced-transparency` y `prefers-contrast` |
| Sectores | Gobierno · Finanzas · Industria/Retail |
| Hosting | Hostinger (PHP), con el build de Vite (`dist/`). GitHub Pages sirve el código fuente solo para revisión. El formulario queda hecho pero **sin activar** hasta subirlo al servidor |

## Estructura de la página

1. **Inicio** (`ShieldHero.js` + `animations.js › hero`, con las ventanas compartidas en `HERO`):
   - **Logo → defynia:** el escudo se arma al entrar y «defynia» sube letra por letra.
   - **Qué hacemos:** «Diseñamos, instalamos y operamos la tecnología de tu empresa.», con las piezas abiertas alrededor.
   - **Sectores:** Gobierno, Finanzas e Industria y retail; cada uno ilumina su pieza del escudo.
   - **Productos:** el escudo se rearma y aparece «Con lo mejor de cada marca», con Fortinet, Aruba, Nutanix y Veeam como enlaces.
2. **Menú:** Qué hacemos · Sectores · Soluciones · Servicios · Contacto, más el interruptor de tema. En celular, botón de menú.
3. **Productos** (`js/products.js` + `js/sequence.js`, escenas en `tools/blender/*_anim.py`). A la izquierda el nombre, la frase y «Cotizar ›». A la derecha el producto, y abajo un texto que cambia en sincronía con la cámara:
   - **FortiGate:** el equipo → la cara de puertos → se va la cubierta y la cámara baja al **NP7** → NP7 + CP9 con las cifras *según Fortinet* → se rearma.
   - **HPE Aruba:**
     - Aparecen el AP y el switch.
     - La cámara va al AP y lo abre; el switch se desvanece.
     - Gira: el AP se va, entra el switch y se abre.
     - Los dos se unen con el enlace verificado (Zero Trust) y queda la vista amplia (AIOps).
   - **Nutanix:** la cubierta se va al inicio → discos al frente → los 4 nodos salen por atrás → red → se rearma.
   - **Veeam** (diagrama SVG, sin render): servidores genéricos de producción → repositorio → sitio alterno.
     - **Respaldo y réplica:** paquetes de datos viajan entre ellos.
     - **Inmutable:** un candado baja sobre el repositorio.
     - **Recuperación:** los datos regresan a producción con el sello de restauración probada.
4. **Y cada equipo, protegido:** tarjetas de SentinelOne y Vulnerabilidades.
5. **Nos encargamos de todo** (5 servicios + diagnóstico) · **Así trabajamos** (4 pasos) · **Todo en un solo lugar**.
6. **Hablemos:** formulario (ver abajo).
7. **Pie:** aviso de marcas registradas y enlace al aviso de privacidad.

## Formulario de contacto (pendiente de integrar en Hostinger)

El código está terminado y probado (`contacto.php` + `js/form.js`). En el sitio publicado se activa con los pasos de abajo.

- **Orden de defensa:**
  1. Solo se acepta POST.
  2. Límites: global de **5 intentos cada 5 minutos**, sin importar la IP, contra ataques distribuidos desde muchos países; y **5 intentos por IP cada 24 h**. **No se bloquea ningún país.**
  3. Captcha Cloudflare Turnstile.
  4. Campo trampa (honeypot).
  5. Validación y filtrado.
  6. Envío del correo.
- **Fail-closed:** si falta el correo destino o la clave del captcha, el formulario no abre (503). Nunca queda abierto sin protección.
- **Los intentos inválidos también cuentan** para los límites.
- **Filtrado:**
  - Lista blanca de sectores.
  - Formato de correo y teléfono.
  - Largo máximo por campo.
  - Se quita el HTML y los caracteres de control.
  - Se rechazan patrones de inyección SQL y de scripts (`UNION SELECT`, `' OR '1'='1`, `DROP TABLE`, `SLEEP(`, `<script`…), revisados sobre el texto original.
  - Se bloquea la inyección de cabeceras de correo.
- **SQL:** solo consultas preparadas (PDO/SQLite) y la IP se guarda como hash con sal, no en claro.
- **Respuestas:** `200` enviado · `400` datos inválidos · `403` captcha · `405` método · `429` límite (con `Retry-After`) · `503` sin configurar.
- **Pendiente por confirmar:** la ventana de 24 h del límite por IP.

### Pasos al subir a Hostinger
1. Crear un sitio en Cloudflare Turnstile (gratis) y obtener el *site key* y el *secret key*.
2. En `contacto.php` › `CONFIG`, o mejor en un `contacto.local.php` que no se sube al repositorio:
   - `contact_to`: el correo de ventas (hoy vacío).
   - `mail_from`: un correo del dominio, p. ej. `no-reply@dominio`.
   - `turnstile_secret`: el *secret key*.
3. En `index.html`, en `<form id="form-contacto">`, poner `data-turnstile-sitekey="…"` y `data-enabled="true"`.
4. `data_dir` apunta a `../contacto-data`, fuera de `public_html`. Verificar que se pueda escribir. Si se deja dentro del sitio, el script crea un `.htaccess` que lo bloquea.
5. Si el sitio va detrás del proxy de Cloudflare, cambiar `ip_header` a `HTTP_CF_CONNECTING_IP`. Si no, dejar `REMOTE_ADDR`, porque cualquier otro encabezado se puede falsificar.
6. Probar en el servidor:
   - un envío normal;
   - el 6.º envío desde la misma IP (debe dar 429);
   - el 6.º envío global en 5 minutos (debe dar 429).
7. Llenar `data-email` y `data-phone` en `<section id="contacto">` para mostrar los datos y botones de contacto.

## Orden de trabajo

1. [x] Trazar el logo a SVG y hacer el inicio con el escudo 3D que se arma y desarma, más los sectores.
2. [x] Buscar modelos existentes. **Resultado: no hay modelos de marca utilizables.**
   - FortiGate y Nutanix: no hay modelos descargables.
   - HPE Aruba: sus "modelos 3D" son una app de visualización de 2016, sin archivos.
   - Sketchfab, CGTrader y TurboSquid: solo switches y racks genéricos de paga.
   - Decisión: todo se modela en Blender.
3. [x] Modelar en Blender (`tools/blender/<producto>_hd.py`) y animar la cámara por script (`<producto>_anim.py`), con el estudio compartido de `studio.py` y `anim.py`. Se renderizan 4 variantes por producto (escritorio/celular × claro/oscuro); el procedimiento está en el README.
4. [x] Capítulos de Fortinet, Aruba, Nutanix y Veeam con los textos comerciales de cada marca y nota de fuente en las cifras.
5. [x] Tarjetas de SentinelOne y Vulnerabilidades; menú en celular; tema claro/oscuro automático; rediseño tipográfico.
6. [x] Formulario + `contacto.php` (sin activar), con pruebas.
7. [x] Revisión en el navegador: escritorio, celular, tema oscuro y movimiento reducido.

8. [x] Antes de publicar: aviso de privacidad, build para Hostinger (`npm run build` con `SITE_URL`), SEO de producción (sin `noindex`, `canonical`, `og:image`, `robots.txt`, `sitemap.xml`) y `.htaccess`.

### Pendientes / ideas
- **Datos de defynia** (el build los lista al terminar):
  - Correo y teléfono de ventas (`data-email`, `data-phone`, `data-city` en `#contacto`).
  - Razón social, domicilio fiscal, proveedor de hospedaje y correo de privacidad en `aviso-de-privacidad.html`.
  - Confirmar el Security Compute Rating 9×/7×/4× de FortiGate y el modelo de Nutanix.
  - Revisar los textos de sectores y servicios.
- **Formulario:** captcha y límite por IP se activan en el servidor (pasos de arriba).
- **Rendimiento:** el respaldo WebP pesa 25–38 MB por variante clara; el entorno del escudo (PMREM) tarda ~1 s en celulares lentos.

## Pruebas

```bash
# desde la raíz del repo
python -m http.server 8765                                      # sitio
node LandingDefy-Anime/tests/smoke.mjs <carpeta-capturas>       # navegador (Playwright headless): 40 pruebas
node LandingDefy-Anime/tests/contacto.test.mjs                  # contacto.php con php -S: 19 pruebas
```

- **`smoke.mjs`:** revisa escritorio (1440×900), celular (390×844), tema oscuro y movimiento reducido.
  - **Inicio:** solo el escudo y «defynia» al entrar (sin cejas ni marquesina); luego qué hacemos; cada sector solo en su tramo; se rearma con las marcas; el scroll hacia atrás da el mismo estado.
  - **Navegación:** los enlaces del menú y el botón de menú en celular.
  - **Productos:** FortiGate, Aruba y Nutanix dibujan su secuencia, y en Aruba los textos siguen a la cámara: AP → switch → Zero Trust → AIOps.
  - **Formulario:** validación en línea, y no envía mientras está desactivado.
  - **Tema:** el oscuro del sistema da buen contraste, y el interruptor cambia a claro y lo recuerda al recargar.
  - **General:** sin scroll horizontal y sin errores de consola ni recursos rotos.
- **`contacto.test.mjs`:** cubre método, envío válido, honeypot, correo inválido, sector fuera de la lista, 5 patrones de inyección, un texto normal que no debe dar falso positivo, inyección de cabeceras, límite por IP, límite global desde 5 países, que los intentos inválidos cuenten, captcha, configuración faltante y que la IP no se guarde en claro.
