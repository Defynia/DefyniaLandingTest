// Monta una escena WebGL por capítulo, solo cuando el capítulo está cerca de la pantalla,
// y la destruye (geometrías, materiales, texturas, contexto) al alejarse: como máximo ~2 contextos vivos.
// El progreso 0–1 de la sección viene de ../scroll.js; Three.js solo dibuja cuando ese progreso cambia.
import * as THREE from 'three';
import { track } from '../scroll.js';
import { loadModel } from './ModelLoader.js';
import { setupLighting } from './Lighting.js';
import { CameraController } from './CameraController.js';
import { Choreo } from './Choreo.js';
import { Labels } from './Labels.js';
import { SequenceStage } from '../sequence.js';


class ProductStage {
  constructor(stage, def, ctx) {
    Object.assign(this, { stage, def, ctx, p: 0, target: 0, raf: 0, ready: false, disposed: false });
  }

  async mount() {
    const { stage, def, ctx } = this;
    const canvas = document.createElement('canvas');
    canvas.className = 'product-canvas';
    try {
      this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
    } catch (err) {
      console.warn('[LandingDefy] WebGL no disponible.', err);
      stage.dataset.state = 'no-webgl';
      return;
    }
    const r = this.renderer;
    r.setPixelRatio(Math.min(devicePixelRatio || 1, ctx.mobile ? 1.5 : 2));
    r.outputColorSpace = THREE.SRGBColorSpace;
    r.toneMapping = THREE.ACESFilmicToneMapping;
    r.toneMappingExposure = 1.05;
    r.shadowMap.enabled = !ctx.mobile;
    r.shadowMap.type = THREE.PCFShadowMap;

    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(30, 1, 0.1, 100);
    try {
      this.model = await loadModel(def);
    } catch (err) {
      console.warn(`[defynia] No se pudo cargar el modelo de ${def.id}.`, err);
      stage.dataset.state = 'no-model';
      return;
    }
    if (this.disposed) return this.dispose();
    this.scene.add(this.model.root);
    this.disposeLights = setupLighting(r, this.scene, { mobile: ctx.mobile, floorY: this.model.floorY });
    this.choreo = new Choreo(this.model, def);
    this.cam = new CameraController(this.camera, { radius: this.model.radius, zoom: ctx.mobile ? 1.25 : 1 });
    this.labels = new Labels(stage, this.model.parts);

    stage.prepend(canvas);
    this.ro = new ResizeObserver(() => this.resize());
    this.ro.observe(stage);
    this.resize();
    this.ready = true;
    stage.dataset.state = 'ready';
    this.draw();
  }

  resize() {
    const w = Math.max(1, this.stage.clientWidth), h = Math.max(1, this.stage.clientHeight);
    this.size = [w, h];
    this.renderer.setSize(w, h, false);
    this.camera.aspect = w / h;
    // Escritorio: el producto se dibuja en el ~70 % derecho; el texto ocupa la izquierda sin que el modelo se recorte.
    if (this.ctx.mobile) this.camera.clearViewOffset();
    else this.camera.setViewOffset(w, h, -w * 0.16, 0, w, h);
    this.camera.updateProjectionMatrix();
    this.draw();
  }

  /** Fija el progreso objetivo; el dibujo lo alcanza con amortiguación (converge siempre, en ambos sentidos). */
  setProgress(target, immediate = false) {
    this.target = target;
    if (immediate) this.p = target;
    this.stage.dataset.progress = target.toFixed(3); // visible en DevTools para QA
    if (this.ready && !this.raf) this.raf = requestAnimationFrame(this.tick);
  }

  tick = () => {
    this.raf = 0;
    const d = this.target - this.p;
    this.p = Math.abs(d) < 0.0004 ? this.target : this.p + d * 0.16;
    this.draw();
    if (this.p !== this.target) this.raf = requestAnimationFrame(this.tick);
  };

  draw() {
    if (!this.ready) return;
    const { p, model } = this;
    this.choreo.apply(p);
    const c = this.choreo.camera(p);
    this.cam.place(c, model.root.localToWorld(c.target));
    this.renderer.render(this.scene, this.camera);
    this.labels.update(this.camera, this.size[0], this.size[1], (part) => this.choreo.labelOpacity(part));
  }

  dispose() {
    this.disposed = true;
    cancelAnimationFrame(this.raf);
    this.ro?.disconnect();
    this.labels?.dispose();
    this.disposeLights?.();
    this.scene?.traverse((o) => {
      o.geometry?.dispose();
      [].concat(o.material ?? []).forEach((m) => { m.map?.dispose(); m.dispose(); });
    });
    if (this.renderer) {
      this.renderer.dispose();
      this.renderer.forceContextLoss();
      this.renderer.domElement.remove();
    }
    delete this.stage.dataset.state;
  }
}

/**
 * @param {{mobile:boolean, staticOnly?:boolean}} ctx
 * @param {Record<string, object>} defs definiciones de escena por id (js/scenes/*)
 */
export function mountProductScenes(ctx, defs) {
  const offs = [];
  document.querySelectorAll('.chapter[data-scene]:not([data-stage="diagram"])').forEach((chapter) => {
    const def = defs[chapter.dataset.scene];
    const stage = chapter.querySelector('.stage');
    if (!def || !stage) return;
    // Movimiento reducido: vista técnica fija (despiece + etiquetas), sin scroll ni cámara en movimiento.
    const state = { p: ctx.staticOnly ? (def.staticAt ?? 0.5) : 0, view: null };

    if (!ctx.staticOnly) {
      offs.push(track(chapter, {
        enter: 'top top', // también fijado en celular: la coreografía necesita el capítulo completo
        leave: 'bottom bottom',
        onUpdate: (p) => { state.p = p; state.view?.setProgress(p); },
      }));
    }

    // Carga diferida: la escena existe solo mientras el capítulo está cerca del viewport.
    const io = new IntersectionObserver(([entry]) => {
      const start = (view) => { state.view = view; view.setProgress(state.p, true); return view.mount(); };
      if (entry.isIntersecting && !state.view) {
        if (!chapter.dataset.sequence) start(new ProductStage(stage, def, ctx));
        else start(new SequenceStage(stage, chapter.dataset.sequence, ctx)).then((ok) => {
          if (ok || !(state.view instanceof SequenceStage)) return;
          state.view.dispose();
          start(new ProductStage(stage, def, ctx));
        });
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
