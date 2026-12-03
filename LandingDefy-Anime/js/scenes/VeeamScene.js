// 04 · Veeam — REPRESENTACIÓN CONCEPTUAL con servidores genéricos (assets/models/veeam, tools/blender/veeam.py).
// Producción → repositorio (respaldo) → sitio alterno (réplica) → candado (inmutable) → regreso a producción (recuperación).
const pk = (route) => [1, 2, 3].map((i) => `pk_${route}${i}`);

export default {
  id: 'veeam',
  staticAt: 0.6,
  steps: [[0.06, 0.26], [0.3, 0.48], [0.52, 0.68], [0.72, 0.94]],
  travel: [
    { parts: pk('backup'), at: [0.08, 0.26], stagger: 0.035 },
    { parts: pk('replica'), at: [0.31, 0.48], stagger: 0.035 },
    { parts: pk('restore'), at: [0.74, 0.9], stagger: 0.035 },
  ],
  keys: [
    { p: 0, cam: { az: -14, el: 18, dist: 1.0, focus: null }, parts: { lock: { x: 1, o: 0 }, check: { o: 0 } } },
    { p: 0.08, cam: { az: -24, el: 22, dist: 0.62, focus: ['prod', 'repo'] }, parts: { prod: { l: 1 }, repo: { l: 1 } } },
    { p: 0.26, cam: { az: -10, el: 22, dist: 0.62, focus: ['prod', 'repo'] } },
    { p: 0.31, cam: { az: 14, el: 22, dist: 0.62, focus: ['repo', 'offsite'] }, parts: { prod: { l: 0 }, offsite: { l: 1 } } },
    { p: 0.48, cam: { az: 24, el: 22, dist: 0.62, focus: ['repo', 'offsite'] } },
    { p: 0.54, cam: { az: 6, el: 30, dist: 0.42, focus: 'repo' }, parts: { offsite: { l: 0 }, repo: { l: 0 }, lock: { x: 0, o: 1, l: 1 } } },
    { p: 0.68, cam: { az: -8, el: 26, dist: 0.42, focus: 'repo' } },
    { p: 0.74, cam: { az: -6, el: 18, dist: 0.98, focus: null }, parts: { lock: { l: 0 } } },
    { p: 0.88, cam: { az: -12, el: 18, dist: 0.98, focus: null }, parts: { check: { o: 0 } } },
    { p: 0.92, cam: { az: -14, el: 18, dist: 0.98, focus: null }, parts: { check: { o: 1, l: 1 } } },
    { p: 1, cam: { az: -18, el: 16, dist: 1.0, focus: null } },
  ],
};
