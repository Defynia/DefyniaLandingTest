import { track } from './scroll.js';
import { SequenceStage } from './sequence.js';

export function mountProducts(ctx) {
  const offs = [];
  document.querySelectorAll('.chapter[data-sequence]').forEach((chapter) => {
    const stage = chapter.querySelector('.stage');
    const state = { p: 0, view: null };
    if (!ctx.staticOnly) {
      offs.push(track(chapter, {
        enter: 'top top',
        leave: 'bottom bottom',
        onUpdate: (p) => { state.p = p; state.view?.setProgress(p); },
      }));
    }
    const io = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting && !state.view) {
        state.view = new SequenceStage(stage, chapter.dataset.sequence, ctx);
        state.view.setProgress(state.p, true);
        state.view.mount().then((ok) => { if (!ok) stage.dataset.state = 'error'; });
      } else if (!entry.isIntersecting && state.view) {
        state.view.dispose();
        state.view = null;
      }
    }, { rootMargin: '60% 0px' });
    io.observe(chapter);
    offs.push(() => { io.disconnect(); state.view?.dispose(); });
  });
  return () => offs.forEach((off) => off());
}
