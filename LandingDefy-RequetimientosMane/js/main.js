// DEFYNIA · página de Inicio: selector de necesidades, buscador de productos, ficha en el sitio y formulario.
import { SOLUTIONS, PRODUCTS, SERVICES } from './data.js';
import { filterProducts } from './search.js';

const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const esc = (s) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const solName = (id) => SOLUTIONS.find((s) => s.id === id).name;
const root = document.documentElement;

// ── menú móvil ──
const toggle = $('.nav__toggle');
toggle.addEventListener('click', () => {
  const open = toggle.getAttribute('aria-expanded') !== 'true';
  toggle.setAttribute('aria-expanded', open);
  root.classList.toggle('menu-open', open);
});
$$('#menu a').forEach((a) => a.addEventListener('click', () => { toggle.setAttribute('aria-expanded', 'false'); root.classList.remove('menu-open'); }));

// ── animación del mapa del banner: pausa manual y movimiento reducido ──
const mapSvg = $('.hero__map svg');
const pauseBtn = $('[data-motion-toggle]');
const setPaused = (p) => { p ? mapSvg.pauseAnimations() : mapSvg.unpauseAnimations(); pauseBtn.setAttribute('aria-pressed', p); pauseBtn.textContent = p ? 'Reanudar animación' : 'Pausar animación'; };
pauseBtn.addEventListener('click', () => setPaused(pauseBtn.getAttribute('aria-pressed') !== 'true'));
if (root.classList.contains('reduce')) setPaused(true);

// ── tarjeta de producto (lista y relacionados) ──
const card = (p) => `<li><button class="pcard" type="button" data-open="${p.id}">
  <span class="pcard__brand">${esc(p.brand)}</span><span class="pcard__name">${esc(p.name)}</span>
  <span class="pcard__what">${esc(p.what)}</span><span class="pcard__sol">${esc(solName(p.sol))} · ${esc(p.sub)}</span></button></li>`;

// ── 3 · ¿Qué necesita resolver? ──
const needPanel = $('[data-need-panel]');
function showNeed(i) {
  const s = SOLUTIONS[i];
  const prods = PRODUCTS.filter((p) => p.sol === s.id);
  $$('[data-need]').forEach((b) => b.setAttribute('aria-pressed', b.dataset.need == i));
  needPanel.innerHTML = `
    <p class="needs__sol">${esc(s.name)}</p>
    <p class="needs__problem">${esc(s.problem)}</p>
    <ul class="needs__subs">${s.subs.map((x) => `<li>${esc(x)}</li>`).join('')}</ul>
    ${prods.length ? `<h3 class="needs__h">Productos que implementamos</h3><ul class="needs__prods">${prods.map((p) => `<li><button type="button" data-open="${p.id}">${esc(p.name)} <span>${esc(p.brand)}</span></button></li>`).join('')}</ul>` : ''}
    <a class="btn btn--primary" href="#contacto" data-interest="${esc(s.name)}">Solicitar asesoría sobre ${esc(s.name.toLowerCase())}</a>`;
}
$$('[data-need]').forEach((b) => b.addEventListener('click', () => showNeed(+b.dataset.need)));
showNeed(0);

// ── Productos: buscador, fabricante y solución ──
const state = { q: '', brand: '', sol: '' };
const grid = $('[data-products]');
const count = $('[data-count]');
const brandSel = $('[data-brand-filter]');
const solBox = $('[data-sol-filter]');
[...new Set(PRODUCTS.map((p) => p.brand))].forEach((b) => brandSel.add(new Option(b, b)));
solBox.innerHTML = [['', 'Todas las soluciones'], ...SOLUTIONS.filter((s) => PRODUCTS.some((p) => p.sol === s.id)).map((s) => [s.id, s.name])]
  .map(([id, n]) => `<button type="button" class="chip" data-sol="${id}" aria-pressed="${id === ''}">${esc(n)}</button>`).join('');

function render() {
  const list = filterProducts(PRODUCTS, state);
  grid.innerHTML = list.map(card).join('');
  count.textContent = list.length ? `${list.length} ${list.length === 1 ? 'producto' : 'productos'}` : 'Ningún producto coincide. Pruebe con otra palabra o escríbanos y le orientamos.';
}
$('[data-search]').addEventListener('input', (e) => { state.q = e.target.value; render(); });
brandSel.addEventListener('change', () => { state.brand = brandSel.value; render(); });
solBox.addEventListener('click', (e) => {
  const b = e.target.closest('[data-sol]'); if (!b) return;
  state.sol = b.dataset.sol;
  $$('[data-sol]', solBox).forEach((x) => x.setAttribute('aria-pressed', x === b));
  render();
});
render();

// logotipos de fabricantes: filtran el directorio, sin salir del sitio
$$('[data-brand]').forEach((b) => b.addEventListener('click', () => {
  state.brand = brandSel.value = b.dataset.brand;
  render();
  $('#productos').scrollIntoView({ behavior: root.classList.contains('reduce') ? 'auto' : 'smooth' });
}));

