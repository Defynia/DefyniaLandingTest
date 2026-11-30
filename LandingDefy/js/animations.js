// Escenas de la landing. Cada función crea las animaciones de UNA sección.
// Todas se ejecutan dentro de un createScope (main.js), que las revierte al cambiar de breakpoint.
// API: Anime.js v4 (animate, createTimeline, onScroll, stagger, splitText, svg.createDrawable).
import { animate, createTimeline, onScroll, stagger, splitText, svg, utils } from 'animejs';
import { scrub, track } from './scroll.js';

// Los hijos de un timeline no se renderizan hasta que el progreso los alcanza:
// los estados iniciales se fijan explícitamente con utils.set.

const $ = (sel, root = document) => root.querySelector(sel);
const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];

// Animaciones ligadas al scroll: se crean con autoplay:false y ./scroll.js fija su tiempo según
// el progreso 0–1 de la sección (exacto y reversible). Se limpian con unlinkScroll().
const links = [];
const linked = (anim, target, params) => { links.push(scrub(anim, target, params)); return anim; };
export const unlinkScroll = () => { while (links.length) links.pop()(); };

/** Barra de progreso de lectura en la navegación. */
export function progressBar() {
  linked(animate('.progress__bar', { scaleX: [0, 1], ease: 'linear', autoplay: false }),
    document.body, { enter: 'top top', leave: 'bottom bottom' });
}

/** HERO — entrada del wordmark y, al terminar, su descomposición ligada al scroll. */
export function hero(splits, { mobile }) {
  const word = $('.hero__word');
  const split = splitText(word, { chars: { wrap: 'clip', class: 'char' } });
  splits.push(split);
  const chars = split.chars;
  const holders = chars.map((c) => c.parentElement);
  const geo = svg.createDrawable('.hero__geo path, .hero__geo circle');

  let scrollTl;
  const buildScroll = () => {
    if (scrollTl) return;
    // La palabra se desarma: cada letra se separa en su propia dirección mientras el hero sigue fijo.
    scrollTl = createTimeline({ defaults: { ease: 'linear', composition: 'none' }, autoplay: false })
      .add('.hero__kicker, .hero__bottom, .scroll-cue', { opacity: [1, 0], y: [0, -50], duration: 400 }, 0)
      .add(holders, {
        y: { from: 0, to: (_, i) => [-46, 30, -18, 52, -38, 22, -58][i % 7] * (mobile ? 0.5 : 1) },
        x: { from: 0, to: (_, i, n) => (i - (n - 1) / 2) * (mobile ? 6 : 18) },
        rotate: { from: 0, to: (_, i) => [-14, 9, -6, 12, -10, 7, -16][i % 7] },
        opacity: [1, 0.12],
        duration: 1000,
        delay: stagger(30, { from: 'center' }),
      }, 0)
      .add('.hero__geo', { scale: [1, 1.25], opacity: [1, 0], duration: 800 }, 0)
      .add('.hero__cubes', { y: [0, -160], duration: 1000 }, 0);
    linked(scrollTl, '.hero', { enter: 'top top', leave: 'bottom bottom' });
  };

  const intro = createTimeline({ defaults: { ease: 'outExpo' }, onComplete: buildScroll })
    .add(word, { opacity: [0, 1], duration: 10 }, 0)
    .add(chars, { y: ['115%', '0%'], rotate: [8, 0], duration: 1500, delay: stagger(75) }, 0)
    .add(geo, { draw: ['0 0', '0 1'], duration: 1800, delay: stagger(120), ease: 'inOutQuart' }, 250)
    .add('[data-hero-in]', { opacity: [0, 1], y: [28, 0], duration: 1100, delay: stagger(110) }, 650)
    .add('.cube', { opacity: [0, 1], scale: [0, 1], duration: 900, delay: stagger(90) }, 900);

  // Si el usuario hace scroll durante la entrada, se completa para no bloquear la narrativa.
  const skip = () => intro.complete();
  addEventListener('scroll', skip, { once: true, passive: true });
  if (scrollY > 40) intro.complete();

  // Movimiento sutil y continuo de los elementos geométricos.
  animate('.cube', {
    y: (_, i) => (i % 2 ? 14 : -14),
    rotate: (_, i) => (i % 2 ? 8 : -8),
    duration: (_, i) => 3200 + i * 500,
    ease: 'inOutSine',
    loop: true,
    alternate: true,
  });
  animate('.scroll-cue__dot', { y: [-20, 72], duration: 1700, ease: 'inOutQuad', loop: true });

  return () => removeEventListener('scroll', skip);
}

