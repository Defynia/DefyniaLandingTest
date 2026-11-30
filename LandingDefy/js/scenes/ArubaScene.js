// ESCENA 02 · Aruba — punto de acceso Wi-Fi 6 de techo, formato y proporciones de la serie AP-510
// (200 × 200 × 46 mm, carcasa blanca, antenas internas, bahía de puertos E0/E1 en un canto).
// Mientras no exista un GLB oficial (manifest → "aruba") se usa este modelo procedural: reproduce el formato,
// pero NO lleva logotipos ni marcas de HPE Aruba y su interior es ilustrativo (así se etiqueta).
//
// Regla de esta escena: todo lo interno (antenas, placa, cables) queda dentro del volumen de la carcasa
// cuando el equipo está ensamblado. Nada atraviesa la cubierta.
import * as THREE from 'three';
import { M, box, cyl, slab, instances, decal, rr, part, panelTexture } from '../three/parts.js';

const S = 1.9;              // lado (escala 1 u ≈ 105 mm)
const TOP = 0.22, BOTTOM = -0.22;
const SEAM = 0.0;           // línea de unión entre cubierta y carcasa
const BOARD_TOP = -0.145;

const rand = (seed) => () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;

/** Rejilla perforada de los blindajes de RF. */
function shieldTexture() {
  const t = panelTexture(256, 256, (g, w, h) => {
    g.fillStyle = '#c3c8cf'; g.fillRect(0, 0, w, h);
    g.fillStyle = '#8f959e';
    for (let y = 12; y < h; y += 22) for (let x = 12 + ((y / 22) % 2) * 11; x < w; x += 22) { g.beginPath(); g.arc(x, y, 4, 0, Math.PI * 2); g.fill(); }
  });
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
}
/** Antena impresa (dipolo con meandro en cobre sobre sustrato). */
function antennaTexture() {
  return panelTexture(256, 112, (g, w, h) => {
    g.fillStyle = '#e4dcc2'; g.fillRect(0, 0, w, h);
    g.fillStyle = '#b8743a';
    g.fillRect(18, 30, 96, 14); g.fillRect(142, 30, 96, 14);                     // brazos del dipolo
    g.fillRect(118, 30, 20, 70);                                                  // alimentación
    for (let i = 0; i < 4; i++) { g.fillRect(28 + i * 22, 52, 8, 30); g.fillRect(152 + i * 22, 52, 8, 30); } // meandro
  });
}
function jackFace() {
  return panelTexture(256, 212, (g, w, h) => {
    g.fillStyle = '#7d838d'; g.fillRect(0, 0, w, h);
    g.fillStyle = '#060607'; rr(g, 14, 14, w - 28, h - 28, 6);
    g.fillStyle = '#c9a54a'; for (let i = 0; i < 8; i++) g.fillRect(40 + i * 23, 24, 9, 46);
  });
}
function usbFace() {
  return panelTexture(256, 122, (g, w, h) => {
    g.fillStyle = '#9aa0aa'; g.fillRect(0, 0, w, h);
    g.fillStyle = '#060607'; rr(g, 10, 10, w - 20, h - 20, 4);
    g.fillStyle = '#e9eaec'; g.fillRect(30, 30, w - 60, 26);
  });
}

