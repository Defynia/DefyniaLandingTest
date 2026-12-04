import * as THREE from 'three';
import { SVGLoader } from 'three/addons/loaders/SVGLoader.js';
import { MeshSurfaceSampler } from 'three/addons/math/MeshSurfaceSampler.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { animate } from 'animejs';
import { track } from '../scroll.js';
import { HERO } from '../hero.js';

const { clamp, lerp } = THREE.MathUtils;
const ss = (a, b, x) => THREE.MathUtils.smoothstep(x, a, b);
const outBack = (t) => 1 + 2.2 * (t - 1) ** 3 + 1.2 * (t - 1) ** 2;


const MARGIN = 0.07;
const SHIELD_S = 0.01;
const WORD_S = 0.0115;
const EXTRUDE = { depth: 0.42, bevelEnabled: true, bevelThickness: 0.05, bevelSize: 0.03, bevelSegments: 6, curveSegments: 1 };
const GROUPS = [
  { letters: ['d', 'e'], pieces: ['left'], share: 0.3 },
  { letters: ['f'], pieces: ['stem', 'arm'], share: 0.22 },
  { letters: ['y', 'n', 'i', 'a'], pieces: ['right'], share: 0.48 },
];
const PIECE_DIR = { left: [-1, 0.1], stem: [0, -1], arm: [1, 0.3], right: [1, -0.1] };
const PLACES = {
  desktop: [[0, 0, -0.02, 0.5, 0.3], [0.05, 0, -0.02, 0.53, 0.32], [0.4, 0, 0.1, 0.5, 0.5], [0.5, 0, 0.1, 0.5, 0.5], [0.56, 0.24, 0, 0.36, 0.6], [0.78, 0.24, 0, 0.36, 0.6], [0.86, 0, 0.17, 0.3, 0.32], [1, 0, 0.17, 0.3, 0.32]],
  mobile: [[0, 0, 0.02, 0.84, 0.2], [0.05, 0, 0.02, 0.88, 0.21], [0.4, 0, 0.12, 0.8, 0.4], [0.5, 0, 0.12, 0.8, 0.4], [0.56, 0, 0.25, 0.62, 0.28], [0.78, 0, 0.25, 0.62, 0.28], [0.86, 0, 0.2, 0.55, 0.26], [1, 0, 0.2, 0.55, 0.26]],
};

function place(keys, p) {
  if (p <= keys[0][0]) return keys[0].slice(1);
  for (let i = 1; i < keys.length; i++) {
    if (p <= keys[i][0]) {
      const a = keys[i - 1], b = keys[i], t = ss(0, 1, (p - a[0]) / (b[0] - a[0]));
      return [1, 2, 3, 4].map((j) => a[j] + (b[j] - a[j]) * t);
    }
  }
  return keys.at(-1).slice(1);
}

const NOISE = `
float dHash(vec3 p) { p = fract(p * 0.3183099 + 0.1); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
float dNoise(vec3 x) {
  vec3 i = floor(x); vec3 f = fract(x); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(mix(dHash(i), dHash(i + vec3(1, 0, 0)), f.x), mix(dHash(i + vec3(0, 1, 0)), dHash(i + vec3(1, 1, 0)), f.x), f.y),
             mix(mix(dHash(i + vec3(0, 0, 1)), dHash(i + vec3(1, 0, 1)), f.x), mix(dHash(i + vec3(0, 1, 1)), dHash(i + vec3(1, 1, 1)), f.x), f.y), f.z);
}`;