/** Banda cinética: dos filas que se desplazan en sentidos opuestos según el scroll. */
export function band() {
  const range = { enter: 'bottom top', leave: 'top bottom' };
  linked(animate('.band__row--big', { x: ['0%', '-28%'], ease: 'linear', autoplay: false }), '.band', range);
  linked(animate('.band__row--small', { x: ['-30%', '0%'], ease: 'linear', autoplay: false }), '.band', range);
}

/**
 * CAPÍTULOS DE SOLUCIONES — entrada editorial y texto.
 * El producto 3D (Three.js) lo controla js/three/SceneManager.js con el mismo progreso de scroll.
 */
export function chapters({ mobile }) {
  $$('.chapter').forEach((ch) => {
    const stage = $('.stage', ch);
    const textIn = $$('[data-ch-in]', ch);
    const items = $$('.chapter__list li', ch);
    const link = $('.chapter__link', ch);
    const side = ch.dataset.side === 'right' ? 1 : -1;
    utils.set([...items, link], { opacity: 0 });

    const tl = createTimeline({ defaults: { ease: 'linear' }, autoplay: false })
      .add(stage, { opacity: [0, 1], y: [mobile ? 70 : 110, 0], x: [side * 32, 0], scale: [.92, 1], duration: 220, ease: 'out(3)' }, 0)
      .add(textIn, { opacity: [0, 1], y: [44, 0], duration: 170, delay: stagger(24), ease: 'out(3)' }, 20)
      .add([...items, link], { opacity: [0, 1], y: [20, 0], duration: 140, delay: stagger(16) }, 110)
      .add($('.chapter__ghost', ch), { y: ['12%', '-12%'], duration: 1000 }, 0);

    if (!mobile) {
      // Salida en el <figure> (no en .stage): dos tweens explícitos sobre la misma propiedad no se revierten bien al buscar hacia atrás.
      tl.add(stage.closest('figure'), { y: [0, -80], opacity: [1, .15], duration: 150, ease: 'in(2)' }, 850)
        .add([...textIn, ...items, link], { opacity: 0, y: -24, duration: 130, delay: stagger(8) }, 870);
    }
    linked(tl, ch, { enter: mobile ? 'bottom top' : 'top top', leave: 'bottom bottom' });
  });
}

/** Índice lateral: se muestra durante las soluciones y marca el capítulo activo. */
export function rail() {
  const railEl = $('.rail');
  const railLinks = $$('.rail a');
  links.push(track('.solutions', { enter: '50% top', leave: '50% bottom', onUpdate: (p) => railEl.classList.toggle('is-on', p > 0 && p < 1) }));
  $$('.chapter').forEach((ch, i) => {
    links.push(track(ch, {
      enter: '50% top', leave: '50% bottom',
      onUpdate: (p) => { if (p > 0 && p < 1) railLinks.forEach((a, j) => a.classList.toggle('is-active', i === j)); },
    }));
  });
}

/** Propuesta de valor: la frase se ilumina palabra por palabra mientras la sección está fijada. */
export function value(splits) {
  const split = splitText('.value__statement', { words: { class: 'word' } });
  splits.push(split);
  utils.set(split.words, { opacity: 0.1 });
  utils.set('.anatomy__steps .node, .anatomy__steps li > :not(.node)', { opacity: 0 });
  linked(createTimeline({ defaults: { ease: 'linear' }, autoplay: false })
    .add('.value__sticky .eyebrow', { opacity: [0, 1], duration: 100 }, 0)
    .add(split.words, { opacity: [0.1, 1], duration: 120, delay: stagger(40) }, 60),
  '.value__pin', { enter: 'top top', leave: 'bottom bottom' });

  // Anatomía de una respuesta: la línea se dibuja y cada fase aparece en orden.
  linked(createTimeline({ defaults: { ease: 'linear' }, autoplay: false })
    .add('.anatomy__line span', { scaleX: [0, 1], duration: 1000 }, 0)
    .add('.anatomy__steps .node', { scale: [0.4, 1], opacity: [0, 1], duration: 160, delay: stagger(260) }, 0)
    .add('.anatomy__steps li > :not(.node)', { opacity: [0, 1], y: [24, 0], duration: 180, delay: stagger(65) }, 60),
  '.anatomy__track', { enter: '90% top', leave: '45% bottom' });
}

