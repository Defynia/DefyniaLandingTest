// Utilidades de construcción para los modelos procedurales (piezas independientes).
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

export const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);

const cache = new Map();
/** Materiales compartidos por clave: menos programas de shader y menos memoria. */
export function mat(key, make) {
  if (!cache.has(key)) cache.set(key, make());
  return cache.get(key);
}
export function disposeMaterials() {
  cache.forEach((m) => { m.map?.dispose(); m.dispose(); });
  cache.clear();
}

export const M = {
  metal: (color, rough = 0.38) => mat(`metal${color}${rough}`, () => new THREE.MeshStandardMaterial({ color, metalness: 0.85, roughness: rough })),
  paint: (color, rough = 0.5) => mat(`paint${color}${rough}`, () => new THREE.MeshStandardMaterial({ color, metalness: 0.25, roughness: rough })),
  plastic: (color, rough = 0.42) => mat(`plastic${color}${rough}`, () => new THREE.MeshPhysicalMaterial({ color, metalness: 0, roughness: rough, clearcoat: 0.35, clearcoatRoughness: 0.4 })),
  pcb: () => mat('pcb', () => new THREE.MeshStandardMaterial({ color: '#0f5a46', metalness: 0.2, roughness: 0.55 })),
  glow: (color, intensity = 2) => mat(`glow${color}${intensity}`, () => new THREE.MeshStandardMaterial({ color, emissive: color, emissiveIntensity: intensity, roughness: 0.3 })),
  glass: (color, opacity = 0.28) => mat(`glass${color}${opacity}`, () => new THREE.MeshPhysicalMaterial({ color, metalness: 0, roughness: 0.08, transmission: 0.6, transparent: true, opacity, thickness: 0.4, side: THREE.DoubleSide, depthWrite: false })),
  wire: (color, opacity = 0.55) => mat(`wire${color}${opacity}`, () => new THREE.MeshBasicMaterial({ color, wireframe: true, transparent: true, opacity, depthWrite: false })),
  line: (color, opacity = 0.7) => mat(`line${color}${opacity}`, () => new THREE.LineBasicMaterial({ color, transparent: true, opacity })),
};

export function box(w, h, d, material, r = 0.02, segments = 2) {
  const mesh = new THREE.Mesh(r > 0 ? new RoundedBoxGeometry(w, h, d, segments, r) : new THREE.BoxGeometry(w, h, d), material);
  mesh.castShadow = mesh.receiveShadow = true;
  return mesh;
}
export function cyl(rt, rb, h, material, seg = 48) {
  const mesh = new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, seg), material);
  mesh.castShadow = mesh.receiveShadow = true;
  return mesh;
}

/** Contorno de rectángulo con esquinas redondeadas (centrado), con agujero opcional del mismo tipo. */
export function roundedRectShape(w, d, r, hole = null) {
  const s = new THREE.Shape();
  const trace = (path, w2, d2, r2) => {
    const x = -w2 / 2, y = -d2 / 2;
    path.moveTo(x + r2, y);
    path.lineTo(x + w2 - r2, y); path.absarc(x + w2 - r2, y + r2, r2, -Math.PI / 2, 0, false);
    path.lineTo(x + w2, y + d2 - r2); path.absarc(x + w2 - r2, y + d2 - r2, r2, 0, Math.PI / 2, false);
    path.lineTo(x + r2, y + d2); path.absarc(x + r2, y + d2 - r2, r2, Math.PI / 2, Math.PI, false);
    path.lineTo(x, y + r2); path.absarc(x + r2, y + r2, r2, Math.PI, Math.PI * 1.5, false);
  };
  trace(s, w, d, r);
  if (hole) { const h = new THREE.Path(); trace(h, ...hole); s.holes.push(h); }
  return s;
}

/**
 * Losa horizontal (plano XZ) con planta de esquinas redondeadas y canto biselado suave.
 * w × d es la huella final (el bisel ya está descontado); h es la altura total; queda centrada en Y.
 * dome: abombado de la cara superior (en unidades) · hole: [w, d, r] para piezas huecas (marcos, bandejas).
 */
export function slab(w, d, h, r, material, { bevel = 0, segments = 4, curve = 10, dome = 0, hole = null } = {}) {
  const b = Math.min(bevel, h / 2 - 0.001);
  const shape = roundedRectShape(w - 2 * b, d - 2 * b, Math.max(0.001, r - b), hole);
  const g = new THREE.ExtrudeGeometry(shape, { depth: h - 2 * b, bevelEnabled: b > 0, bevelThickness: b, bevelSize: b, bevelSegments: segments, curveSegments: curve });
  g.rotateX(-Math.PI / 2);
  g.translate(0, -(h - 2 * b) / 2, 0);
  if (dome) {
    const pos = g.attributes.position, half = Math.max(w, d) / 2;
    for (let i = 0; i < pos.count; i++) {
      const y = pos.getY(i);
      if (y <= 0) continue;
      const k = Math.min(1, Math.hypot(pos.getX(i), pos.getZ(i)) / half);
      pos.setY(i, y + dome * (1 - k * k) * (y / (h / 2)));
    }
  }
  g.computeVertexNormals();
  const mesh = new THREE.Mesh(g, material);
  mesh.castShadow = mesh.receiveShadow = true;
  return mesh;
}

/** Muchas copias de una misma geometría en una sola llamada de dibujo. t = [x, y, z, rx, ry, rz, sx, sy, sz]. */
export function instances(geometry, material, transforms) {
  const mesh = new THREE.InstancedMesh(geometry, material, transforms.length);
  const o = new THREE.Object3D();
  transforms.forEach(([x, y, z, rx = 0, ry = 0, rz = 0, sx = 1, sy = 1, sz = 1], i) => {
    o.position.set(x, y, z); o.rotation.set(rx, ry, rz); o.scale.set(sx, sy, sz);
    o.updateMatrix(); mesh.setMatrixAt(i, o.matrix);
  });
  mesh.castShadow = mesh.receiveShadow = true;
  return mesh;
}

/** Plano con textura de canvas (serigrafía, caras de conectores). Mira hacia +Z salvo que se rote. */
export function decal(w, h, texture, { rough = 0.6, metal = 0.1, transparent = false } = {}) {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ map: texture, roughness: rough, metalness: metal, transparent, polygonOffset: true, polygonOffsetFactor: -2 }));
  m.receiveShadow = true;
  return m;
}

/** Rectángulo redondeado en un contexto 2D (para serigrafías). */
export function rr(g, x, y, w, h, r) {
  g.beginPath(); g.roundRect(x, y, w, h, r); g.fill();
}

/** Textura de serigrafía dibujada en canvas (rótulos de panel, sin logotipos de terceros). */
export function panelTexture(width, height, draw) {
  const c = document.createElement('canvas');
  c.width = width; c.height = height;
  draw(c.getContext('2d'), width, height);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

/**
 * Registra una pieza para la vista explosionada.
 * offset: desplazamiento en el estado explosionado · rotate: rotación añadida (rad)
 * order: orden de separación (0 = primero) · label: etiqueta técnica (opcional)
 */
export function part(root, parts, object, { at = [0, 0, 0], offset = [0, 0, 0], rotate = [0, 0, 0], scale = 1, order = 0, label = null, anchor = [0, 0, 0] } = {}) {
  object.position.set(...at);
  root.add(object);
  parts.push({ object, offset: V(...offset), rotate: V(...rotate), scale, order, label, anchor: V(...anchor) });
  return object;
}
