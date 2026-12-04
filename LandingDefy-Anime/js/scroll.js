// Progreso de scroll normalizado 0–1 por sección.
// Anime.js sigue siendo el motor de las animaciones (timelines, stagger, eases); este módulo solo
// decide en qué tiempo debe estar cada una. Motivo: en Anime.js 4.5, onScroll({ sync }) no
// registraba algunos saltos de scroll (anclas, Inicio/Fin, arrastrar la barra) y dejaba timelines
// congelados. Aquí el progreso es una función pura de la posición: exacto y reversible.
//
// Umbrales con la misma sintaxis que onScroll: "<contenedor> <objetivo>", p. ej. 'top top',
// 'bottom bottom', 'bottom top', '50% top'. El evento ocurre cuando el punto <objetivo> de la sección
// coincide con el punto <contenedor> del viewport.

const items = new Set();
let raf = 0;

const frac = (v) => (v === 'top' ? 0 : v === 'bottom' ? 1 : v === 'center' ? 0.5 : parseFloat(v) / 100);
const parse = (t) => { const [c, e = 'top'] = t.split(' '); return [frac(c), frac(e)]; };

function measure() {
  raf = 0;
  const vh = innerHeight;
  const updates = [];
  // 1) leer todo el layout…
  for (const it of items) {
    const r = it.el.getBoundingClientRect();
    if (it.p >= 0 && (r.bottom < -vh || r.top > 2 * vh)) continue;
    // Distancia de scroll que falta para cada evento (> 0 → todavía no ocurre).
    const a = r.top + it.enter[1] * r.height - it.enter[0] * vh;
    const b = r.top + it.leave[1] * r.height - it.leave[0] * vh;
    const span = b - a;
    const p = span <= 0 ? (a <= 0 ? 1 : 0) : Math.min(1, Math.max(0, -a / span));
    if (p !== it.p) { it.p = p; updates.push(it); }
  }
  // 2) …y después escribir (evita forzar layouts intermedios)
  for (const it of updates) it.onUpdate(it.p);
}
const request = () => { if (!raf) raf = requestAnimationFrame(measure); };
addEventListener('scroll', request, { passive: true });
addEventListener('resize', request);
document.fonts?.ready.then(request);
addEventListener('load', request);

/** Llama a onUpdate(p) cada vez que cambia el progreso de la sección. Devuelve la función de limpieza. */
export function track(target, { enter = 'bottom top', leave = 'top bottom', onUpdate }) {
  const el = typeof target === 'string' ? document.querySelector(target) : target;
  const it = { el, enter: parse(enter), leave: parse(leave), onUpdate, p: -1 };
  items.add(it);
  request();
  return () => items.delete(it);
}

/** Liga una animación o timeline de Anime.js (creado con autoplay:false) al progreso de una sección. */
export function scrub(anim, target, params) {
  // Se evita el 100 % exacto: un timeline "completado" de Anime.js 4.5 no restaura al buscar hacia atrás.
  return track(target, { ...params, onUpdate: (p) => anim.seek(Math.min(p, 0.9999) * anim.duration) });
}
