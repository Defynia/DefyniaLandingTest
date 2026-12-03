// 03 · Nutanix — chasis 2U con 4 nodos (assets/models/nutanix, tools/blender/nutanix.py).
// La cubierta se va al principio para que se vea el interior; luego: discos al frente → nodos por atrás → red → se arma.
const NODES = ['node1', 'node2', 'node3', 'node4'];
const set = (names, v) => Object.fromEntries(names.map((n) => [n, v]));

export default {
  id: 'nutanix',
  staticAt: 0.55,
  steps: [[0.06, 0.24], [0.28, 0.46], [0.5, 0.66], [0.7, 0.92]],
  keys: [
    { p: 0, cam: { az: -30, el: 20, dist: 1.0, focus: null } },
    { p: 0.12, cam: { az: -20, el: 55, dist: 0.85, focus: null }, parts: { cover: { x: 1, o: 0 } } },
    { p: 0.24, cam: { az: -5, el: 50, dist: 0.85, focus: null } },
    { p: 0.32, cam: { az: -18, el: 24, dist: 0.62, focus: 'storage' }, parts: { storage: { x: 0.8, l: 1 } } },
    { p: 0.46, cam: { az: 12, el: 24, dist: 0.62, focus: 'storage' } },
    { p: 0.54, cam: { az: 150, el: 34, dist: 1.15, focus: NODES }, parts: { storage: { x: 0.2, l: 0 }, ...set(NODES, { x: 1 }), node4: { x: 1, l: 1 } } },
    { p: 0.66, cam: { az: 176, el: 30, dist: 1.15, focus: NODES } },
    { p: 0.72, cam: { az: 200, el: 28, dist: 1.0, focus: 'network' }, parts: { node4: { x: 1, l: 0 }, network: { x: 1, l: 1 } } },
    { p: 0.84, cam: { az: 330, el: 20, dist: 1.0, focus: null }, parts: { ...set(NODES, { x: 0 }), storage: { x: 0 }, network: { x: 0, l: 0 } } },
    { p: 0.92, cam: { az: 325, el: 18, dist: 1.0, focus: null }, parts: { cover: { x: 0, o: 1 } } },
    { p: 1, cam: { az: 316, el: 14, dist: 1.05, focus: null } },
  ],
};
