// Animaciones de la página. Cada función crea las de UNA sección y se ejecuta dentro del createScope de main.js,
// que las revierte al cambiar de breakpoint o de preferencia de movimiento.
import { animate, createTimeline, onScroll, stagger, splitText, utils } from 'animejs';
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
    .add('.hero__brand', { opacity: [1, 0], y: [0, -60], duration: k(brand[1] - brand[0]), ease: 'in(2)' }, k(brand[0]))
    .add('.hero__what', { opacity: [0, 1], y: [50, 0], scale: [0.96, 1], duration: 45, ease: 'out(3)' }, k(what[0]))
    .add('.hero__what', { opacity: [1, 0], y: [0, -50], duration: 40, ease: 'in(2)' }, k(what[1]) - 40);
  $$('.sector').forEach((el, i) => {
    const [a, b] = sectors[i];
    tl.add(el, { opacity: [0, 1], y: [60, 0], duration: 45, ease: 'out(3)' }, k(a))
      .add(el, { opacity: [1, 0], y: [0, -60], duration: 40, ease: 'in(2)' }, k(b) - 40);
  });
  tl.add('.hero__products', { opacity: [0, 1], y: [50, 0], duration: 60, ease: 'out(3)' }, k(products))
    .add('.hero__brands li', { opacity: [0, 1], y: [30, 0], duration: 40, delay: stagger(10), ease: 'out(3)' }, k(products) + 15)
    .add({ duration: 1 }, 999); // fija la duración en 1000

  let linkedOnce = false;
  const link = () => { if (!linkedOnce) { linkedOnce = true; linked(tl, '.hero', { enter: 'top top', leave: 'bottom bottom' }); } };

  // Entrada (por tiempo): las letras de «defynia» suben mientras el escudo se arma.
  const intro = createTimeline({ defaults: { ease: 'outExpo' }, onComplete: link })
    .add('.hero__word', { opacity: [0, 1], duration: 10 }, 0)
    .add(split.chars, { y: ['110%', '0%'], duration: 1400, delay: stagger(60) }, 1100);
  const skip = () => intro.complete(); // si la persona hace scroll antes, la entrada termina al instante
  addEventListener('scroll', skip, { once: true, passive: true });
  if (scrollY > 40) intro.complete();
  return () => removeEventListener('scroll', skip);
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
        const [a, b] = def.steps[i];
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

/** Apariciones: cada bloque [data-reveal] sube y aparece una vez, al entrar en pantalla. */
export function reveals() {
  $$('[data-reveal]').forEach((el) => {
    animate(el, { opacity: [0, 1], y: [40, 0], duration: 1100, ease: 'outExpo', autoplay: onScroll({ target: el, enter: '92% top', repeat: false }) });
  });
}
