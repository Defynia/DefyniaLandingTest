// DEFYNIA · interacciones (sin dependencias, salvo el globo en Three.js)
const root = document.documentElement;
const reduce = root.classList.contains('reduce');

// ── videos de fondo: solo se descargan y reproducen en pantalla y sin pausa global ──
const vids = [...document.querySelectorAll('video[data-autoplay]')];
const vidIO = new IntersectionObserver((entries) => {
  for (const e of entries) {
    const v = e.target;
    v.dataset.inView = e.isIntersecting ? '1' : '';
    if (e.isIntersecting && !reduce && !root.classList.contains('paused')) { v.preload = 'auto'; v.play().catch(() => {}); } else v.pause();
  }
}, { rootMargin: '200px' });
vids.forEach((v) => vidIO.observe(v));

// ── botón de pausa: detiene globo, videos y bucles CSS ──
const toggle = document.querySelector('[data-motion-toggle]');
toggle.addEventListener('click', () => {
  const paused = root.classList.toggle('paused');
  toggle.setAttribute('aria-pressed', paused);
  toggle.textContent = paused ? 'Reanudar animación' : 'Pausar animación';
  vids.forEach((v) => (paused || !v.dataset.inView ? v.pause() : v.play().catch(() => {})));
});

// ── relato fijado: progreso 0–1 (--p) y estado según el scroll ──
const story = document.querySelector('[data-scrolly]');
function onScroll() {
  const r = story.getBoundingClientRect();
  const p = Math.min(1, Math.max(0, -r.top / Math.max(1, r.height - innerHeight)));
  story.style.setProperty('--p', p.toFixed(4));
  story.dataset.stage = Math.min(2, Math.floor(p * 3));
}
let ticking = false;
addEventListener('scroll', () => { if (!ticking) { ticking = true; requestAnimationFrame(() => { onScroll(); ticking = false; }); } }, { passive: true });
addEventListener('resize', onScroll);
onScroll();

// ── soluciones: el capítulo que cruza la línea activa su panel ──
const panels = document.querySelectorAll('[data-panel]');
const steps = document.querySelectorAll('[data-step]');
const stepIO = new IntersectionObserver((entries) => {
  for (const e of entries) {
    if (!e.isIntersecting) continue;
    const i = e.target.dataset.step;
    steps.forEach((s) => s.classList.toggle('is-active', s === e.target));
    panels.forEach((p) => p.classList.toggle('is-active', p.dataset.panel === i));
  }
}, { rootMargin: matchMedia('(max-width: 900px)').matches ? '-72% 0px -26% 0px' : '-45% 0px -45% 0px' }); // en móvil el escenario fijo tapa la mitad superior
steps.forEach((s) => stepIO.observe(s));

// ── presentación completa en diálogo (se descarga solo al abrirlo) ──
const dlg = document.querySelector('.player');
const film = dlg.querySelector('video');
document.querySelectorAll('[data-open-video]').forEach((b) => b.addEventListener('click', () => { dlg.showModal(); film.play().catch(() => {}); }));
dlg.querySelector('.player__close').addEventListener('click', () => dlg.close());
dlg.addEventListener('click', (e) => { if (e.target === dlg) dlg.close(); });
dlg.addEventListener('close', () => film.pause());

// ── globo del hero (si falla WebGL queda el fondo negro) ──
import('./globe.js').then((m) => m.mountGlobe(document.querySelector('.hero__globe'), { reduce, isPaused: () => root.classList.contains('paused') }))
  .catch((err) => console.warn('Globo 3D no disponible:', err));
