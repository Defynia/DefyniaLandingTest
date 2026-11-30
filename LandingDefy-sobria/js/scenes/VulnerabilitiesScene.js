// ESCENA 05 · Gestión de vulnerabilidades — REPRESENTACIÓN CONCEPTUAL.
// Infraestructura sobre una plataforma; la superficie de ataque se levanta, los activos se separan
// y aparecen los puntos de riesgo por severidad (Crítica, Alta, Media, Baja).
import * as THREE from 'three';
import { M, box, part, panelTexture } from '../three/parts.js';

export default {
  id: 'vulnerabilities',
  kind: 'concept',
  camera: [
    { p: 0, az: -35, el: 28, dist: 1.0, y: 0 },
    { p: 0.12, az: -35, el: 28, dist: 1.0, y: 0 },
    { p: 0.3, az: 30, el: 36, dist: 0.95, y: 0 },
    { p: 0.6, az: 12, el: 42, dist: 1.35, y: 0.1 },
    { p: 0.75, az: -10, el: 38, dist: 1.3, y: 0.1 },
    { p: 0.92, az: -32, el: 28, dist: 1.0, y: 0 },
    { p: 1, az: -46, el: 22, dist: 1.08, y: 0 },
  ],
  build({ mobile }) {
    const root = new THREE.Group();
    const parts = [];

    // Plataforma con retícula
    const grid = panelTexture(512, 512, (g, w) => {
      g.fillStyle = '#140a30'; g.fillRect(0, 0, w, w);
      g.strokeStyle = 'rgba(167,139,250,.35)'; g.lineWidth = 2;
      for (let i = 0; i <= w; i += 32) { g.beginPath(); g.moveTo(i, 0); g.lineTo(i, w); g.moveTo(0, i); g.lineTo(w, i); g.stroke(); }
    });
    const platform = box(3, 0.12, 3, new THREE.MeshStandardMaterial({ map: grid, metalness: 0.3, roughness: 0.6 }), 0.03);
    part(root, parts, platform, { at: [0, -0.06, 0], offset: [0, -0.55, 0], order: 1, label: 'Infraestructura', anchor: [1.3, 0.06, 1.3] });

    // Activos: bloques tipo servidor de distintas alturas
    const assets = [[-0.8, -0.7, 0.9], [0.1, -0.8, 0.6], [0.85, -0.55, 1.2], [-0.75, 0.35, 0.5], [0.15, 0.25, 1.0], [0.9, 0.6, 0.7]];
    const tops = [];
    assets.forEach(([x, z, h], i) => {
      const g = new THREE.Group();
      g.add(box(0.55, h, 0.55, M.paint(i % 2 ? '#2a2f3b' : '#232733', 0.45), 0.03));
      for (let k = 0; k < Math.floor(h / 0.18); k++) {
        const strip = box(0.4, 0.02, 0.01, M.glow(k % 3 ? '#a78bfa' : '#7c3aed', 0.9), 0); strip.position.set(0, -h / 2 + 0.12 + k * 0.18, 0.28); g.add(strip);
      }
      part(root, parts, g, { at: [x, h / 2, z], offset: [x * 0.7, 0.2 + (i % 3) * 0.15, z * 0.7], order: 2, label: i === 4 ? 'Activos expuestos' : null, anchor: [0, h / 2, 0] });
      tops.push([x, h, z]);
    });

    // Superficie de ataque: cúpula alámbrica que se levanta
    const dome = new THREE.Mesh(new THREE.SphereGeometry(2.0, mobile ? 18 : 28, 12, 0, Math.PI * 2, 0, Math.PI / 2), M.wire('#a78bfa', 0.22));
    part(root, parts, dome, { at: [0, 0, 0], offset: [0, 0.95, 0], scale: 1.08, rotate: [0, 0.8, 0], order: 0, label: 'Superficie de ataque', anchor: [-1.2, 1.4, 0.6] });

    // Capas de protección: anillos
    [0.35, 0.75].forEach((y, i) => {
      const ring = new THREE.Mesh(new THREE.TorusGeometry(1.75 + i * 0.15, 0.02, 8, 96), M.glow('#a78bfa', 0.8));
      ring.rotation.x = Math.PI / 2;
      part(root, parts, ring, { at: [0, y, 0], offset: [0, -0.5 + i * 1.3, 0], scale: 1.1, order: 1, label: i ? 'Capas de protección' : null, anchor: [1.8, 0, 0] });
    });

    // Puntos de riesgo por severidad (sobre los activos)
    [['#f43f5e', 'Crítica', 2], ['#f59e0b', 'Alta', 4], ['#a78bfa', 'Media', 0], ['#5eead4', 'Baja', 5]].forEach(([c, label, a]) => {
      const [x, h, z] = tops[a];
      const pt = new THREE.Mesh(new THREE.IcosahedronGeometry(0.09, 1), M.glow(c, 2.2));
      part(root, parts, pt, { at: [x, h + 0.08, z], offset: [x * 0.7, 0.9, z * 0.7], scale: 1.9, order: 3, label });
    });

    return { root, parts, radius: 1.85, floorY: -0.12 };
  },
};
