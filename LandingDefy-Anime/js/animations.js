// Animaciones de la página. Cada función crea las de UNA sección y se ejecuta dentro del createScope de main.js,
// que las revierte al cambiar de breakpoint o de preferencia de movimiento.
import { animate, createDrawable, createTimeline, onScroll, stagger, splitText, utils } from 'animejs';
import { scrub, track } from './scroll.js';
import { HERO } from './three/ShieldHero.js';
import sceneDefs from './scenes/index.js';

const $ = (sel, root = document) => root.querySelector(sel);
const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];

// Animaciones ligadas al scroll: autoplay:false y ./scroll.js fija su tiempo según el progreso 0–1 (exacto y reversible).
const links = [];
const linked = (anim, target, params) => { links.push(scrub(anim, target, params)); return anim; };
export const unlinkScroll = () => { while (links.length) links.pop()(); };

/**
 * INICIO — escudo → «defynia» → qué hacemos → sectores → productos.
 * El escudo (three/ShieldHero.js) sigue las mismas ventanas (HERO), así texto y 3D nunca se desfasan.
 */
export function hero(splits) {
  const split = splitText('.hero__word', { chars: { wrap: 'clip', class: 'char' } });
  splits.push(split);
  const { brand, what, sectors, products } = HERO;
  const k = (p) => p * 1000; // el timeline dura 1000 unidades = progreso 0–1

  utils.set('.sector, .hero__what, .hero__products', { opacity: 0 });
  const tl = createTimeline({ defaults: { ease: 'linear', composition: 'none' }, autoplay: false })
    .add('.scroll-cue', { opacity: [1, 0], y: [0, 16], duration: k(0.04), ease: 'inOut(3)' }, 0)
    .add('.hero__tagline', { opacity: [1, 0], y: [0, -30], duration: k(0.06), ease: 'inOut(3)' }, 0)
    .add('.hero__brand', { opacity: [1, 0], y: [0, -60], duration: k(brand[1] - brand[0]), ease: 'inOut(3)' }, k(brand[0]))
    .add('.hero__what', { opacity: [0, 1], y: [40, 0], duration: 35, ease: 'out(3)' }, k(what[0]) + 5)
    .add('.hero__what', { opacity: [1, 0], y: [0, -40], duration: 25, ease: 'in(2)' }, k(what[1]) - 25);
  $$('.sector').forEach((el, i) => {
    const [a, b] = sectors[i];
    tl.add(el, { opacity: [0, 1], y: [50, 0], duration: 30, ease: 'out(3)' }, k(a))
      .add(el, { opacity: [1, 0], y: [0, -50], duration: 25, ease: 'in(2)' }, k(b) - 25);
  });
  tl.add('.hero__products', { opacity: [0, 1], y: [50, 0], duration: 60, ease: 'out(3)' }, k(products))
    .add('.hero__brands li', { opacity: [0, 1], y: [30, 0], duration: 40, delay: stagger(10), ease: 'out(3)' }, k(products) + 15)
    .add({ duration: 1 }, 999); // fija la duración en 1000

  let linkedOnce = false;
  const link = () => { if (!linkedOnce) { linkedOnce = true; linked(tl, '.hero', { enter: 'top top', leave: 'bottom bottom' }); } };

  // Entrada (por tiempo): las letras de «defynia» suben mientras el escudo se arma.
  const intro = createTimeline({ defaults: { ease: 'outExpo' }, onComplete: link })
    .add('.hero__word', { opacity: [0, 1], duration: 10 }, 0)
    .add(split.chars, { y: ['110%', '0%'], duration: 1400, delay: stagger(60) }, 1100)
    .add('.hero__tagline', { opacity: [0, 1], y: [12, 0], duration: 900, ease: 'out(3)' }, 1900)
    .add('.scroll-cue__text, .scroll-cue__line', { opacity: [0, 1], duration: 700, ease: 'out(2)' }, 2300);
  const skip = () => intro.complete();
  addEventListener('scroll', skip, { once: true, passive: true });
  if (scrollY > 40) intro.complete();
  const nudge = setTimeout(() => {
    if (scrollY < 4) animate('.scroll-cue__text', { y: [0, -6, 0], opacity: [1, 0.55, 1], duration: 1100, ease: 'inOut(3)' });
  }, 4000 + 2300);
  return () => { removeEventListener('scroll', skip); clearTimeout(nudge); };
}

