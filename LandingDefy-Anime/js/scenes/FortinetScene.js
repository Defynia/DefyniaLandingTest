// 01 · Fortinet — FortiGate 400F (assets/models/fortinet, tools/blender/fortigate.py).
// Recorrido: el equipo completo → la cara de puertos → se va la cubierta y la cámara baja al NP7 → CP9 → se vuelve a armar.
export default {
  id: 'fortinet',
  staticAt: 0.5,
  // Ventanas de los textos (una por <li> de .captions, en orden)
  steps: [[0.06, 0.24], [0.3, 0.48], [0.52, 0.68], [0.74, 0.94]],
  keys: [
    { p: 0, cam: { az: -32, el: 16, dist: 1.0, focus: null } },
    { p: 0.08, cam: { az: -14, el: 6, dist: 0.62, focus: 'front' }, parts: { front: { l: 1 } } },
    { p: 0.24, cam: { az: 10, el: 6, dist: 0.6, focus: 'front' }, parts: { front: { l: 1 } } },
    { p: 0.32, cam: { az: 25, el: 48, dist: 0.8, focus: 'board' }, parts: { front: { l: 0 }, cover: { x: 1, o: 0 }, np7_sink: { x: 1, o: 0 }, cp9_sink: { x: 1, o: 0 } } },
    { p: 0.4, cam: { az: 32, el: 52, dist: 0.55, focus: 'np7' }, parts: { np7: { x: 0.8, l: 1 } } },
    { p: 0.5, cam: { az: 48, el: 46, dist: 0.5, focus: 'np7' } },
    { p: 0.56, cam: { az: 18, el: 50, dist: 0.5, focus: ['np7', 'cp9'] }, parts: { np7: { x: 0.8, l: 1 }, cp9: { x: 0.8, l: 1 } } },
    { p: 0.68, cam: { az: -10, el: 44, dist: 0.62, focus: ['np7', 'cp9'] } },
    { p: 0.78, cam: { az: -30, el: 18, dist: 1.0, focus: null }, parts: { np7: { x: 0, l: 0 }, cp9: { x: 0, l: 0 }, np7_sink: { x: 0, o: 1 }, cp9_sink: { x: 0, o: 1 }, cover: { x: 0, o: 1 } } },
    { p: 1, cam: { az: -44, el: 12, dist: 1.05, focus: null } },
  ],
};