/** Servicios: cada fila entra desde un lado distinto, ligada al scroll. */
export function services({ mobile }) {
  $$('.svc__row').forEach((row, i) => {
    linked(animate(row, {
      x: [(i % 2 ? 1 : -1) * (mobile ? 40 : 140), 0],
      opacity: [0, 1],
      ease: 'out(2)',
      autoplay: false,
    }), row, { enter: 'bottom top', leave: '62% bottom' });
  });
}

/** Por qué defynia: las cuatro capas convergen y forman el emblema de la marca. */
export function why({ mobile }) {
  const logo = svg.createDrawable('.emblem__logo');
  const corners = [[-1, -1], [1, -1], [1, 1], [-1, 1]];
  utils.set('.why__list > div, .emblem__sq', { opacity: 0 });
  utils.set(logo, { draw: '0 0' });
  const tl = createTimeline({ defaults: { ease: 'linear' }, autoplay: false })
    .add('.why .eyebrow, .why .display', { opacity: [0, 1], y: [30, 0], duration: 150, delay: stagger(40) }, 0)
    .add('.emblem__sq', {
      x: { from: (_, i) => corners[i][0] * 120, to: 0 },
      y: { from: (_, i) => corners[i][1] * 120, to: 0 },
      rotate: { from: (_, i) => 90 - i * 25, to: (_, i) => i * 11.25 },
      scale: { from: 0.45, to: (_, i) => 1 - i * 0.08 },
      opacity: [0, 1],
      duration: 520,
      delay: stagger(40),
      ease: 'inOut(3)',
    }, 0)
    .add('.emblem__tags text', { opacity: [1, 0], duration: 200 }, 420)
    .add(logo, { draw: ['0 0', '0 1'], duration: 280, delay: stagger(60), ease: 'inOut(2)' }, 560)
    .add('.why__list > div', { opacity: [0, 1], x: [40, 0], duration: 160, delay: stagger(90) }, 150);
  linked(tl, '.why', { enter: mobile ? 'bottom top' : 'top top', leave: 'bottom bottom' });
}

/** Contacto: "Hablemos." aparece letra por letra. */
export function contact(splits) {
  const split = splitText('.contact__title', { chars: { wrap: 'clip', class: 'char' } });
  splits.push(split);
  createTimeline({ defaults: { ease: 'outExpo' }, autoplay: onScroll({ target: '.contact__title', enter: '95% top', repeat: false }) })
    .add('.contact__title', { opacity: [0, 1], duration: 10 }, 0)
    .add(split.chars, { y: ['110%', '0%'], rotate: [10, 0], duration: 1300, delay: stagger(60) }, 0);
}

/** Apariciones genéricas: bloques [data-reveal]; los encabezados con data-split-words entran por palabras. */
export function reveals(splits) {
  $$('[data-reveal]').forEach((el) => {
    const auto = onScroll({ target: el, enter: '92% top', repeat: false });
    if (el.hasAttribute('data-split-words')) {
      const split = splitText(el, { words: { wrap: 'clip', class: 'word' } });
      splits.push(split);
      createTimeline({ defaults: { ease: 'outExpo' }, autoplay: auto })
        .add(el, { opacity: [0, 1], duration: 10 }, 0)
        .add(split.words, { y: ['105%', '0%'], duration: 1200, delay: stagger(70) }, 0);
    } else {
      animate(el, { opacity: [0, 1], y: [36, 0], duration: 1100, ease: 'outExpo', autoplay: auto });
    }
  });
}