export function pinProgress() {
  const bar = $('.nav__progress');
  const parts = [$('.hero'), $('.products')];
  const ps = [0, 0];
  const paint = () => {
    const spans = parts.map((el) => Math.max(1, el.offsetHeight - innerHeight));
    const p = (ps[0] * spans[0] + ps[1] * spans[1]) / (spans[0] + spans[1]);
    bar.style.scale = `${p} 1`;
    bar.style.opacity = p > 0 && p < 1 ? 1 : 0;
  };
  parts.forEach((el, i) => links.push(track(el, { enter: 'top top', leave: 'bottom bottom', onUpdate: (p) => { ps[i] = p; paint(); } })));
  return () => { bar.style.scale = ''; bar.style.opacity = ''; };
}

/** Productos: el encabezado entra al llegar; los textos se encienden uno a uno, sincronizados con la cámara. */
export function chapters() {
  $$('.chapter').forEach((ch) => {
    const def = sceneDefs[ch.dataset.scene];
    const caps = $$('.captions li', ch);
    linked(createTimeline({ defaults: { ease: 'out(3)' }, autoplay: false })
      .add($('.chapter__head', ch), { opacity: [0, 1], y: [60, 0], duration: 600 }, 300)
      .add($('.stage', ch), { opacity: [0, 1], scale: [0.94, 1], duration: 700 }, 200)
      .add({ duration: 1 }, 999),
    ch, { enter: 'bottom top', leave: 'top top' });
    links.push(track(ch, {
      enter: 'top top', leave: 'bottom bottom',
      onUpdate: (p) => caps.forEach((li, i) => {
        const [a, b] = (ch.dataset.steps ? JSON.parse(ch.dataset.steps) : def.steps)[i];
        li.classList.toggle('is-on', p >= a && p <= b);
      }),
    }));
  });
}

/** «Hablemos.» aparece letra por letra. */
export function contact(splits) {
  const split = splitText('.contact__title', { chars: { wrap: 'clip', class: 'char' } });
  splits.push(split);
  createTimeline({ defaults: { ease: 'outExpo' }, autoplay: onScroll({ target: '.contact__title', enter: '95% top', repeat: false }) })
    .add('.contact__title', { opacity: [0, 1], duration: 10 }, 0)
    .add(split.chars, { y: ['110%', '0%'], duration: 1200, delay: stagger(50) }, 0);
}

export function reveals(splits) {
  const once = (target, enter = '88% top') => onScroll({ target, enter, repeat: false });
  $$('.section__title').forEach((el) => {
    const split = splitText(el, { words: { wrap: 'clip', class: 'word' } });
    splits.push(split);
    animate(split.words, { y: ['100%', '0%'], duration: 800, delay: stagger(40), ease: 'out(3)', autoplay: once(el) });
  });
  $$('[data-reveal]:not(.tile):not(.section__title):not(.steps > li)').forEach((el) => {
    animate(el, { opacity: [0, 1], y: [24, 0], duration: 800, ease: 'out(3)', autoplay: once(el) });
  });
  $$('.tiles, .bento').forEach((grid) => {
    animate($$('.tile', grid), { opacity: [0, 1], y: [32, 0], scale: [0.97, 1], duration: 700, ease: 'out(3)', delay: stagger(70, { from: 'center' }), autoplay: once(grid, '85% top') });
  });
  const [line] = createDrawable('.steps__line path');
  linked(createTimeline({ autoplay: false, defaults: { ease: 'inOut(3)' } })
    .add(line, { draw: ['0 0', '0 1'], duration: 1000 }, 0)
    .add($$('.steps > li'), { opacity: [0, 1], y: [24, 0], duration: 220, delay: stagger(230) }, 60),
  '.steps', { enter: 'bottom top', leave: 'bottom bottom' });
}
