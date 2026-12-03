// Escudo defynia en 3D para el hero: las 4 piezas de assets/logo-shield.svg se extruyen,
// entran armándose y después se desarman/rearman con el scroll. La pose es función pura de
// (intro 0–1, progreso de scroll 0–1), así que el scroll hacia atrás reproduce lo mismo.
import * as THREE from 'three';
import { SVGLoader } from 'three/addons/loaders/SVGLoader.js';
import { animate } from 'animejs';
import { track } from '../scroll.js';
import { setupLighting } from './Lighting.js';

const ss = (a, b, x) => THREE.MathUtils.smoothstep(x, a, b);
const S = 0.01; // unidades SVG → mundo (el escudo mide ~3.9 × 3.9)

// Hacia dónde sale cada pieza al desarmarse y cuánto gira.
const SCATTER = {
  left:  { dir: [-1.7, 0.35, 0.9], rot: [0.3, -0.9, 0.2] },
  stem:  { dir: [0.15, -1.2, 1.5], rot: [-0.6, 0.4, -0.15] },
  arm:   { dir: [1.4, 0.7, 1.9],   rot: [0.5, 0.8, 0.4] },
  right: { dir: [1.8, -0.25, -0.7], rot: [-0.3, 1.0, -0.25] },
};
// Guion del inicio (progreso 0–1 del hero). animations.js usa las mismas ventanas para los textos.
export const HERO = {
  brand: [0.08, 0.13],                                       // «defynia» se va
  what: [0.14, 0.27],                                        // «Diseñamos, instalamos y operamos…»
  sectors: [[0.29, 0.42], [0.45, 0.58], [0.61, 0.74]],       // Gobierno · Finanzas · Industria y retail
  products: 0.78,                                            // «Con lo mejor de cada marca.»
};
const SECTOR_PIECES = [['left'], ['right'], ['stem', 'arm']];

// Dónde está el escudo (x, y) y su escala en cada momento; entre fotogramas se interpola con suavidad.
const PLACES = {
  desktop: [[0, 0, 0.75, 0.78], [0.09, 0, 0.75, 0.78], [0.2, 0, 0, 1.1], [0.26, 0, 0, 1.1], [0.31, -2.3, 0, 1], [0.74, -2.3, 0, 1], [0.82, 0, 0.95, 0.62], [1, 0, 0.95, 0.62]],
  mobile: [[0, 0, 1.3, 0.9], [0.09, 0, 1.3, 0.9], [0.2, 0, 0, 1], [0.26, 0, 0, 1], [0.31, 0, 1.9, 0.85], [0.74, 0, 1.9, 0.85], [0.82, 0, 1.9, 0.7], [1, 0, 1.9, 0.7]],
};
function place(keys, p) {
  if (p <= keys[0][0]) return keys[0].slice(1);
  for (let i = 1; i < keys.length; i++) {
    if (p <= keys[i][0]) {
      const a = keys[i - 1], b = keys[i], t = ss(0, 1, (p - a[0]) / (b[0] - a[0]));
      return [1, 2, 3].map((j) => a[j] + (b[j] - a[j]) * t);
    }
  }
  return keys.at(-1).slice(1);
}

