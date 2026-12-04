// Punto de entrada. Un único createScope agrupa las animaciones: al cambiar de breakpoint o de preferencia
// de movimiento se revierten (estilos, observers de scroll, splits de texto) y se reconstruyen.
import { createScope } from 'animejs';
import * as scenes from './animations.js';
import sceneDefs from './scenes/index.js';
import { themeSwitch, navMenu, contactLinks } from './interactions.js';
import { contactForm } from './form.js';
import { layers } from './layers.js';

const idle = (fn) => ('requestIdleCallback' in window ? requestIdleCallback(fn, { timeout: 1200 }) : setTimeout(fn, 200));
const later = (load) => {
  let off = null;
  let dead = false;
  idle(() => load().then((fn) => { if (dead) fn && fn(); else off = fn; }));
  return () => { dead = true; off && off(); };
};
const softGPU = (() => {
  if (/[?&]lite=1/.test(location.search)) return false;
  try {
    const gl = document.createElement('canvas').getContext('webgl');
    if (!gl) return true;
    const info = gl.getExtension('WEBGL_debug_renderer_info');
    const name = info ? gl.getParameter(info.UNMASKED_RENDERER_WEBGL) : '';
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|Basic Render/i.test(name);
  } catch {
    return true;
  }
})();
const products = (ctx) => later(() => import('./three/SceneManager.js').then((m) => m.mountProductScenes(ctx, sceneDefs)));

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
    return products({ mobile, staticOnly: true }); // cada producto en un paso fijo, sin scroll
  }

  const splits = [];
  const cleanups = [
    scenes.hero(splits),
    softGPU ? null : later(() => import('./three/ShieldHero.js').then((m) => m.mountShield(document.querySelector('.hero__stage'), { mobile, pointer }))),
    products({ mobile }),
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
