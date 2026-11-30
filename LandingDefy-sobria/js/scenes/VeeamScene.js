// ESCENA 04 · Veeam — REPRESENTACIÓN CONCEPTUAL de una arquitectura de respaldo y recuperación.
// Veeam es software: los servidores y el almacenamiento son genéricos, no hardware de Veeam.
import * as THREE from 'three';
import { M, box, cyl, part } from '../three/parts.js';

export default {
  id: 'veeam',
  kind: 'concept',
  camera: [
    { p: 0, az: 30, el: 16, dist: 1.0, y: 0 },
    { p: 0.12, az: 30, el: 16, dist: 1.0, y: 0 },
    { p: 0.3, az: -30, el: 22, dist: 0.95, y: 0 },
    { p: 0.6, az: -12, el: 28, dist: 1.45, y: 0.12 },
    { p: 0.75, az: 10, el: 24, dist: 1.4, y: 0.12 },
    { p: 0.92, az: 28, el: 16, dist: 1.0, y: 0 },
    { p: 1, az: 42, el: 10, dist: 1.08, y: 0 },
  ],
  build({ mobile }) {
    const root = new THREE.Group();
    const parts = [];
    const chassis = M.paint('#22252d', 0.4);

    // Servidor de producción (1U genérico)
    const server = new THREE.Group();
    server.add(box(2.2, 0.22, 1.2, chassis, 0.02));
    for (let i = 0; i < 4; i++) {
      const bay = box(0.32, 0.12, 0.02, M.metal('#7d8798', 0.35), 0.005); bay.position.set(-0.85 + i * 0.36, 0, 0.6); server.add(bay);
    }
    const sLed = box(0.04, 0.02, 0.01, M.glow('#34d399', 2), 0); sLed.position.set(0.95, 0.04, 0.61); server.add(sLed);
    part(root, parts, server, { at: [0, 0.48, 0], offset: [0, 1.05, -0.35], rotate: [0, -0.25, 0], order: 0, label: 'Servidor de producción', anchor: [0.9, 0.11, 0.4] });

    // Repositorio de respaldo (almacenamiento genérico con bahías)
    const repo = new THREE.Group();
    repo.add(box(2.2, 0.62, 1.2, chassis, 0.03));
    for (let r = 0; r < 2; r++) for (let c = 0; c < 6; c++) {
      const d = box(0.3, 0.2, 0.03, M.metal('#9aa3b2', 0.3), 0.006); d.position.set(-0.85 + c * 0.34, 0.13 - r * 0.25, 0.6); repo.add(d);
      const l = box(0.03, 0.02, 0.01, M.glow(c === 5 && r ? '#f59e0b' : '#a78bfa', 1.6), 0); l.position.set(-0.75 + c * 0.34, 0.2 - r * 0.25, 0.62); repo.add(l);
    }
    part(root, parts, repo, { at: [0, 0, 0], offset: [0, -0.35, 0], order: 1, label: 'Repositorio de respaldo', anchor: [-0.9, 0.2, 0.62] });

    // Envolvente de inmutabilidad + candado
    const vault = new THREE.Mesh(new THREE.BoxGeometry(2.45, 1.25, 1.45), M.glass('#34d399', 0.12));
    part(root, parts, vault, { at: [0, 0.12, 0], offset: [0, -0.2, 0], scale: 1.12, order: 0 });
    const lock = new THREE.Group();
    lock.add(box(0.34, 0.28, 0.12, M.metal('#34d399', 0.28), 0.04));
    const shackle = new THREE.Mesh(new THREE.TorusGeometry(0.11, 0.03, 12, 24, Math.PI), M.metal('#c7cfd9', 0.25)); shackle.position.y = 0.14; lock.add(shackle);
    part(root, parts, lock, { at: [0.9, 0.2, 0.8], offset: [0.35, 1.25, 0.6], rotate: [0, -0.6, 0], order: 3, label: 'Copia inmutable', anchor: [0, 0.2, 0] });

    // Volúmenes / copias (regla 3-2-1): salen hacia tres ubicaciones
    [['Copia 1 · local', [-1.55, 0.35, 0.9]], ['Copia 2 · otro medio', [0, 0.95, 1.35]], ['Copia 3 · fuera de sitio', [1.6, 0.35, 0.9]]].forEach(([label, off], i) => {
      const vol = new THREE.Group();
      for (let k = 0; k < 3; k++) {
        const disc = cyl(0.3, 0.3, 0.07, M.metal(i === 2 ? '#a78bfa' : '#a8b1bf', 0.28), mobile ? 32 : 48); disc.position.y = k * 0.085; vol.add(disc);
      }
      part(root, parts, vol, { at: [-0.6 + i * 0.6, -0.05, -0.15], offset: off, rotate: [0, 0, (i - 1) * 0.25], order: 2, label, anchor: [0, 0.22, 0] });
    });

    // Recuperación: arco que se abre y gira al restaurar
    const arc = new THREE.Mesh(new THREE.TorusGeometry(1.5, 0.025, 10, 96, Math.PI * 1.5), M.glow('#34d399', 1.2));
    arc.rotation.x = Math.PI / 2;
    part(root, parts, arc, { at: [0, -0.28, 0], offset: [0, 0.2, 0], rotate: [0, 0, 1.6], scale: 1.15, order: 3, label: 'Restauración probada', anchor: [1.5, 0, 0] });

    return { root, parts, radius: 1.65, floorY: -0.33 };
  },
};
