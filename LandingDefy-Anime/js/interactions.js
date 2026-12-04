// Interacciones sin animación de scroll: tema, menú en celular y enlaces de contacto.

import { animate, stagger } from 'animejs';

export function themeSwitch() {
  const btn = document.querySelector('.theme-switch');
  const seg = document.querySelectorAll('[data-theme-set]');
  const root = document.documentElement;
  const mq = matchMedia('(prefers-color-scheme: dark)');
  const effective = () => root.dataset.theme || (mq.matches ? 'dark' : 'light');
  const paint = () => {
    btn.setAttribute('aria-checked', String(effective() === 'dark'));
    const chosen = root.dataset.theme || 'system';
    seg.forEach((b) => b.setAttribute('aria-checked', String(b.dataset.themeSet === chosen)));
  };
  const set = (theme) => {
    if (theme === 'system') delete root.dataset.theme;
    else root.dataset.theme = theme;
    try { theme === 'system' ? localStorage.removeItem('defy-theme') : localStorage.setItem('defy-theme', theme); } catch {}
    paint();
    dispatchEvent(new Event('defy-theme'));
  };
  btn.addEventListener('click', () => set(effective() === 'dark' ? 'light' : 'dark'));
  seg.forEach((b) => b.addEventListener('click', () => set(b.dataset.themeSet)));
  mq.addEventListener('change', paint);
  paint();
}

export function navMenu() {
  const nav = document.getElementById('nav');
  const btn = nav.querySelector('.nav__toggle');
  const menu = nav.querySelector('.nav__menu');
  const items = () => menu.querySelectorAll('.nav__links li, .nav__extra > *');
  const outside = document.querySelectorAll('main, footer, .skip');
  const desktop = matchMedia('(min-width: 834px)');
  const reduced = () => document.documentElement.classList.contains('reduce-motion');
  let anim = [];

  const set = (open, { instant = false, focus = true } = {}) => {
    if (open === nav.classList.contains('is-open')) return;
    anim.forEach((a) => a.revert());
    anim = [];
    btn.setAttribute('aria-expanded', String(open));
    btn.setAttribute('aria-label', open ? 'Cerrar menú' : 'Abrir menú');
    document.documentElement.style.overflow = open ? 'hidden' : '';
    outside.forEach((el) => { el.inert = open; });
    if (open) {
      nav.classList.add('is-open');
      if (!instant) {
        anim = reduced()
          ? [animate(menu, { opacity: [0, 1], duration: 200, ease: 'linear' })]
          : [
              animate(menu, { clipPath: ['inset(0 0 100% 0)', 'inset(0 0 0% 0)'], duration: 380, ease: 'out(3)' }),
              animate(items(), { opacity: [0, 1], y: [-8, 0], duration: 360, delay: stagger(35, { start: 80 }), ease: 'out(3)' }),
            ];
      }
      if (focus) menu.querySelector('a').focus({ preventScroll: true });
      return;
    }
    const done = () => { nav.classList.remove('is-open'); anim.forEach((a) => a.revert()); anim = []; };
    if (instant) return done();
    anim = reduced()
      ? [animate(menu, { opacity: [1, 0], duration: 160, ease: 'linear', onComplete: done })]
      : [
          animate([...items()].reverse(), { opacity: [1, 0], y: [0, -6], duration: 160, delay: stagger(15), ease: 'in(2)' }),
          animate(menu, { clipPath: ['inset(0 0 0% 0)', 'inset(0 0 100% 0)'], duration: 240, delay: 40, ease: 'in(3)', onComplete: done }),
        ];
    if (focus) btn.focus();
  };

  btn.addEventListener('click', () => set(!nav.classList.contains('is-open')));
  menu.querySelectorAll('a[href^="#"]').forEach((a) => a.addEventListener('click', (e) => {
    if (!nav.classList.contains('is-open')) return;
    e.preventDefault();
    set(false, { instant: true, focus: false });
    const target = document.querySelector(a.getAttribute('href'));
    target.scrollIntoView({ behavior: reduced() ? 'auto' : 'smooth' });
    history.replaceState(null, '', a.getAttribute('href'));
  }));
  addEventListener('keydown', (e) => { if (e.key === 'Escape' && nav.classList.contains('is-open')) set(false); });
  desktop.addEventListener('change', (e) => { if (e.matches) set(false, { instant: true, focus: false }); });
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
  const city = sec.dataset.city.trim();
  if (email) {
    menuLink('email', `mailto:${email}`, email);
    show(sec, 'email', `mailto:${email}?subject=${encodeURIComponent('Solicitud de diagnóstico de seguridad')}`);
    setChannel(sec, 'email', email, `mailto:${email}`);
  }
  if (phone) {
    const digits = phone.replace(/\D/g, '');
    show(sec, 'whatsapp', `https://wa.me/${digits}`);
    menuLink('whatsapp', `https://wa.me/${digits}`);
    setChannel(sec, 'phone', phone, `tel:+${digits}`);
  }
  if (city) setChannel(sec, 'city', city);
  if (email || phone || city) sec.querySelector('.contact__aside').hidden = false;
}

function show(sec, key, href) {
  const a = sec.querySelector(`[data-cta="${key}"]`);
  a.href = href;
  a.hidden = false;
}

function setChannel(sec, key, text, href) {
  const dd = sec.querySelector(`[data-channel="${key}"]`);
  if (href) {
    const a = document.createElement('a');
    a.href = href;
    a.textContent = text; // textContent: el dato nunca se interpreta como HTML
    dd.replaceChildren(a);
  } else {
    dd.textContent = text;
  }
  dd.parentElement.hidden = false;
}

function menuLink(key, href, text) {
  const a = document.querySelector(`[data-menu-channel="${key}"]`);
  a.href = href;
  if (text) a.textContent = text;
  a.hidden = false;
}
