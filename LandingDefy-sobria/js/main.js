// Punto de entrada (versión sobria). Un único createScope agrupa las animaciones del apartado 3D:
// al cambiar de breakpoint o de preferencia de movimiento se revierten y se reconstruyen.
import { createScope } from 'animejs';
import * as scenes from './animations.js';
import { mountProductScenes } from './three/SceneManager.js';
import sceneDefs from './scenes/index.js';
import { contactLinks } from './interactions.js';

contactLinks();

createScope({
  mediaQueries: {
    mobile: '(max-width: 900px)',
    reduce: '(prefers-reduced-motion: reduce)',
  },
}).add((self) => {
  const { mobile } = self.matches;
  const reduce = self.matches.reduce && !window.__defyForceMotion;
  document.documentElement.classList.toggle('js-anim', !reduce);
  document.documentElement.classList.toggle('reduce-motion', reduce);
  if (reduce) {
    return mountProductScenes({ mobile, staticOnly: true }, sceneDefs); // vista técnica fija, sin scroll ni pin
  }

  const splits = [];
  const ctx = { mobile };
  scenes.chapters(ctx);
  const unmount = mountProductScenes(ctx, sceneDefs);
  scenes.rail();
  scenes.reveals(splits);

  return () => {
    unmount();
    splits.forEach((s) => s.revert());
    scenes.unlinkScroll();
  };
});

window.__defyReady = true;
