// 02 · Aruba — AP Wi-Fi 7 (izquierda) y switch CX (derecha) (assets/models/aruba, tools/blender/aruba.py).
// Recorrido: los dos → la cámara va al AP y lo abre (el switch se desvanece) → gira, el AP se va y aparece el switch,
// que se abre → los dos juntos con el enlace verificado (Zero Trust) → vista amplia (AIOps).
const AP = ['ap_cover', 'ap_radio6', 'ap_radio25', 'ap_antennas', 'ap_base'];
const SW = ['sw_cover', 'sw_front', 'sw_board', 'sw_asic', 'sw_sink'];
const set = (names, v) => Object.fromEntries(names.map((n) => [n, v]));

export default {
  id: 'aruba',
  staticAt: 0.2,
  steps: [[0.08, 0.3], [0.38, 0.58], [0.62, 0.76], [0.8, 0.96]],
  keys: [
    { p: 0, cam: { az: -18, el: 24, dist: 1.0, focus: null }, parts: { link: { o: 0 } } },
    { p: 0.08, cam: { az: -24, el: 38, dist: 0.5, focus: 'ap_cover' }, parts: { ...set(SW, { o: 0 }) } },
    { p: 0.16, cam: { az: -10, el: 30, dist: 0.5, focus: 'ap_radio25' }, parts: { ap_cover: { x: 1, o: 0.25 }, ap_radio6: { x: 1, l: 1 }, ap_radio25: { x: 1, l: 1 }, ap_antennas: { x: 1, l: 1 } } },
    { p: 0.3, cam: { az: 20, el: 26, dist: 0.5, focus: 'ap_radio25' } },
    // giro: el AP se arma y se va; el switch entra
    { p: 0.38, cam: { az: 55, el: 22, dist: 0.62, focus: 'sw_board' }, parts: { ...set(AP, { x: 0, o: 0, l: 0 }), ...set(SW, { o: 1 }) } },
    { p: 0.46, cam: { az: 20, el: 34, dist: 0.55, focus: 'sw_board' }, parts: { sw_cover: { x: 1, o: 0 }, sw_sink: { x: 1, o: 0 }, sw_asic: { x: 1, l: 1 }, sw_front: { x: 1, l: 1 } } },
    { p: 0.58, cam: { az: -8, el: 30, dist: 0.55, focus: 'sw_board' } },
    // Zero Trust: los dos de nuevo, armados, unidos por el enlace verificado
    { p: 0.64, cam: { az: -6, el: 26, dist: 0.92, focus: null }, parts: { ...set(SW, { x: 0, o: 1, l: 0 }), ...set(AP, { o: 1 }), link: { o: 1, l: 1 } } },
    { p: 0.78, cam: { az: 10, el: 30, dist: 0.9, focus: null } },
    { p: 0.82, cam: { az: 18, el: 40, dist: 0.95, focus: null }, parts: { link: { l: 0 } } },
    { p: 1, cam: { az: 34, el: 30, dist: 1.0, focus: null } },
  ],
};
