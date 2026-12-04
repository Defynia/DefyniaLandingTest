const dark = () => {
  const t = document.documentElement.dataset.theme;
  return t ? t === 'dark' : matchMedia('(prefers-color-scheme: dark)').matches;
};

export class SequenceStage {
  constructor(stage, id, ctx) {
    Object.assign(this, { stage, id, ctx, p: 0, target: 0, f: 0, raf: 0, gen: 0, frames: [], disposed: false });
  }

  async mount() {
    const base = `assets/sequences/${this.id}/`;
    try {
      this.tl = await (await fetch(`${base}timeline.json`)).json();
    } catch {
      return false;
    }
    if (this.disposed) return true;
    const n = this.tl.frames - 1;
    this.stage.closest('.chapter').dataset.steps = JSON.stringify(this.tl.steps.map(([a, b]) => [a / n, b / n]));
    this.base = base;
    this.ext = 'webp';
    if (this.tl.formats.includes('avif')) {
      try {
        const probe = await (await fetch(`${base}${this.variant()}/0001.avif`)).blob();
        (await createImageBitmap(probe)).close();
        this.ext = 'avif';
      } catch {}
    }
    if (this.disposed) return true;
    this.canvas = document.createElement('canvas');
    this.canvas.className = 'product-canvas';
    this.g = this.canvas.getContext('2d');
    this.stage.prepend(this.canvas);
    this.ro = new ResizeObserver(() => this.resize());
    this.ro.observe(this.stage);
    this.onTheme = () => this.load();
    addEventListener('defy-theme', this.onTheme);
    this.mq = matchMedia('(prefers-color-scheme: dark)');
    this.mq.addEventListener('change', this.onTheme);
    this.resize();
    this.load();
    return true;
  }

  variant() {
    const want = `${this.ctx.mobile ? 'm' : 'd'}-${dark() ? 'dark' : 'light'}`;
    const vs = this.tl.variants ?? [want];
    return vs.includes(want) ? want : vs.find((v) => v[0] === want[0]) ?? vs[0];
  }

  next(asked) {
    const n = this.tl.frames;
    if (this.ctx.staticOnly) return asked.size ? -1 : (this.tl.still ?? Math.round(n / 2));
    const at = Math.round(this.f);
    let best = -1;
    for (const step of [8, 1]) {
      for (let i = 0; i < n; i += step) {
        if (!asked.has(i) && (best < 0 || Math.abs(i - at) < Math.abs(best - at))) best = i;
      }
      if (best >= 0) return best;
    }
    return -1;
  }

  async load() {
    const v = this.variant();
    if (v === this.loaded) return;
    this.loaded = v;
    const gen = ++this.gen;
    const old = this.frames;
    this.frames = new Array(this.tl.frames).fill(null);
    const asked = new Set();
    const one = async () => {
      for (let i = this.next(asked); i >= 0 && gen === this.gen && !this.disposed; i = this.next(asked)) {
        asked.add(i);
        try {
          const blob = await (await fetch(`${this.base}${v}/${String(i + 1).padStart(4, '0')}.${this.ext}`)).blob();
          const bmp = await createImageBitmap(blob);
          if (gen !== this.gen || this.disposed) { bmp.close(); return; }
          this.frames[i] = bmp;
          if (Math.abs(i - Math.round(this.f)) < 8) this.draw();
        } catch {}
      }
    };
    await Promise.all(Array.from({ length: 6 }, one));
    old.forEach((b) => b?.close());
    this.draw();
  }

  resize() {
    const r = Math.min(devicePixelRatio || 1, 2);
    this.canvas.width = Math.max(1, Math.round(this.stage.clientWidth * r));
    this.canvas.height = Math.max(1, Math.round(this.stage.clientHeight * r));
    this.draw();
  }

  setProgress(target, immediate = false) {
    this.target = target;
    if (immediate) this.p = target;
    if (!this.raf) this.raf = requestAnimationFrame(this.tick);
  }

  tick = () => {
    this.raf = 0;
    const d = this.target - this.p;
    this.p = Math.abs(d) < 0.0005 ? this.target : this.p + d * 0.2;
    this.draw();
    if (this.p !== this.target) this.raf = requestAnimationFrame(this.tick);
  };

  nearest(i) {
    for (let k = 0; k < this.frames.length; k++) {
      if (this.frames[i - k]) return this.frames[i - k];
      if (this.frames[i + k]) return this.frames[i + k];
    }
    return null;
  }

  draw() {
    if (!this.tl || !this.canvas) return;
    this.f = this.ctx.staticOnly ? (this.tl.still ?? Math.round(this.tl.frames / 2)) : this.p * (this.tl.frames - 1);
    const img = this.nearest(Math.round(this.f));
    if (!img) return;
    this.stage.dataset.state = 'ready';
    const { width: W, height: H } = this.canvas;
    const s = Math.max(W / img.width, H / img.height);
    const w = img.width * s;
    const h = img.height * s;
    this.g.clearRect(0, 0, W, H);
    this.g.drawImage(img, (W - w) / 2, (H - h) / 2, w, h);
  }

  dispose() {
    this.disposed = true;
    this.gen++;
    cancelAnimationFrame(this.raf);
    this.ro?.disconnect();
    removeEventListener('defy-theme', this.onTheme);
    this.mq?.removeEventListener('change', this.onTheme);
    this.frames.forEach((b) => b?.close());
    this.frames = [];
    this.canvas?.remove();
    delete this.stage.dataset.state;
  }
}
