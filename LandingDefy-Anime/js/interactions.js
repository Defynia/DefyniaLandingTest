// Interacciones sin animación de scroll: tema, menú en celular y enlaces de contacto.

/**
 * Interruptor de tema. Por defecto manda el sistema (prefers-color-scheme); al usarlo, la elección se guarda
 * en localStorage y el <head> la aplica antes de pintar. Mientras no haya elección, sigue los cambios del sistema.
 */
export function themeSwitch() {
  const btn = document.querySelector('.theme-switch');
  const root = document.documentElement;
  const mq = matchMedia('(prefers-color-scheme: dark)');
  const effective = () => root.dataset.theme || (mq.matches ? 'dark' : 'light');
  const paint = () => btn.setAttribute('aria-checked', String(effective() === 'dark'));
  btn.addEventListener('click', () => {
    const next = effective() === 'dark' ? 'light' : 'dark';
    root.dataset.theme = next;
    try { localStorage.setItem('defy-theme', next); } catch { /* modo privado: solo dura esta visita */ }
    paint();
  });
  mq.addEventListener('change', paint);
  paint();
}

/** Menú en celular: abre y cierra la lista de secciones; se cierra al elegir una o con Escape. */
export function navMenu() {
  const nav = document.getElementById('nav');
  const btn = nav.querySelector('.nav__toggle');
  const set = (open) => {
    nav.classList.toggle('is-open', open);
    btn.setAttribute('aria-expanded', String(open));
    btn.setAttribute('aria-label', open ? 'Cerrar menú' : 'Abrir menú');
  };
  btn.addEventListener('click', () => set(!nav.classList.contains('is-open')));
  nav.querySelectorAll('.nav__links a').forEach((a) => a.addEventListener('click', () => set(false)));
  addEventListener('keydown', (e) => { if (e.key === 'Escape' && nav.classList.contains('is-open')) { set(false); btn.focus(); } });
}

/**
 * Convierte los datos de <section id="contacto" data-email="…" data-phone="…"> en enlaces reales:
 * botón de correo (mailto:), botón de WhatsApp (wa.me) y los datos visibles (mailto:/tel:).
 * Sin datos, los botones siguen ocultos y los textos de ejemplo se quedan.
 */
export function contactLinks() {
  const sec = document.getElementById('contacto');
  const email = sec.dataset.email.trim();
  const phone = sec.dataset.phone.trim();
  if (email) {
    show(sec, 'email', `mailto:${email}?subject=${encodeURIComponent('Solicitud de diagnóstico de seguridad')}`);
    setChannel(sec, 'email', email, `mailto:${email}`);
  }
  if (phone) {
    const digits = phone.replace(/\D/g, '');
    show(sec, 'whatsapp', `https://wa.me/${digits}`);
    setChannel(sec, 'phone', phone, `tel:+${digits}`);
  }
}

function show(sec, key, href) {
  const a = sec.querySelector(`[data-cta="${key}"]`);
  a.href = href;
  a.hidden = false;
}

function setChannel(sec, key, text, href) {
  const dd = sec.querySelector(`[data-channel="${key}"]`);
  const a = document.createElement('a');
  a.href = href;
  a.textContent = text; // textContent: el dato nunca se interpreta como HTML
  dd.replaceChildren(a);
}