/** Monta el escudo en `stage` (un div vacío). Devuelve la función de limpieza. */
export function mountShield(stage, { mobile, pointer }) {
  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' });
  } catch (err) {
    console.warn('[defynia] WebGL no disponible; se queda el SVG.', err);
    return () => {};
  }
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, mobile ? 1.5 : 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.domElement.className = 'shield-canvas';

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 100);
  camera.position.set(0, 0.2, 13);
  const disposeLights = setupLighting(renderer, scene, { mobile, floorY: -3.2 });

  const material = new THREE.MeshPhysicalMaterial({
    color: 0x6610f2, metalness: 0.25, roughness: 0.3, clearcoat: 1, clearcoatRoughness: 0.15,
    emissive: 0x7c3aed, emissiveIntensity: 0,
    transparent: true, // fijo: cambiarlo después del primer render obliga a recompilar el shader
  });
  const group = new THREE.Group();
  scene.add(group);
  const pieces = {};

  const state = { intro: 0, p: 0, mx: 0, my: 0, visible: true, disposed: false };
  let raf = 0;

  new SVGLoader().loadAsync(new URL('../../assets/logo-shield.svg', import.meta.url).href).then((data) => {
    if (state.disposed) return;
    for (const path of data.paths) {
      const id = path.userData.node.id;
      // Se invierte Y aquí (SVG crece hacia abajo) para no usar escalas negativas en la malla.
      const shapes = path.toShapes(true).map((s) => new THREE.Shape(s.getPoints(24).map((v) => new THREE.Vector2(v.x * S, -v.y * S))));
      const geo = new THREE.ExtrudeGeometry(shapes, { depth: 0.42, bevelEnabled: true, bevelThickness: 0.05, bevelSize: 0.03, bevelSegments: 4, curveSegments: 1 });
      geo.computeBoundingBox();
      const c = geo.boundingBox.getCenter(new THREE.Vector3());
      geo.translate(-c.x, -c.y, -c.z);
      const mesh = new THREE.Mesh(geo, material.clone());
      mesh.castShadow = true;
      // Centro del escudo completo: (195, 193) en unidades SVG.
      mesh.userData.home = new THREE.Vector3(c.x - 1.95, c.y + 1.93, 0);
      pieces[id] = mesh;
      group.add(mesh);
    }
    stage.prepend(renderer.domElement);
    stage.dataset.state = 'ready';
    resize();
    // Entrada: las piezas llegan dispersas y se arman (no depende del scroll).
    animate(state, { intro: [0, 1], duration: 2200, ease: 'outExpo', delay: 150 });
    loop();
  }).catch((err) => console.warn('[defynia] No se pudo cargar el escudo.', err));

  function pose(t) {
    const { p } = state;
    // 1 = desarmado. Antes de terminar la entrada manda la entrada; después, el scroll.
    const explode = Math.max(1 - state.intro, ss(0.12, 0.2, p) * (1 - ss(0.75, 0.82, p)));
    // Con «qué hacemos» las piezas se abren más, alrededor del texto.
    const wide = 1 + 0.5 * ss(0.12, 0.2, p) * (1 - ss(0.26, 0.31, p));
    const spread = (mobile ? 0.55 : 1) * wide;
    const [x, y, s] = place(mobile ? PLACES.mobile : PLACES.desktop, p);
    group.position.set(x, y, 0);
    group.scale.setScalar(s);
    group.rotation.set(-0.12 + state.my * 0.15, -0.35 + explode * 0.6 + Math.sin(t * 0.0004) * 0.08 + state.mx * 0.25, 0);

    const focusOf = (i) => { const [a, b] = HERO.sectors[i]; return ss(a, a + 0.04, p) * (1 - ss(b - 0.04, b, p)); };
    const anyFocus = Math.max(...HERO.sectors.map((_, i) => focusOf(i)));
    for (const [id, mesh] of Object.entries(pieces)) {
      const { dir, rot } = SCATTER[id];
      // Sector activo: sus piezas vuelven al centro, pasan al frente y brillan; las demás se atenúan.
      const focus = Math.max(0, ...SECTOR_PIECES.map((ids, i) => (ids.includes(id) ? focusOf(i) : 0)));
      const h = mesh.userData.home;
      mesh.position.set(
        h.x * (1 - focus * 0.7) + dir[0] * spread * explode * (1 - focus * 0.9),
        h.y * (1 - focus * 0.7) + dir[1] * spread * explode * (1 - focus * 0.9),
        h.z + dir[2] * explode * (1 - focus) + focus * 1.1,
      );
      mesh.rotation.set(rot[0] * explode * (1 - focus), rot[1] * explode * (1 - focus), rot[2] * explode * (1 - focus));
      mesh.scale.setScalar(1 + focus * 0.15);
      mesh.material.emissiveIntensity = focus * 0.45;
      mesh.material.opacity = 1 - 0.84 * Math.max(0, anyFocus - focus);
    }
  }

  function loop(t = 0) {
    raf = 0;
    if (state.disposed || !state.visible) return;
    pose(t);
    renderer.render(scene, camera);
    raf = requestAnimationFrame(loop);
  }

  function resize() {
    const { clientWidth: w, clientHeight: h } = stage;
    if (!w || !h) return;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    // En pantallas angostas se aleja la cámara para que el escudo quepa a lo ancho.
    camera.position.z = 13 * Math.max(1, 0.75 / camera.aspect);
    camera.updateProjectionMatrix();
  }

  const ro = new ResizeObserver(resize);
  ro.observe(stage);
  const io = new IntersectionObserver(([e]) => {
    state.visible = e.isIntersecting;
    if (state.visible && !raf && stage.dataset.state === 'ready') loop();
  });
  io.observe(stage);
  const untrack = track('.hero', { enter: 'top top', leave: 'bottom bottom', onUpdate: (p) => { state.p = p; stage.dataset.progress = p.toFixed(3); } });
  const onMove = (e) => { state.mx = e.clientX / innerWidth - 0.5; state.my = e.clientY / innerHeight - 0.5; };
  if (pointer) addEventListener('pointermove', onMove, { passive: true });

  return () => {
    state.disposed = true;
    cancelAnimationFrame(raf);
    ro.disconnect(); io.disconnect(); untrack();
    removeEventListener('pointermove', onMove);
    for (const m of Object.values(pieces)) { m.geometry.dispose(); m.material.dispose(); }
    material.dispose();
    disposeLights();
    renderer.dispose();
    renderer.domElement.remove();
    delete stage.dataset.state;
  };
}
