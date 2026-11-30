// Microinteracciones y cableado de contacto. Devuelven su función de limpieza.
import { createAnimatable } from 'animejs';

/** Botones magnéticos: siguen ligeramente al puntero (solo con mouse y sin movimiento reducido). */
export function magnets() {
  const offs = [];
  document.querySelectorAll('[data-magnet]').forEach((el) => {
    const a = createAnimatable(el, { x: 500, y: 500, ease: 'out(3)' });
    const move = (e) => {
      const r = el.getBoundingClientRect();
      a.x((e.clientX - r.left - r.width / 2) * 0.25);
      a.y((e.clientY - r.top - r.height / 2) * 0.35);
    };
    const leave = () => { a.x(0); a.y(0); };
    el.addEventListener('pointermove', move);
    el.addEventListener('pointerleave', leave);
    offs.push(() => { el.removeEventListener('pointermove', move); el.removeEventListener('pointerleave', leave); });
  });
  return () => offs.forEach((off) => off());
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
