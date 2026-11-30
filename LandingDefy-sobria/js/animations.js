// Animaciones de la landing (versión sobria). El movimiento se limita al apartado 3D (#soluciones):
// intro, capítulos e índice lateral. El resto del sitio es estático. Se ejecutan dentro de un createScope (main.js).
import { animate, createTimeline, onScroll, stagger, splitText, utils } from 'animejs';
import { scrub, track } from './scroll.js';

const $ = (sel, root = document) => root.querySelector(sel);
const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];

// Animaciones ligadas al scroll: se crean con autoplay:false y ./scroll.js fija su tiempo según
// el progreso 0–1 de la sección (exacto y reversible). Se limpian con unlinkScroll().
const links = [];
const linked = (anim, target, params) => { links.push(scrub(anim, target, params)); return anim; };
export const unlinkScroll = () => { while (links.length) links.pop()(); };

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

/** Intro de soluciones: bloques [data-reveal]; el titular con data-split-words entra por palabras. */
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
