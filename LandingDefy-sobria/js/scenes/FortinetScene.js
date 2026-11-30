// ESCENA 01 · Fortinet — firewall de escritorio sin ventilador, formato y proporciones de la serie FortiGate 60F
// (216 × 38,5 × 160 mm, carcasa blanca con paneles frontal y trasero oscuros).
// Mientras no exista un GLB oficial (assets/models/manifest.json → "fortinet") se usa este modelo procedural:
// reproduce el formato y la distribución de puertos de la serie, pero NO lleva logotipos ni marcas de Fortinet
// y su interior es ilustrativo (así se etiqueta).
//
// Orientación: +Z = panel de puertos (en el equipo real es la cara trasera), −Z = panel de indicadores LED.
// Regla de esta escena: la serigrafía se dibuja con las MISMAS coordenadas que los conectores (una sola fuente de verdad),
// así ningún rótulo puede quedar encimado o desfasado respecto a su puerto.
import * as THREE from 'three';
import { M, box, cyl, slab, instances, decal, rr, part, panelTexture } from '../three/parts.js';

const W = 2.6, H = 0.46, D = 1.93;          // escala 1 u ≈ 83 mm
const WALL = 0.05, PLATE = 0.05;
const IN_H = H - 2 * PLATE;                  // alto interior (entre bandeja y tapa)
const BEZEL_W = W - 2 * WALL, BEZEL_T = 0.03;
const FACE_Z = D / 2 - 0.015;                // plano exterior de los paneles (ligeramente remetidos)

// Conectores del panel de puertos, de izquierda a derecha vistos de frente. Números = separación extra.
const PITCH = 0.172, JACK_W = 0.155, JACK_H = 0.128, PORT_Y = -0.035;
const LAYOUT = [
  { type: 'usb', label: 'USB', w: 0.14 }, 0.07,
  { type: 'rj', label: 'CONSOLE' }, 0.08,
  { type: 'rj', label: 'WAN1' }, { type: 'rj', label: 'WAN2' }, 0.05,
  { type: 'rj', label: 'DMZ' }, 0.05,
  { type: 'rj', label: 'A' }, { type: 'rj', label: 'B' }, 0.05,
  ...['1', '2', '3', '4', '5'].map((label) => ({ type: 'rj', label })),
];
function portPositions() {
  let x = 0;
  const out = [];
  for (const it of LAYOUT) {
    if (typeof it === 'number') { x += it; continue; }
    const w = it.w ?? PITCH;
    out.push({ ...it, x: x + w / 2 });
    x += w;
  }
  return out.map((p) => ({ ...p, x: p.x - x / 2 })); // centrado en el panel
}

// Indicadores del panel LED (coordenadas locales del panel, vistas de frente).
const LEDS = [
  { label: 'PWR', x: -0.98, on: '#34d399' }, { label: 'STATUS', x: -0.8, on: '#34d399' }, { label: 'HA', x: -0.62 },
  ...[['WAN1', '#34d399'], ['WAN2'], ['DMZ'], ['A', '#34d399'], ['B'], ['1', '#34d399'], ['2', '#34d399'], ['3', '#f59e0b'], ['4'], ['5']]
    .map(([label, on], i) => ({ label, on, x: -0.12 + i * 0.13 })),
];

// Pseudoaleatorio determinista: la placa siempre se ve igual.
const rand = (seed) => () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;

const K = 2048 / BEZEL_W;                     // px de textura por unidad de escena
const px = (x) => (x + BEZEL_W / 2) * K;
const py = (y) => (IN_H / 2 - y) * K;
const SILK = '600 30px Arial, Helvetica, sans-serif';

