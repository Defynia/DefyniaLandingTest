import { animate, createDrawable, createMotionPath, createTimeline, scrambleText, stagger, utils } from 'animejs';
import { scrub, track } from './scroll.js';

const k = (p) => p * 1000;
const $ = (s, r) => r.querySelector(s);
const $$ = (s, r) => [...r.querySelectorAll(s)];

const shrunk = new Set();
const card = (tl, root, a, b) => {
  tl.add(root, { opacity: [0, 1], y: [16, 0], duration: k(0.03), ease: 'out(3)' }, k(a));
  const stage = $('.stage', root.closest('.chapter'));
  if (stage && !shrunk.has(stage)) {
    shrunk.add(stage);
    tl.add(stage, { '--shrink': [0, 1], duration: k(0.04) }, k(a - 0.01));
  }
  if (b) tl.add(root, { opacity: [1, 0], y: [0, -16], duration: k(0.03), ease: 'in(3)' }, k(b - 0.03));
};

const BUILD = {
  veeam(root, tl) {
    const node = (n) => $(`[data-node="${n}"]`, root);
    const labels = $$('.dg-label', root);
    const paths = $$('.dg-path', root);
    const flows = createDrawable(paths);
    const dots = $$('.dg-packets circle', root);
    const check = $('.dg-check', root);
    utils.set([node('local'), node('offsite'), node('vault'), ...labels.slice(1, 4)], { opacity: 0.3 });
    utils.set([check, labels[4]], { opacity: 0 });
    utils.set($('.dg-shackle', root), { y: -7 });
    utils.set(flows, { draw: '0 0' });
    const step = (i, a, b, lit) => {
      const { translateX, translateY } = createMotionPath(paths[i]);
      tl.add(flows[i], { draw: ['0 0', '0 1'], duration: k(b - a) }, k(a))
        .add(dots.slice(i * 3, i * 3 + 3), { translateX, translateY, opacity: [0, 1, 1, 0], duration: k(b - a), delay: stagger(k(0.025)), ease: 'linear' }, k(a + 0.01));
      if (lit) tl.add(lit, { opacity: [0.3, 1], duration: k(0.04) }, k(b - 0.03));
    };
    step(0, 0.07, 0.2, [node('local'), labels[1]]);
    step(1, 0.31, 0.43, [node('offsite'), labels[2]]);
    step(2, 0.53, 0.6, [node('vault'), labels[3]]);
    tl.add($('.dg-shackle', root), { y: [-7, 0], duration: k(0.05), ease: 'out(3)' }, k(0.6));
    step(3, 0.73, 0.85);
    tl.add(check, { opacity: [0, 1], scale: [0.6, 1], duration: k(0.04), ease: 'out(3)' }, k(0.85))
      .add(labels[4], { opacity: [0, 1], duration: k(0.03) }, k(0.86));
  },
  clearpass(root, tl) {
    card(tl, root, 0.6, 0.79);
    const lines = createDrawable($$('.cp-line path', root));
    utils.set(lines, { draw: '0 0' });
    utils.set([...$$('.cp-dev', root), ...$$('.chip', root)], { opacity: 0 });
    $$('.cp-row', root).forEach((row, i) => {
      const t = 0.62 + i * 0.03;
      tl.add($('.cp-dev', row), { opacity: [0, 1], x: [-8, 0], duration: k(0.02) }, k(t))
        .add(lines[i], { draw: ['0 0', '0 1'], duration: k(0.025) }, k(t + 0.01))
        .add($('.chip', row), { opacity: [0, 1], scale: [0.85, 1], duration: k(0.02), ease: 'out(3)' }, k(t + 0.03));
    });
  },
  central(root, tl) {
    card(tl, root, 0.79);
    const [line] = createDrawable($('.ct-line', root));
    utils.set(line, { draw: '0 0' });
    utils.set($('.ct-alert', root), { opacity: 0 });
    tl.add(line, { draw: ['0 0', '0 1'], duration: k(0.08) }, k(0.81))
      .add($('.ct-alert', root), { opacity: [0, 1], y: [8, 0], duration: k(0.03) }, k(0.88));
  },
  prism(root, tl) {
    card(tl, root, 0.69);
    utils.set([...$$('.pr-nodes span', root), $('.pr-cap', root)], { opacity: 0 });
    utils.set($$('.pr-store i', root), { scaleX: 0 });
    tl.add($$('.pr-nodes span', root), { opacity: [0, 1], y: [10, 0], duration: k(0.03), delay: stagger(k(0.012)) }, k(0.71))
      .add($$('.pr-store i', root), { scaleX: [0, 1], duration: k(0.04), delay: stagger(k(0.01)) }, k(0.77))
      .add($('.pr-cap', root), { opacity: [0, 1], duration: k(0.03) }, k(0.82));
  },
};

export function layers() {
  shrunk.clear();
  const offs = [];
  $$('[data-layer]', document).forEach((root) => {
    const chapter = root.closest('.chapter');
    const tl = createTimeline({ autoplay: false, defaults: { ease: 'inOut(3)', composition: 'none' } });
    BUILD[root.dataset.layer](root, tl);
    tl.add({ duration: 1 }, 999);
    offs.push(scrub(tl, chapter, { enter: 'top top', leave: 'bottom bottom' }), () => tl.revert());
    $$('[data-scramble]', root).forEach((el) => {
      const at = Number(el.dataset.scramble);
      let past = false;
      offs.push(track(chapter, {
        enter: 'top top', leave: 'bottom bottom',
        onUpdate: (p) => {
          if (p >= at && !past) animate(el, { innerHTML: scrambleText(), duration: 700 });
          past = p >= at;
        },
      }));
    });
  });
  return () => offs.forEach((off) => off());
}