export default {
  id: 'aruba',
  kind: 'hardware',
  camera: [
    { p: 0, az: -24, el: 30, dist: 1.0, y: 0 },
    { p: 0.12, az: -24, el: 30, dist: 1.0, y: 0 },
    { p: 0.3, az: 40, el: 12, dist: 0.95, y: 0 },     // vista lateral baja: perfil del equipo y bahía de puertos
    { p: 0.6, az: 25, el: 24, dist: 1.5, y: 0.02 },
    { p: 0.75, az: -5, el: 30, dist: 1.45, y: 0.02 },
    { p: 0.92, az: -22, el: 30, dist: 1.0, y: 0 },
    { p: 1, az: -38, el: 36, dist: 1.1, y: 0 },
  ],
  build({ mobile }) {
    const root = new THREE.Group();
    const parts = [];
    const seg = mobile ? 4 : 8;
    const white = M.plastic('#f2f3f5', 0.42);
    const offWhite = M.plastic('#e4e7eb', 0.5);

    // ── Cubierta superior (radomo): planta cuadrada con esquinas amplias, canto almohadillado y cara superior abombada.
    // Su bisel inferior queda dentro de la carcasa: la unión se ve como una línea fina, no como dos losas apiladas.
    const cover = new THREE.Group();
    const coverH = TOP - (SEAM - 0.09);
    const shell = slab(S, S, coverH, 0.3, white, { bevel: 0.09, segments: seg, curve: mobile ? 8 : 14, dome: 0.04 });
    shell.position.y = SEAM - 0.09 + coverH / 2; cover.add(shell);
    // Indicadores de sistema y radio, a ras de la superficie abombada
    const ledZ = 0.66, ledY = TOP + 0.04 * (1 - (ledZ / (S / 2)) ** 2) - 0.003;
    [['#34d399', -0.045], ['#34d399', 0.045]].forEach(([c, x]) => {
      const led = cyl(0.016, 0.016, 0.012, M.glow(c, 2.4), 16); led.position.set(x, ledY, ledZ); led.castShadow = false; cover.add(led);
    });
    part(root, parts, cover, { offset: [0, 1.25, -0.05], rotate: [0.12, 0, 0], order: 0, label: 'Cubierta superior (radomo)', anchor: [0.45, TOP, -0.35] });

    // ── Carcasa inferior: bandeja hueca con bahía de puertos en el canto frontal
    const base = new THREE.Group();
    const baseH = SEAM - BOTTOM, wall = 0.05, BS = S - 0.012;
    const ring = slab(BS, BS, baseH, 0.3, offWhite, { bevel: 0.015, segments: 2, curve: mobile ? 8 : 14, hole: [BS - 2 * wall - 0.03, BS - 2 * wall - 0.03, 0.24] });
    ring.position.y = BOTTOM + baseH / 2; base.add(ring);
    const floor = slab(BS - 0.06, BS - 0.06, 0.03, 0.27, offWhite, { bevel: 0.008, segments: 1 }); floor.position.y = BOTTOM + 0.015; base.add(floor);
    const pocket = box(0.74, 0.15, 0.004, M.paint('#3b3e45', 0.75), 0.002); pocket.position.set(0, -0.085, BS / 2 + 0.001); base.add(pocket);
    part(root, parts, base, { offset: [0, -0.75, 0], order: 0, label: 'Carcasa inferior y bahía de puertos', anchor: [-0.6, -0.1, BS / 2] });

    // ── Soporte de montaje en techo (chapa con lengüetas)
    const bracket = new THREE.Group();
    const steel = M.metal('#9aa2ae', 0.42);
    bracket.add(slab(1.05, 1.05, 0.02, 0.08, steel, { bevel: 0.005, segments: 1, hole: [0.46, 0.46, 0.06] }));
    bracket.add(instances(new THREE.BoxGeometry(0.16, 0.05, 0.02), steel, [[0, 0.02, 0.53], [0, 0.02, -0.53], [0.53, 0.02, 0, 0, Math.PI / 2], [-0.53, 0.02, 0, 0, Math.PI / 2]]));
    bracket.add(instances(new THREE.BoxGeometry(0.2, 0.004, 0.035), M.paint('#2a2c31', 0.8), [[-0.3, 0.011, 0.38], [0.3, 0.011, 0.38], [-0.3, 0.011, -0.38], [0.3, 0.011, -0.38]]));
    part(root, parts, bracket, { at: [0, BOTTOM - 0.012, 0], offset: [0, -1.35, 0], order: 1, label: 'Soporte de montaje en techo', anchor: [0.45, 0, 0.3] });

    // ── Disipador de aluminio bajo la placa
    const sink = slab(S - 0.3, S - 0.3, 0.02, 0.2, M.metal('#b4bcc7', 0.4), { bevel: 0.006, segments: 1 });
    part(root, parts, sink, { at: [0, BOTTOM + 0.04, 0], offset: [0, -0.32, 0], order: 1, label: 'Disipador de aluminio (ilustrativo)', anchor: [-0.55, 0.01, 0.75] });

    // ── Placa principal: radios bajo blindajes, puertos y cableado a las antenas (ilustrativa)
    const board = new THREE.Group();
    const pcb = slab(S - 0.32, S - 0.32, 0.02, 0.2, M.paint('#163752', 0.55), { bevel: 0.004, segments: 1 }); pcb.position.y = BOARD_TOP - 0.01; board.add(pcb);
    const shieldMat = new THREE.MeshStandardMaterial({ map: shieldTexture(), metalness: 0.75, roughness: 0.38 });
    const cans = [
      [0.62, 0.045, 0.44, -0.24, -0.22], // radio 5 GHz 4×4
      [0.4, 0.045, 0.3, 0.36, -0.28],    // radio 2,4 GHz 2×2
      [0.42, 0.05, 0.36, 0.26, 0.16],    // procesador
      [0.2, 0.035, 0.2, -0.46, 0.24],    // Bluetooth / Zigbee
    ];
    cans.forEach(([w, h, d, x, z]) => { const c = box(w, h, d, shieldMat, 0); c.position.set(x, BOARD_TOP + h / 2, z); board.add(c); });
    // Puertos E0 (PoE), E1, USB y consola: sus caras asoman por la bahía de la carcasa
    const zFace = BS / 2 + 0.004;
    const jf = jackFace(), uf = usbFace(), shell2 = M.metal('#9aa1ab', 0.35);
    [[-0.22, 'rj'], [-0.05, 'rj'], [0.13, 'usb'], [0.27, 'micro']].forEach(([x, t]) => {
      const [w, h, d] = t === 'rj' ? [0.15, 0.125, 0.2] : t === 'usb' ? [0.12, 0.05, 0.16] : [0.07, 0.025, 0.08];
      const y = BOARD_TOP + h / 2 + 0.002;
      const b = box(w, h, d, shell2, 0.003, 1); b.position.set(x, y, zFace - d / 2); board.add(b);
      const f = t === 'micro' ? box(w * 0.8, h * 0.6, 0.002, M.paint('#060607', 0.8), 0) : decal(w, h, t === 'rj' ? jf : uf, { rough: 0.45, metal: 0.4 });
      f.position.set(x, y, zFace + 0.0015); board.add(f);
    });
    // Antenas internas: 4 en esquinas + 2 en los lados, dentro del volumen de la carcasa
    const antennas = new THREE.Group();
    const antTex = antennaTexture(), antMat = new THREE.MeshStandardMaterial({ map: antTex, roughness: 0.6, metalness: 0.1 });
    const antH = 0.13;
    const spots = [[0.52, 0.52], [-0.52, 0.52], [0.52, -0.52], [-0.52, -0.52], [0.74, 0], [-0.74, 0]];
    spots.forEach(([x, z]) => {
      const a = new THREE.Mesh(new THREE.BoxGeometry(0.26, antH, 0.01), antMat);
      a.castShadow = true;
      a.position.set(x, BOARD_TOP + antH / 2, z);
      a.rotation.y = Math.atan2(x, z);
      antennas.add(a);
    });
    // Cables coaxiales de cada blindaje de radio a su antena
    const coax = M.plastic('#15161a', 0.6);
    spots.forEach(([x, z], i) => {
      const [, , , cx, cz] = cans[i < 4 ? 0 : 1];
      const from = new THREE.Vector3(cx + (x > 0 ? 0.15 : -0.15), BOARD_TOP + 0.05, cz);
      const to = new THREE.Vector3(x * 0.96, BOARD_TOP + 0.03, z * 0.96);
      const mid = from.clone().lerp(to, 0.5); mid.y += 0.05;
      const tube = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([from, mid, to]), 20, 0.0075, 6), coax);
      board.add(tube);
    });
    const rnd = rand(515);
    board.add(instances(new THREE.BoxGeometry(0.03, 0.008, 0.016), M.paint('#2a2a2e', 0.5),
      Array.from({ length: mobile ? 40 : 120 }, () => [-0.7 + rnd() * 1.4, BOARD_TOP + 0.004, -0.7 + rnd() * 1.3, 0, (rnd() > 0.5) * Math.PI / 2, 0])));
    part(root, parts, board, { offset: [0, 0.42, 0], order: 2, label: 'Placa principal y radios Wi-Fi 6 (ilustrativa)', anchor: [-0.24, BOARD_TOP + 0.045, -0.22] });
    part(root, parts, antennas, { offset: [0, 0.42, 0], order: 2, label: 'Antenas internas (ilustrativas)', anchor: [0.74, BOARD_TOP + antH, 0] });

    return { root, parts, radius: 1.45, floorY: BOTTOM - 0.03 };
  },
};