// ── Ficha de producto en diálogo ──
const sheet = $('.sheet');
const sheetBody = $('[data-sheet]');
function openSheet(id) {
  const p = PRODUCTS.find((x) => x.id === id);
  const f = p.full;
  const row = (t, v) => (v ? `<div class="kv"><dt>${t}</dt><dd>${v}</dd></div>` : '');
  sheetBody.innerHTML = `
    <button class="sheet__close" type="button" aria-label="Cerrar ficha">✕</button>
    <p class="sheet__crumb">${esc(p.brand)} · ${esc(solName(p.sol))} · ${esc(p.sub)}</p>
    <h2 id="sheet-t" class="sheet__title">${esc(p.name)}</h2>
    <p class="sheet__what">${esc(p.what)}</p>
    <div class="sheet__actions">
      <a class="btn btn--primary" href="#contacto" data-interest="${esc(p.name)}">Solicitar asesoría</a>
      ${f ? '<a class="btn btn--ghost" href="#ficha-tecnica">Ver detalle técnico</a>' : ''}
    </div>
    ${f ? `
      <section class="sheet__level"><h3>Información comercial</h3><dl>
        ${row('¿Por qué es importante?', esc(f.why))}${row('¿Para qué sirve?', esc(f.use))}
        ${row('Necesidades que resuelve', f.needs.map(esc).join('<br>'))}${row('Ideal para', esc(f.ideal))}${row('Beneficios', esc(f.benefits))}
      </dl></section>
      <section class="sheet__level" id="ficha-tecnica"><h3>Información técnica</h3><dl>
        ${row('Capacidades', esc(f.caps))}${row('Implementación', esc(f.deploy))}
      </dl></section>
      <section class="sheet__level"><h3>Preguntas frecuentes</h3>
        ${f.faq.map(([q, a]) => `<details><summary>${esc(q)}</summary><p>${esc(a)}</p></details>`).join('')}
      </section>
      <section class="sheet__level"><h3>Productos relacionados</h3><ul class="sheet__rel">${f.related.map((r) => PRODUCTS.find((x) => x.id === r)).map((r) => `<li><button type="button" data-open="${r.id}">${esc(r.name)}</button></li>`).join('')}</ul></section>
    ` : ''}
    <p class="sheet__services">Servicios de DEFYNIA para este producto: diagnóstico, implementación, administración y soporte.</p>`;
  if (!sheet.open) sheet.showModal();
  sheetBody.scrollTop = 0;
}
document.addEventListener('click', (e) => {
  const o = e.target.closest('[data-open]');
  if (o) { openSheet(o.dataset.open); return; }
  if (e.target.closest('.sheet__close') || e.target === sheet) sheet.close();
  if (e.target.closest('.sheet a[href="#ficha-tecnica"]')) { e.preventDefault(); $('#ficha-tecnica').scrollIntoView({ behavior: 'smooth' }); }
});

// ── enlaces que llevan al formulario con el interés ya elegido ──
const interestSel = $('[data-interest-select]');
const grp = (label, items) => { const g = document.createElement('optgroup'); g.label = label; items.forEach((i) => g.append(new Option(i, i))); interestSel.append(g); };
grp('Soluciones', SOLUTIONS.map((s) => s.name));
grp('Servicios', SERVICES);
grp('Productos', PRODUCTS.map((p) => p.name));
document.addEventListener('click', (e) => {
  const a = e.target.closest('a[href="#contacto"]'); if (!a) return;
  if (a.dataset.interest) interestSel.value = a.dataset.interest;
  const t = a.dataset.type && $(`[data-type-value="${a.dataset.type}"]`); if (t) t.checked = true;
  if (sheet.open) sheet.close();
});
$$('a[href="#diagnostico"]').forEach((a) => a.addEventListener('click', () => { interestSel.value = 'Diagnóstico tecnológico gratuito'; }));

// ── teléfonos y redes: solo se muestran cuando tienen dato (nunca botones sin función) ──
$$('[data-phone]').forEach((a) => { const n = a.dataset.phone.trim(); if (n) { a.href = `tel:${n.replace(/[^\d+]/g, '')}`; if (!a.textContent) a.textContent = n; a.hidden = false; } });
$$('[data-href]').forEach((a) => { const u = a.dataset.href.trim(); if (u) { a.href = u; a.rel = 'noopener'; a.target = '_blank'; a.hidden = false; } });

// ── formulario ──
// shortcut: sin servidor, el envío abre el correo del visitante con la solicitud lista para administracion@defynia.com; al publicar, conectar a un servicio de formularios con anti-spam (reCAPTCHA o Turnstile).
const form = $('[data-form]');
const ok = $('.form__ok');
const msg = { valueMissing: 'Este campo es obligatorio.', typeMismatch: 'Escriba un correo válido, por ejemplo nombre@empresa.com.' };
form.addEventListener('submit', (e) => {
  e.preventDefault();
  ok.hidden = true;
  if (form.sitio.value) return; // trampa anti-spam llena: bot
  let first = null;
  $$('input, select, textarea', form).forEach((el) => {
    const err = el.closest('label')?.querySelector('.err');
    if (!err) return;
    const bad = !el.checkValidity();
    err.textContent = bad ? (el.type === 'checkbox' ? 'Debe aceptar el aviso de privacidad.' : msg[Object.keys(msg).find((k) => el.validity[k])] || 'Revise este campo.') : '';
    el.setAttribute('aria-invalid', bad);
    if (bad && !first) first = el;
  });
  if (first) { first.focus(); return; }
  const d = new FormData(form);
  const body = ['tipo', 'nombre', 'empresa', 'correo', 'telefono', 'interes', 'mensaje'].map((k) => `${k[0].toUpperCase() + k.slice(1)}: ${d.get(k) || '-'}`).join('\n');
  location.href = `mailto:administracion@defynia.com?subject=${encodeURIComponent(`${d.get('tipo')} · ${d.get('empresa')}`)}&body=${encodeURIComponent(body)}`;
  ok.textContent = 'Abrimos su programa de correo con la solicitud lista. Envíela y le responderemos en horario de oficina.';
  ok.hidden = false;
});
