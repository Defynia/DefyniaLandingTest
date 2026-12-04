// Punto de entrada. Un único createScope agrupa las animaciones: al cambiar de breakpoint o de preferencia
// de movimiento se revierten (estilos, observers de scroll, splits de texto) y se reconstruyen.
import { createScope } from 'animejs';
import * as scenes from './animations.js';
import { mountProductScenes } from './three/SceneManager.js';
import { mountShield } from './three/ShieldHero.js';
import sceneDefs from './scenes/index.js';
import { themeSwitch, navMenu, contactLinks } from './interactions.js';
import { contactForm } from './form.js';
import { layers } from './layers.js';

themeSwitch();
navMenu();
contactLinks();
contactForm();

createScope({
  mediaQueries: {
    mobile: '(max-width: 833px)',
    reduce: '(prefers-reduced-motion: reduce)',
    pointer: '(hover: hover) and (pointer: fine)',
  },
}).add((self) => {
  const { mobile, pointer } = self.matches;
  const reduce = self.matches.reduce && !window.__defyForceMotion;
  document.documentElement.classList.toggle('js-anim', !reduce);
  document.documentElement.classList.toggle('reduce-motion', reduce);
  if (reduce) {
    return mountProductScenes({ mobile, staticOnly: true }, sceneDefs); // cada producto en un paso fijo, sin scroll
  }

  const splits = [];
  const cleanups = [
    scenes.hero(splits),
    mountShield(document.querySelector('.hero__stage'), { mobile, pointer }),
    mountProductScenes({ mobile }, sceneDefs),
    scenes.pinProgress(),
    layers(),
  ];
  scenes.chapters();
  scenes.contact(splits);
  scenes.reveals(splits);

  return () => {
    cleanups.forEach((fn) => fn && fn());
    splits.forEach((s) => s.revert());
    scenes.unlinkScroll();
  };
});

window.__defyReady = true;
