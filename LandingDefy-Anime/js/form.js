// Formulario de contacto: validación en línea (al salir de cada campo, no solo al enviar) y envío a contacto.php.
// Mientras el sitio no esté en el servidor, <form data-enabled="false"> valida pero no envía (ver PLAN.md).
// La validación real está en el servidor; esta solo ayuda a la persona a corregir antes de enviar.

import { createLayout } from 'animejs';

const MESSAGES = {
  valueMissing: 'Este dato es necesario.',
  typeMismatch: 'Escribe un correo válido, p. ej. nombre@empresa.com.',
  tooShort: 'Cuéntanos un poco más (mínimo 10 caracteres).',
  patternMismatch: 'Usa solo números, espacios, +, ( ) o guiones.',
  tooLong: 'El texto es demasiado largo.',
};

function fieldError(input) {
  const v = input.validity;
  const key = Object.keys(MESSAGES).find((k) => v[k]);
  return key ? MESSAGES[key] : '';
}

function showError(input, msg) {
  const label = input.closest('.field');
  let el = label.querySelector('.field__error');
  if (!msg) { label.removeAttribute('data-invalid'); input.removeAttribute('aria-invalid'); el?.remove(); return; }
  label.setAttribute('data-invalid', '');
  input.setAttribute('aria-invalid', 'true');
  if (!el) { el = document.createElement('span'); el.className = 'field__error'; label.append(el); }
  el.textContent = msg;
}

function loadTurnstile(form) {
  const key = form.dataset.turnstileSitekey;
  if (!key) return;
  const box = form.querySelector('[data-captcha]');
  box.innerHTML = `<div class="cf-turnstile" data-sitekey="${encodeURIComponent(key)}" data-theme="dark" data-language="es"></div>`;
  const s = document.createElement('script');
  s.src = 'https://challenges.cloudflare.com/turnstile/v0/api.js';
  s.async = true; s.defer = true;
  document.head.append(s);
}

export function contactForm() {
  const form = document.getElementById('form-contacto');
  if (!form) return;
  const status = form.querySelector('.form__status');
  const button = form.querySelector('button[type="submit"]');
  const inputs = [...form.querySelectorAll('.field input, .field select, .field textarea')];
  const layout = createLayout(form.querySelector('.form__foot'));
  const say = (text, kind = '') => {
    const write = () => { status.textContent = text; status.dataset.kind = kind; };
    if (document.documentElement.classList.contains('reduce-motion')) return write();
    layout.update(write, { duration: 450, ease: 'out(3)' });
  };

  if (form.dataset.enabled === 'true') loadTurnstile(form);

  // En línea: se valida al salir del campo; una vez marcado, se re-valida mientras escribe.
  for (const input of inputs) {
    input.addEventListener('blur', () => showError(input, fieldError(input)));
    input.addEventListener('input', () => { if (input.hasAttribute('aria-invalid')) showError(input, fieldError(input)); });
  }

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const bad = inputs.filter((i) => { const m = fieldError(i); showError(i, m); return m; });
    if (bad.length) { bad[0].focus(); say('Revisa los campos marcados.', 'error'); return; }
    if (form.dataset.enabled !== 'true') {
      say('El formulario se activará cuando el sitio esté publicado. Mientras tanto, escríbenos por correo o teléfono.', 'error');
      return;
    }
    button.disabled = true;
    say('Enviando…');
    try {
      const res = await fetch(form.action, { method: 'POST', body: new FormData(form), headers: { Accept: 'application/json' } });
      const data = await res.json().catch(() => ({}));
      if (res.ok) {
        form.reset();
        say('Gracias. Un especialista te contactará en menos de un día hábil.', 'ok');
      } else {
        say(data.error || 'No pudimos enviar tu solicitud. Intenta de nuevo en unos minutos.', 'error');
      }
    } catch {
      say('Sin conexión con el servidor. Intenta de nuevo en unos minutos.', 'error');
    } finally {
      button.disabled = false;
      window.turnstile?.reset();
    }
  });
}
