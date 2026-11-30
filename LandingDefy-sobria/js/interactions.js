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