function dissolvable(mat, u) {
  mat.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, u);
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vDPos;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvDPos = position;');
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', `#include <common>\nvarying vec3 vDPos;\nuniform float uDissolve;\nuniform float uGlow;\nuniform vec3 uEdge;\n${NOISE}`)
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
float dn = dNoise(vDPos * 6.0) * 0.7 + dNoise(vDPos * 18.0) * 0.3;
float dc = uDissolve * 1.16 - 0.08;
if (dn < dc) discard;
float de = 1.0 - smoothstep(dc, dc + 0.07, dn);
totalEmissiveRadiance += uEdge * (de * step(0.001, uDissolve) * 2.5 + uGlow);`);
  };
  mat.customProgramCacheKey = () => 'defy-dissolve';
  return mat;
}

const PARTICLE_VS = `
uniform float uProgress;
uniform float uSize;
uniform float uScale;
attribute vec3 aFrom;
attribute vec3 aTo;
attribute float aDelay;
attribute float aSeed;
varying float vMid;
void main() {
  float t = smoothstep(aDelay, aDelay + 0.55, uProgress);
  float m = sin(t * 3.14159265);
  vec3 p = mix(aFrom, aTo, t);
  vec3 q = p * 0.85 + aSeed * 6.2831853;
  vec3 curl = vec3(sin(q.y * 1.7 + uProgress * 4.0) + cos(q.z * 2.3), sin(q.z * 1.3 + uProgress * 3.0) + cos(q.x * 1.9), sin(q.x * 1.1 + q.y * 0.7));
  p += curl * m * 0.32 + vec3(0.0, 0.0, m * (aSeed - 0.35) * 1.6);
  vec4 mv = modelViewMatrix * vec4(p, 1.0);
  gl_Position = projectionMatrix * mv;
  gl_PointSize = uSize * (0.6 + 0.8 * aSeed) * (1.0 + m * 0.6) * uScale / -mv.z;
  vMid = m;
}`;
const PARTICLE_FS = `
uniform vec3 uColor;
uniform vec3 uHot;
uniform float uAlpha;
varying float vMid;
void main() {
  float d = length(gl_PointCoord - 0.5);
  if (d > 0.5) discard;
  gl_FragColor = vec4(mix(uColor, uHot, vMid * 0.85), smoothstep(0.5, 0.12, d) * uAlpha);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;

function extrude(path, scale) {
  const shapes = path.toShapes().map((s) => {
    const flip = (pts) => pts.map((v) => new THREE.Vector2(v.x * scale, -v.y * scale));
    const shape = new THREE.Shape(flip(s.getPoints(24)));
    shape.holes = s.holes.map((h) => new THREE.Path(flip(h.getPoints(24))));
    return shape;
  });
  const geo = new THREE.ExtrudeGeometry(shapes, EXTRUDE);
  geo.computeBoundingBox();
  return geo;
}

function sampleSurface(meshes, n) {
  const geo = mergeGeometries(meshes.map((m) => {
    m.updateMatrix();
    const g = m.geometry.clone().applyMatrix4(m.matrix);
    g.clearGroups();
    return g;
  }));
  const sampler = new MeshSurfaceSampler(new THREE.Mesh(geo)).build();
  const out = new Float32Array(n * 3);
  const v = new THREE.Vector3();
  for (let i = 0; i < n; i++) { sampler.sample(v); v.toArray(out, i * 3); }
  geo.dispose();
  return out;
}

function spatialOrder(arr, n) {
  const idx = Array.from({ length: n }, (_, i) => i).sort((a, b) => arr[a * 3] - arr[b * 3]);
  const chunk = 48;
  for (let i = 0; i < n; i += chunk) {
    const part = idx.slice(i, i + chunk).sort((a, b) => arr[b * 3 + 1] - arr[a * 3 + 1]);
    idx.splice(i, part.length, ...part);
  }
  return idx;
}

function weakGPU(renderer) {
  const forced = location.search.match(/[?&]lite=([01])\b/);
  if (forced) return forced[1] === '1';
  const gl = renderer.getContext();
  const info = gl.getExtension('WEBGL_debug_renderer_info');
  const name = info ? gl.getParameter(info.UNMASKED_RENDERER_WEBGL) : '';
  return /SwiftShader|llvmpipe|Mali-[GT]?[0-7]\d\b|Adreno \(TM\) [1-5]\d\d|PowerVR/i.test(name) || (navigator.deviceMemory && navigator.deviceMemory <= 2);
}

function blobTexture() {
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const g = c.getContext('2d');
  const grd = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  grd.addColorStop(0, 'rgba(0,0,0,1)');
  grd.addColorStop(1, 'rgba(0,0,0,0)');
  g.fillStyle = grd;
  g.fillRect(0, 0, 128, 128);
  return new THREE.CanvasTexture(c);
}

export function mountShield(stage, { mobile, pointer }) {
  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' });
  } catch (err) {
    console.warn('[defynia] WebGL no disponible; se queda el SVG.', err);
    return () => {};
  }
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, mobile ? 1.75 : 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.domElement.className = 'shield-canvas';
  const lite = weakGPU(renderer);

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 100);
  let envRT = null;
  const key = new THREE.DirectionalLight(0xffffff, 1.5);
  key.position.set(3, 5, 6);
  const rim = new THREE.DirectionalLight(0xd9ccff, 1.4);
  rim.position.set(-5, 2, -4);
  scene.add(key, rim);

  const rig = new THREE.Group();
  scene.add(rig);
  const blobTex = blobTexture();
  const blob = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: blobTex, transparent: true, depthWrite: false, toneMapped: false }));
  blob.renderOrder = -1;
  scene.add(blob);

  const edge = new THREE.Color(0x8b5cf6);
  const faceBase = { color: 0x6610f2, metalness: 0.1, roughness: 0.5, clearcoat: 0.35, clearcoatRoughness: 0.3, envMapIntensity: 0.55 };
  const sideBase = { color: 0x4a12b8, metalness: 0.35, roughness: 0.26, clearcoat: 0.5, clearcoatRoughness: 0.15 };
  const materials = [];
  const makeMats = (u, transparent) => {
    const m = [
      dissolvable(new THREE.MeshPhysicalMaterial({ ...faceBase, transparent }), u),
      dissolvable(new THREE.MeshPhysicalMaterial({ ...sideBase, transparent }), u),
    ];
    materials.push(...m);
    return m;
  };
  const uniformsFor = () => ({ uDissolve: { value: 1 }, uGlow: { value: 0 }, uEdge: { value: edge } });

  const letters = {};
  const pieces = {};
  const box = { word: new THREE.Vector2(1, 1), shield: new THREE.Vector2(3.9, 3.86) };
  let points = null;
  const state = { intro: 0, p: 0, mx: 0, my: 0, smx: 0, smy: 0, visible: true, disposed: false };
  let raf = 0;
  const loader = new SVGLoader();
  const url = (f) => new URL(`../../assets/${f}`, import.meta.url).href;

  Promise.all([loader.loadAsync(url('wordmark.svg')), loader.loadAsync(url('logo-shield.svg'))]).then(async ([word, shield]) => {
    if (state.disposed) return;
    const build = (data, scale, target, transparent) => {
      const all = new THREE.Box3();
      const made = data.paths.map((path) => {
        const geo = extrude(path, scale);
        all.union(geo.boundingBox);
        return [path.userData.node.id, geo];
      });
      const center = all.getCenter(new THREE.Vector3());
      for (const [id, geo] of made) {
        const c = geo.boundingBox.getCenter(new THREE.Vector3());
        geo.translate(-c.x, -c.y, -c.z);
        const u = uniformsFor();
        const mesh = new THREE.Mesh(geo, makeMats(u, transparent));
        mesh.userData = { u, home: new THREE.Vector3(c.x - center.x, c.y - center.y, 0) };
        mesh.position.copy(mesh.userData.home);
        target[id] = mesh;
        rig.add(mesh);
      }
      return all.getSize(new THREE.Vector3());
    };
    const ws = build(word, WORD_S, letters, false);
    box.word.set(ws.x, ws.y);
    const shs = build(shield, SHIELD_S, pieces, true);
    box.shield.set(shs.x, shs.y);
    const xs = Object.values(letters).map((m) => m.userData.home.x);
    const [x0, x1] = [Math.min(...xs), Math.max(...xs)];
    for (const m of Object.values(letters)) m.userData.xn = (m.userData.home.x - x0) / (x1 - x0);
    for (const [id, m] of Object.entries(pieces)) m.userData.group = GROUPS.findIndex((g) => g.pieces.includes(id));
    for (const [id, m] of Object.entries(letters)) {
      const g = GROUPS.find((gr) => gr.letters.includes(id));
      m.userData.target = g.pieces.reduce((v, pid) => v.add(pieces[pid].userData.home), new THREE.Vector3()).divideScalar(g.pieces.length);
    }
    if (!lite) points = buildParticles();
    await new Promise((r) => setTimeout(r));
    if (state.disposed) return;
    const pmrem = new THREE.PMREMGenerator(renderer);
    envRT = pmrem.fromScene(new RoomEnvironment(), 0.04);
    pmrem.dispose();
    scene.environment = envRT.texture;
    await new Promise((r) => setTimeout(r));
    if (state.disposed) return;
    resize();
    paintTheme();
    return renderer.compileAsync(scene, camera).then(() => {
      if (state.disposed) return;
      stage.prepend(renderer.domElement);
      stage.dataset.state = 'ready';
      resize();
      animate(state, { intro: [0, 1], duration: 2200, ease: 'out(4)', delay: 200 });
      loop();
    });
  }).catch((err) => console.warn('[defynia] No se pudo cargar el wordmark o el escudo.', err));

  function buildParticles() {
    const total = mobile ? 14000 : 36000;
    const from = new Float32Array(total * 3), to = new Float32Array(total * 3);
    const delay = new Float32Array(total), seed = new Float32Array(total);
    const half = box.word.x / 2;
    let k = 0;
    GROUPS.forEach((g, gi) => {
      const n = gi === GROUPS.length - 1 ? total - k : Math.round(total * g.share);
      const a = sampleSurface(g.letters.map((id) => letters[id]), n);
      const b = sampleSurface(g.pieces.map((id) => pieces[id]), n);
      const ia = spatialOrder(a, n), ib = spatialOrder(b, n);
      for (let i = 0; i < n; i++, k++) {
        for (let j = 0; j < 3; j++) { from[k * 3 + j] = a[ia[i] * 3 + j]; to[k * 3 + j] = b[ib[i] * 3 + j]; }
        const xn = clamp((from[k * 3] + half) / (2 * half), 0, 1);
        delay[k] = Math.random() * 0.2 + xn * 0.25;
        seed[k] = Math.random();
      }
    });
    const geo = new THREE.BufferGeometry();
    const fromAttr = new THREE.BufferAttribute(from, 3);
    geo.setAttribute('position', fromAttr);
    geo.setAttribute('aFrom', fromAttr);
    geo.setAttribute('aTo', new THREE.BufferAttribute(to, 3));
    geo.setAttribute('aDelay', new THREE.BufferAttribute(delay, 1));
    geo.setAttribute('aSeed', new THREE.BufferAttribute(seed, 1));
    const mat = new THREE.ShaderMaterial({
      vertexShader: PARTICLE_VS, fragmentShader: PARTICLE_FS,
      uniforms: {
        uProgress: { value: 0 }, uSize: { value: mobile ? 0.05 : 0.034 }, uScale: { value: 1 }, uAlpha: { value: 0 },
        uColor: { value: new THREE.Color(0x6610f2) }, uHot: { value: new THREE.Color(0xa78bfa) },
      },
      transparent: true, depthWrite: false,
    });
    const pts = new THREE.Points(geo, mat);
    pts.frustumCulled = false;
    rig.add(pts);
    return pts;
  }

  const root = document.documentElement;
  const mq = matchMedia('(prefers-color-scheme: dark)');
  const isDark = () => root.dataset.theme === 'dark' || (!root.dataset.theme && mq.matches);
  function paintTheme() {
    const dark = isDark();
    renderer.toneMappingExposure = dark ? 1.2 : 1.0;
    scene.environmentIntensity = dark ? 0.7 : 0.42;
    blob.material.opacity = dark ? 0 : 0.14;
    if (points) {
      points.material.uniforms.uColor.value.set(dark ? 0x7c3aed : 0x6610f2);
      points.material.uniforms.uHot.value.set(dark ? 0xd8ccff : 0xa78bfa);
    }
  }

  const visible = { w: 1, h: 1 };
  const size = new THREE.Vector2();
  function pose(t) {
    const { p } = state;
    const m = ss(HERO.morph[0], HERO.morph[1], p);
    const [cx, cy, fw, fh] = place(mobile ? PLACES.mobile : PLACES.desktop, p);
    size.lerpVectors(box.word, box.shield, m);
    const s = Math.min((fw * visible.w) / size.x, (fh * visible.h) / size.y);
    const hw = (size.x * s) / 2, hh = (size.y * s) / 2;
    const limX = Math.max(0, visible.w * (0.5 - MARGIN) - hw), limY = Math.max(0, visible.h * (0.5 - MARGIN) - hh);
    const click = ss(0.37, 0.42, p);
    rig.position.set(clamp(cx * visible.w, -limX, limX), clamp(cy * visible.h, -limY, limY), 0);
    rig.scale.setScalar(s * (1 + 0.035 * Math.sin(click * Math.PI)));

    const sector = ss(0.48, 0.54, p) * (1 - ss(0.78, 0.84, p));
    state.smx += (state.mx - state.smx) * 0.06;
    state.smy += (state.my - state.smy) * 0.06;
    const flow = Math.sin(m * Math.PI);
    const sway = Math.sin(t * 0.0005) * 0.03;
    rig.rotation.set(state.smy * 0.08 + flow * 0.12, flow * 0.45 - sector * 0.3 + state.smx * 0.14 + sway, 0);

    const intro = state.intro;
    for (const mesh of Object.values(letters)) {
      const { u, home, xn } = mesh.userData;
      const li = ss(xn * 0.35, xn * 0.35 + 0.55, intro);
      const start = HERO.morph[0] + xn * 0.05;
      let out = ss(start, start + 0.07, p);
      mesh.position.copy(home);
      mesh.position.y += (1 - outBack(li)) * -0.5;
      mesh.scale.setScalar(1);
      if (lite) {
        const lt = ss(0.06 + xn * 0.06, 0.3 + xn * 0.04, p);
        mesh.position.lerp(mesh.userData.target, lt);
        mesh.scale.setScalar(lerp(1, 0.7, lt));
        out = ss(0.18, 0.32, p);
      }
      u.uDissolve.value = Math.max(1 - li, out);
      mesh.visible = u.uDissolve.value < 0.999;
    }

    const shieldOpacity = 1 - 0.55 * sector;
    Object.entries(pieces).forEach(([id, mesh], i) => {
      const { u, home } = mesh.userData;
      const a = (lite ? 0.24 : 0.29) + i * 0.012;
      const pc = ss(a, a + 0.08, p);
      const back = 1 - outBack(pc);
      const [dx, dy] = PIECE_DIR[id];
      mesh.position.set(home.x + dx * back * 0.35, home.y + dy * back * 0.35, 0);
      u.uDissolve.value = 1 - pc;
      u.uGlow.value = 0.55 * Math.sin(click * Math.PI);
      mesh.material[0].opacity = mesh.material[1].opacity = shieldOpacity;
      mesh.visible = pc > 0.001;
    });

    if (points) {
      const uni = points.material.uniforms;
      uni.uProgress.value = clamp((p - 0.06) / (0.38 - 0.06), 0, 1);
      uni.uAlpha.value = ss(0.05, 0.09, p) * (1 - ss(0.33, 0.39, p));
      points.visible = uni.uAlpha.value > 0.001;
    }

    blob.position.set(rig.position.x, rig.position.y - hh * 1.04, -0.5);
    blob.scale.set(hw * 2.1, hw * 0.28, 1);
    blob.visible = m > 0.95 || m < 0.05;
  }

  function loop(t = 0) {
    raf = 0;
    if (state.disposed || !state.visible) return;
    camera.position.z = state.dist * (1 + 0.1 * (1 - state.intro));
    pose(t);
    renderer.render(scene, camera);
    raf = requestAnimationFrame(loop);
  }

  function resize() {
    const { clientWidth: w, clientHeight: h } = stage;
    if (!w || !h) return;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    state.dist = 13;
    camera.position.set(0, 0, state.dist);
    camera.updateProjectionMatrix();
    visible.h = 2 * state.dist * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
    visible.w = visible.h * camera.aspect;
    if (points) points.material.uniforms.uScale.value = (h * renderer.getPixelRatio()) / (2 * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)));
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
  addEventListener('defy-theme', paintTheme);
  mq.addEventListener('change', paintTheme);

  return () => {
    state.disposed = true;
    cancelAnimationFrame(raf);
    ro.disconnect(); io.disconnect(); untrack();
    removeEventListener('pointermove', onMove);
    removeEventListener('defy-theme', paintTheme);
    mq.removeEventListener('change', paintTheme);
    for (const m of [...Object.values(letters), ...Object.values(pieces)]) m.geometry.dispose();
    materials.forEach((m) => m.dispose());
    if (points) { points.geometry.dispose(); points.material.dispose(); }
    blob.geometry.dispose(); blob.material.dispose(); blobTex.dispose();
    envRT?.dispose();
    renderer.dispose();
    renderer.domElement.remove();
    delete stage.dataset.state;
  };
}