function portPanelTexture(ports) {
  return panelTexture(2048, Math.round(IN_H * K), (g, w, h) => {
    const grd = g.createLinearGradient(0, 0, 0, h);
    grd.addColorStop(0, '#2b2d33'); grd.addColorStop(1, '#212328');
    g.fillStyle = grd; g.fillRect(0, 0, w, h);
    g.font = SILK; g.textAlign = 'center'; g.textBaseline = 'alphabetic';
    for (const p of ports) {
      const pw = (p.type === 'usb' ? 0.13 : JACK_W) + 0.012, ph = (p.type === 'usb' ? 0.062 : JACK_H) + 0.012;
      g.fillStyle = '#07080a';
      rr(g, px(p.x - pw / 2), py(PORT_Y + ph / 2), pw * K, ph * K, 6);
      g.fillStyle = '#c9ced8';
      // El rótulo se encoge si no cabe en el ancho del conector: nunca invade al vecino.
      const max = (p.w ?? PITCH) * K - 10;
      const tw = g.measureText(p.label).width;
      g.save(); g.translate(px(p.x), py(PORT_Y + JACK_H / 2 + 0.03)); if (tw > max) g.scale(max / tw, 1);
      g.fillText(p.label, 0, 0); g.restore();
    }
    // Marca de grupo LAN bajo los puertos 1–5
    const lan = ports.filter((p) => /^[1-5]$/.test(p.label));
    const y = py(PORT_Y - JACK_H / 2 - 0.03);
    g.strokeStyle = '#8d93a0'; g.lineWidth = 2;
    g.beginPath(); g.moveTo(px(lan[0].x - JACK_W / 2), y); g.lineTo(px(lan.at(-1).x + JACK_W / 2), y); g.stroke();
    g.fillStyle = '#8d93a0'; g.font = '600 24px Arial, Helvetica, sans-serif';
    g.fillText('LAN', px((lan[0].x + lan.at(-1).x) / 2), y + 30);
  });
}

function ledPanelTexture() {
  return panelTexture(2048, Math.round(IN_H * K), (g, w, h) => {
    const grd = g.createLinearGradient(0, 0, 0, h);
    grd.addColorStop(0, '#2b2d33'); grd.addColorStop(1, '#212328');
    g.fillStyle = grd; g.fillRect(0, 0, w, h);
    g.textAlign = 'center';
    for (const l of LEDS) {
      g.fillStyle = '#07080a'; rr(g, px(l.x - 0.032), py(0.035), 0.064 * K, 0.034 * K, 5);
      g.fillStyle = '#c9ced8'; g.font = '600 26px Arial, Helvetica, sans-serif';
      g.fillText(l.label, px(l.x), py(-0.045));
    }
    g.fillStyle = '#8d93a0'; g.font = '600 22px Arial, Helvetica, sans-serif';
    g.fillText('LINK / ACT', px((LEDS[3].x + LEDS.at(-1).x) / 2), py(0.085));
  });
}

/** Cara frontal de un RJ45: aro metálico, cavidad, 8 contactos dorados y muesca de la pestaña. */
function jackFaceTexture() {
  return panelTexture(256, 212, (g, w, h) => {
    g.fillStyle = '#7d838d'; g.fillRect(0, 0, w, h);
    g.fillStyle = '#060607'; rr(g, 14, 14, w - 28, h - 28, 6);
    g.fillStyle = '#0d0e10'; g.fillRect(w * 0.36, h - 52, w * 0.28, 38);       // muesca de la pestaña
    g.fillStyle = '#c9a54a';
    for (let i = 0; i < 8; i++) g.fillRect(40 + i * 23, 24, 9, 46);             // contactos
  });
}
function usbFaceTexture() {
  return panelTexture(256, 122, (g, w, h) => {
    g.fillStyle = '#9aa0aa'; g.fillRect(0, 0, w, h);
    g.fillStyle = '#060607'; rr(g, 10, 10, w - 20, h - 20, 4);
    g.fillStyle = '#1f5fd6'; g.fillRect(30, 30, w - 60, 26);                    // lengüeta USB 3.0
  });
}

