// Monta una escena WebGL por capítulo, solo cuando el capítulo está cerca de la pantalla,
// y la destruye (geometrías, materiales, texturas, contexto) al alejarse: como máximo ~2 contextos vivos.
// El progreso 0–1 de la sección viene de ../scroll.js; Three.js solo dibuja cuando ese progreso cambia.
import * as THREE from 'three';
import { track } from '../scroll.js';
import { loadModel } from './ModelLoader.js';
import { setupLighting } from './Lighting.js';
import { CameraController } from './CameraController.js';
import { ExplodedView } from './ExplodedView.js';
import { Labels } from './Labels.js';

const ss = (a, b, x) => THREE.MathUtils.smoothstep(x, a, b);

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
    this.model = await loadModel(def, ctx);
    if (this.disposed) return this.dispose();
    this.scene.add(this.model.root);
    this.disposeLights = setupLighting(r, this.scene, { mobile: ctx.mobile, floorY: this.model.floorY });
    this.exploded = new ExplodedView(this.model.parts);
    this.cam = new CameraController(this.camera, { radius: this.model.radius, keys: def.camera, zoom: ctx.mobile ? 1.18 : 1 });
    this.labels = new Labels(stage, this.model.parts);
    this.setCaption();

    stage.prepend(canvas);
    this.ro = new ResizeObserver(() => this.resize());
    this.ro.observe(stage);
    this.resize();
    this.ready = true;
    stage.dataset.state = 'ready';
    this.draw();
  }

  setCaption() {
    const note = this.stage.closest('figure')?.querySelector('[data-model-note]');
    if (!note) return;
    const { source, provisional, credit } = this.model;
    note.textContent = source === 'glb'
      ? `Modelo 3D${credit ? ` · ${credit}` : ''}`
      : provisional
        ? 'Modelo 3D ilustrativo, sin marcas del fabricante'
        : 'Representación 3D conceptual: no es hardware del fabricante';
  }

  resize() {
    const w = Math.max(1, this.stage.clientWidth), h = Math.max(1, this.stage.clientHeight);
    this.size = [w, h];
    this.renderer.setSize(w, h, false);
    this.camera.aspect = w / h;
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
    this.exploded.apply(p);
    this.def.update?.(p, model);
    // Entrada desde abajo y salida hacia arriba, ligadas al mismo progreso.
    const rad = model.radius;
    model.root.position.y = (1 - ss(0, 0.1, p)) * -0.5 * rad + ss(0.93, 1, p) * 0.45 * rad;
    model.root.rotation.y = (1 - ss(0, 0.12, p)) * -0.5;
    this.cam.update(p);
    this.renderer.render(this.scene, this.camera);
    this.labels.update(this.camera, this.size[0], this.size[1], ExplodedView.labelOpacity(p));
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
  document.querySelectorAll('.chapter[data-scene]').forEach((chapter) => {
    const def = defs[chapter.dataset.scene];
    const stage = chapter.querySelector('.stage');
    if (!def || !stage) return;
    // Movimiento reducido: vista técnica fija (despiece + etiquetas), sin scroll ni cámara en movimiento.
    const state = { p: ctx.staticOnly ? 0.66 : 0, view: null };

    if (!ctx.staticOnly) {
      offs.push(track(chapter, {
        enter: ctx.mobile ? 'bottom top' : 'top top',
        leave: 'bottom bottom',
        onUpdate: (p) => { state.p = p; state.view?.setProgress(p); },
      }));
    }

    // Carga diferida: la escena existe solo mientras el capítulo está cerca del viewport.
    const io = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting && !state.view) {
        state.view = new ProductStage(stage, def, ctx);
        state.view.setProgress(state.p, true);
        state.view.mount();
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
