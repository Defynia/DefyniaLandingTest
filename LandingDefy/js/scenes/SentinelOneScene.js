// ESCENA 03 · SentinelOne — REPRESENTACIÓN CONCEPTUAL (SentinelOne es software, no hardware).
// Un endpoint genérico rodeado de capas de protección; al descomponerse aparecen los procesos
// monitorizados y una amenaza que queda aislada dentro de una celda.
import * as THREE from 'three';
import { M, box, part, panelTexture } from '../three/parts.js';

export default {
  id: 'sentinelone',
  kind: 'concept',
  build({ mobile }) {
    const root = new THREE.Group();
    const parts = [];
    const alu = M.metal('#8b93a5', 0.32);

    // Endpoint genérico: base y pantalla (no es un modelo comercial concreto)
    const base = new THREE.Group();
    base.add(box(1.8, 0.07, 1.2, alu, 0.03));
    const keys = box(1.5, 0.012, 0.55, M.paint('#1b1d24', 0.7), 0.004); keys.position.set(0, 0.04, -0.15); base.add(keys);
    const pad = box(0.5, 0.008, 0.3, M.paint('#757d8c', 0.5), 0.004); pad.position.set(0, 0.04, 0.35); base.add(pad);
    part(root, parts, base, { at: [0, -0.35, 0.1], offset: [0, -0.55, 0.35], order: 1, label: 'Endpoint', anchor: [0.8, 0.04, 0.5] });

    const ui = panelTexture(512, 320, (g, w, h) => {
      g.fillStyle = '#120a2b'; g.fillRect(0, 0, w, h);
      g.strokeStyle = '#7c3aed'; g.lineWidth = 3;
      g.beginPath(); for (let x = 0; x <= w; x += 16) g.lineTo(x, 200 - Math.sin(x / 40) * 40 - (x > 300 && x < 340 ? 70 : 0)); g.stroke();
      g.fillStyle = '#a78bfa'; g.fillRect(28, 40, 140, 10); g.fillStyle = '#4c3b8a'; g.fillRect(28, 64, 220, 8); g.fillRect(28, 82, 180, 8);
      g.fillStyle = '#f43f5e'; g.beginPath(); g.arc(320, 130, 9, 0, 7); g.fill();
    });
    const lid = new THREE.Group();
    lid.add(box(1.8, 1.15, 0.05, alu, 0.03));
    const screen = new THREE.Mesh(new THREE.PlaneGeometry(1.64, 1.0), new THREE.MeshStandardMaterial({ map: ui, emissive: '#ffffff', emissiveMap: ui, emissiveIntensity: 0.9 }));
    screen.position.z = 0.027; lid.add(screen);
    lid.rotation.x = -0.22;
    part(root, parts, lid, { at: [0, 0.22, -0.48], offset: [0, 0.35, -0.55], rotate: [-0.25, 0, 0], order: 1 });

    // Capas de protección: tres envolventes que se expanden al descomponerse
    [['#a78bfa', 'Prevención'], ['#7c3aed', 'Detección conductual'], ['#a78bfa', 'Respuesta autónoma']].forEach(([c, label], i) => {
      const shell = new THREE.Mesh(new THREE.IcosahedronGeometry(1.35 + i * 0.18, mobile ? 1 : 2), M.wire(c, 0.28 - i * 0.05));
      part(root, parts, shell, { at: [0, 0.05, 0], offset: [0, 0.25 + i * 0.25, 0], rotate: [0, 0.6 + i * 0.3, 0.15], scale: 1.18 + i * 0.12, order: 0, label, anchor: [-(1.35 + i * 0.18) * 0.7, 0.4 - i * 0.25, 0.5] });
    });

    // Procesos monitorizados: nodos en órbita que se abren hacia fuera
    const nodes = [];
    for (let i = 0; i < 7; i++) {
      const a = (i / 7) * Math.PI * 2;
      const n = new THREE.Mesh(new THREE.SphereGeometry(0.07, 20, 12), M.glow(i === 2 ? '#a78bfa' : '#34d399', 1.4));
      part(root, parts, n, { at: [Math.cos(a) * 0.95, 0.15 + (i % 2) * 0.25, Math.sin(a) * 0.95], offset: [Math.cos(a) * 0.9, 0.4 + (i % 3) * 0.2, Math.sin(a) * 0.9], order: 2, label: i === 5 ? 'Procesos monitorizados' : null });
      nodes.push(n);
    }

    // Amenaza aislada: núcleo rojo + celda de aislamiento
    const threat = new THREE.Mesh(new THREE.OctahedronGeometry(0.13, 0), M.glow('#f43f5e', 2));
    part(root, parts, threat, { at: [0.25, 0.05, 0.25], offset: [1.45, 0.75, 0.55], rotate: [1.5, 2, 0], order: 3, label: 'Amenaza aislada' });
    const cell = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.5, 0.5), M.wire('#f43f5e', 0.7));
    part(root, parts, cell, { at: [0.25, 0.05, 0.25], offset: [1.45, 0.75, 0.55], rotate: [0.4, 0.8, 0], order: 3 });

    // Enlaces endpoint → procesos (se recalculan en update)
    const linkGeo = new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(new Float32Array(nodes.length * 6), 3));
    const links = new THREE.LineSegments(linkGeo, M.line('#7c3aed', 0.55));
    root.add(links);

    return { root, parts, radius: 1.7, floorY: -0.45, extra: { nodes, links, cell, base } };
  },
  update(p, model) {
    const { nodes, links, cell } = model.extra;
    const pos = links.geometry.attributes.position;
    nodes.forEach((n, i) => {
      pos.setXYZ(i * 2, 0, -0.2, 0);
      pos.setXYZ(i * 2 + 1, n.position.x, n.position.y, n.position.z);
    });
    pos.needsUpdate = true;
    // La celda se cierra (escala) sobre la amenaza durante la vista técnica.
    const k = THREE.MathUtils.smoothstep(p, 0.48, 0.62) * (1 - THREE.MathUtils.smoothstep(p, 0.78, 0.86));
    cell.scale.setScalar(1.8 - k * 0.8);
    cell.material.opacity = 0.15 + k * 0.6;
  },
};