export default {
  id: 'fortinet',
  kind: 'hardware',
  build({ mobile }) {
    const root = new THREE.Group();
    const parts = [];
    const white = M.plastic('#eceef1', 0.4);
    const whiteSoft = M.plastic('#dfe2e7', 0.55);
    const bezelMat = M.paint('#24262b', 0.6);
    const dark = M.paint('#141518', 0.7);
    const ports = portPositions();

    // ── Cubierta superior: tapa + laterales con rejillas (una sola pieza, como en el equipo real)
    const cover = new THREE.Group();
    const lid = slab(W, D, PLATE, 0.03, white, { bevel: 0.02, segments: mobile ? 2 : 4 }); lid.position.y = IN_H / 2 + PLATE / 2; cover.add(lid);
    for (const s of [-1, 1]) {
      const wall = box(WALL, IN_H + 0.004, D - 0.004, white, 0.012, mobile ? 1 : 2); wall.position.x = s * (W / 2 - WALL / 2); cover.add(wall);
    }
    const ventGeo = new THREE.BoxGeometry(0.006, 0.09, 0.026);
    const vents = [];
    for (const s of [-1, 1]) for (const y of [0.065, -0.06]) for (let i = 0; i < 18; i++) vents.push([s * (W / 2 + 0.001), y, -0.68 + i * 0.08]);
    cover.add(instances(ventGeo, M.paint('#2a2c31', 0.8), vents));
    // Entrada de 12 V CC y botón de reinicio (lateral izquierdo), ranura de seguridad (lateral derecho)
    const dcRing = cyl(0.05, 0.05, 0.012, dark, 24); dcRing.rotation.z = Math.PI / 2; dcRing.position.set(-W / 2 - 0.002, -0.02, -0.55); cover.add(dcRing);
    const dcPin = cyl(0.014, 0.014, 0.016, M.metal('#c9ced6', 0.3), 12); dcPin.rotation.z = Math.PI / 2; dcPin.position.set(-W / 2 - 0.004, -0.02, -0.55); cover.add(dcPin);
    const reset = cyl(0.01, 0.01, 0.01, dark, 10); reset.rotation.z = Math.PI / 2; reset.position.set(-W / 2 - 0.002, -0.02, -0.38); cover.add(reset);
    const lock = box(0.006, 0.04, 0.075, dark, 0.004); lock.position.set(W / 2 + 0.001, -0.02, -0.62); cover.add(lock);
    part(root, parts, cover, { offset: [0, 1.6, -0.12], rotate: [-0.07, 0, 0.025], order: 0, label: 'Cubierta superior', anchor: [-0.7, H / 2, -0.4] });

    // ── Chasis inferior: bandeja con patas de goma
    const tray = new THREE.Group();
    const floor = slab(W - 0.012, D - 0.012, PLATE, 0.03, whiteSoft, { bevel: 0.012, segments: 2 }); floor.position.y = -IN_H / 2 - PLATE / 2; tray.add(floor);
    const footGeo = new THREE.CylinderGeometry(0.075, 0.085, 0.03, 20);
    tray.add(instances(footGeo, M.plastic('#2a2b30', 0.85), [[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([x, z]) => [x * (W / 2 - 0.22), -H / 2 - 0.012, z * (D / 2 - 0.22)])));
    part(root, parts, tray, { offset: [0, -0.75, 0], order: 0, label: 'Chasis inferior', anchor: [W / 2 - 0.2, -H / 2, D / 2 - 0.3] });

    // ── Panel de puertos (+Z): placa oscura con serigrafía calculada desde los conectores
    const portBezel = new THREE.Group();
    portBezel.add(box(BEZEL_W, IN_H, BEZEL_T, bezelMat, 0.004));
    const portDecal = decal(BEZEL_W, IN_H, portPanelTexture(ports)); portDecal.position.z = BEZEL_T / 2 + 0.0005; portBezel.add(portDecal);
    part(root, parts, portBezel, { at: [0, 0, FACE_Z - BEZEL_T / 2], offset: [0, 0, 0.95], order: 1, label: 'Panel de puertos: WAN, DMZ y LAN', anchor: [0.55, 0.08, BEZEL_T / 2] });

    // ── Panel de indicadores (−Z): LEDs en tubos de luz, alineados con su rótulo
    const ledBezel = new THREE.Group();
    ledBezel.add(box(BEZEL_W, IN_H, BEZEL_T, bezelMat, 0.004));
    const ledDecal = decal(BEZEL_W, IN_H, ledPanelTexture()); ledDecal.position.z = BEZEL_T / 2 + 0.0005; ledBezel.add(ledDecal);
    for (const l of LEDS) {
      const pipe = box(0.052, 0.022, 0.012, l.on ? M.glow(l.on, 2.4) : M.paint('#3a3d44', 0.35), 0.004);
      pipe.position.set(l.x, 0.018, BEZEL_T / 2 + 0.004); pipe.castShadow = false; ledBezel.add(pipe);
    }
    ledBezel.rotation.y = Math.PI;
    part(root, parts, ledBezel, { at: [0, 0, -FACE_Z + BEZEL_T / 2], offset: [0, 0.12, -1.1], order: 1, label: 'Indicadores de estado y enlace', anchor: [-0.95, 0.04, BEZEL_T / 2] });

    // ── Placa base con conectores, magnéticos y componentes (ilustrativa)
    const board = new THREE.Group();
    const BOARD_Y = -0.12;
    board.add(box(W - 0.16, 0.02, D - 0.14, M.paint('#0f3a2e', 0.55), 0.004));
    board.children[0].position.y = BOARD_Y;
    const jackFace = jackFaceTexture(), usbFace = usbFaceTexture();
    const shield = M.metal('#9aa1ab', 0.35);
    for (const p of ports) {
      const usb = p.type === 'usb';
      const w = usb ? 0.13 : JACK_W, h = usb ? 0.062 : JACK_H, depth = usb ? 0.16 : 0.21;
      const body = box(w, h, depth, shield, 0.004, 1);
      body.position.set(p.x, PORT_Y, FACE_Z + 0.003 - depth / 2); board.add(body);
      const face = decal(w, h, usb ? usbFace : jackFace, { rough: 0.45, metal: 0.4 });
      face.position.set(p.x, PORT_Y, FACE_Z + 0.0035); board.add(face);
      if (!usb) {
        const mag = box(0.13, 0.05, 0.075, M.paint('#111214', 0.6), 0.004);
        mag.position.set(p.x, BOARD_Y + 0.035, FACE_Z - depth - 0.07); board.add(mag);
      }
    }
    const chip = (w, d, x, z, color = '#16171b', t = 0.02) => { const c = box(w, t, d, M.paint(color, 0.45), 0.003); c.position.set(x, BOARD_Y + 0.01 + t / 2, z); board.add(c); return c; };
    chip(0.36, 0.36, -0.45, -0.25, '#1d3b30', 0.012);                              // sustrato del SoC
    const soc = box(0.28, 0.022, 0.28, M.metal('#b9bec7', 0.32), 0.004); soc.position.set(-0.45, BOARD_Y + 0.033, -0.25); board.add(soc);
    chip(0.2, 0.11, 0.05, -0.5); chip(0.2, 0.11, 0.05, -0.34); chip(0.14, 0.12, 0.05, -0.12);  // memoria y almacenamiento
    chip(0.26, 0.26, 0.6, 0.18);                                                    // conmutador de puertos
    chip(0.18, 0.18, -0.95, 0.05);                                                  // control de alimentación
    const dc = box(0.12, 0.1, 0.14, dark, 0.01); dc.position.set(-W / 2 + 0.12, BOARD_Y + 0.06, -0.55); board.add(dc);
    const rnd = rand(60);
    const caps = Array.from({ length: mobile ? 10 : 22 }, () => [-1.05 + rnd() * 0.5, BOARD_Y + 0.03, -0.75 + rnd() * 0.9]);
    board.add(instances(new THREE.CylinderGeometry(0.018, 0.018, 0.04, 14), M.metal('#c4c8cf', 0.35), caps));
    const smd = Array.from({ length: mobile ? 60 : 180 }, () => [-1.1 + rnd() * 2.2, BOARD_Y + 0.013, -0.82 + rnd() * 1.3, 0, (rnd() > 0.5) * Math.PI / 2, 0]);
    board.add(instances(new THREE.BoxGeometry(0.03, 0.008, 0.016), M.paint('#2a2a2e', 0.5), smd));
    part(root, parts, board, { offset: [0, 0.3, 0.18], order: 2, label: 'Placa base y conectores RJ45 (ilustrativa)', anchor: [0.6, BOARD_Y + 0.03, 0.18] });

    // ── Disipador pasivo sobre el procesador (equipo sin ventilador)
    const sink = new THREE.Group();
    const alu = M.metal('#aeb6c2', 0.38);
    const base = box(0.6, 0.02, 0.56, alu, 0.004); base.position.y = 0; sink.add(base);
    sink.add(instances(new THREE.BoxGeometry(0.014, 0.19, 0.54), alu, Array.from({ length: mobile ? 8 : 12 }, (_, i) => [-0.28 + i * (0.56 / ((mobile ? 8 : 12) - 1)), 0.105, 0])));
    part(root, parts, sink, { at: [-0.45, BOARD_Y + 0.054, -0.25], offset: [-0.85, 0.95, 0.2], rotate: [0, 0.35, 0], order: 3, label: 'Disipador pasivo, sin ventilador', anchor: [0, 0.2, 0] });

    return { root, parts, radius: 1.6, floorY: -H / 2 - 0.027 };
  },
};
