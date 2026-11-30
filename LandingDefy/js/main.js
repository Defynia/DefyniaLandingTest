// Punto de entrada. Un único createScope agrupa todas las animaciones: al cambiar de
// breakpoint o de preferencia de movimiento se revierten (estilos, observers de scroll,
// splits de texto) y se reconstruyen con la variante adecuada.
import { createScope } from 'animejs';
import * as scenes from './animations.js';
import { mountProductScenes } from './three/SceneManager.js';
import sceneDefs from './scenes/index.js';
import { magnets, contactLinks } from './interactions.js';

contactLinks();

createScope({
  mediaQueries: {
    mobile: '(max-width: 900px)',
    reduce: '(prefers-reduced-motion: reduce)',
    pointer: '(hover: hover) and (pointer: fine)',
  },
}).add((self) => {
  const { mobile, pointer } = self.matches;
  const reduce = self.matches.reduce && !window.__defyForceMotion;
  document.documentElement.classList.toggle('js-anim', !reduce);
  document.documentElement.classList.toggle('reduce-motion', reduce);
  if (reduce) {
    return mountProductScenes({ mobile, staticOnly: true }, sceneDefs); // vista técnica fija, sin scroll ni pin
  }

  const splits = [];
  const ctx = { mobile };
  const cleanups = [
    scenes.hero(splits, ctx),
    pointer ? magnets() : null,
  ];
  scenes.progressBar();
  scenes.band();
  scenes.chapters(ctx);
  cleanups.push(mountProductScenes(ctx, sceneDefs));
  scenes.rail();
  scenes.value(splits);
  scenes.services(ctx);
  scenes.why(ctx);
  scenes.contact(splits);
  scenes.reveals(splits);

  return () => {
    cleanups.forEach((fn) => fn && fn());
    splits.forEach((s) => s.revert());
    scenes.unlinkScroll();
  };
});

window.__defyReady = true;
