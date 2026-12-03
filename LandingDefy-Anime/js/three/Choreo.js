// Coreografía de un capítulo 3D, por fotogramas clave del progreso de scroll (0–1).
// Cada fotograma dice, para las piezas del GLB que nombra (por su id de Blender):
//   x = cuánto se separa (múltiplo de su vector `explode`), o = opacidad, l = si se ve su etiqueta;
// y para la cámara: az/el en grados, dist (múltiplo de la distancia de encuadre) y focus (pieza o piezas a las que mira).
// Lo que un fotograma no menciona conserva el valor del anterior. `travel` mueve "paquetes" a lo largo de su vector.
// Es función pura del progreso: el scroll hacia atrás reproduce exactamente el mismo estado.
import * as THREE from 'three';

const ease = (t) => t * t * (3 - 2 * t);
const clamp01 = (t) => Math.min(1, Math.max(0, t));
const lerp = (a, b, t) => a + (b - a) * t;

export class Choreo {
  constructor(model, def) {
    this.parts = model.parts.map((p) => ({ ...p, base: p.object.position.clone(), meshes: [] }));
    const names = this.parts.map((p) => p.object.name);
    // GLTFLoader comparte materiales entre piezas: cada pieza necesita los suyos para desvanecerse sola.
    for (const p of this.parts) {
      p.object.traverse((m) => {
        if (!m.isMesh) return;
        m.material = m.material.clone();
        m.material.transparent = true;
        p.meshes.push(m);
      });
    }
    model.root.updateMatrixWorld(true);
    const byName = new Map(this.parts.map((p) => [p.object.name, p]));
    const focusPoint = (focus) => {
      const list = [].concat(focus ?? []).map((n) => byName.get(n)).filter(Boolean);
      if (!list.length) return new THREE.Vector3();
      const box = new THREE.Box3();
      list.forEach((p) => box.expandByObject(p.object));
      return model.root.worldToLocal(box.getCenter(new THREE.Vector3()));
    };

    let parts = Object.fromEntries(names.map((n) => [n, { x: 0, o: 1, l: 0 }]));
    let cam = { az: -30, el: 15, dist: 1, focus: null };
    this.keys = def.keys.map((k) => {
      parts = { ...parts };
      for (const [n, v] of Object.entries(k.parts ?? {})) {
        if (!parts[n]) { console.warn(`[defynia] La pieza "${n}" no existe en el modelo ${def.id}.`); continue; }
        parts[n] = { ...parts[n], ...v };
      }
      cam = { ...cam, ...k.cam };
      return { p: k.p, parts, cam, target: focusPoint(cam.focus) };
    });
    this.travel = (def.travel ?? []).flatMap(({ parts: list, at: [a, b], stagger = 0.03 }) => {
      const dur = b - a - (list.length - 1) * stagger;
      return list.map((n, i) => ({ n, start: a + i * stagger, dur }));
    });
    this.byName = byName;
  }

  segment(p) {
    const k = this.keys;
    if (p <= k[0].p) return [k[0], k[0], 0];
    for (let i = 1; i < k.length; i++) if (p <= k[i].p) return [k[i - 1], k[i], ease((p - k[i - 1].p) / (k[i].p - k[i - 1].p || 1))];
    const last = k[k.length - 1];
    return [last, last, 0];
  }

  apply(p) {
    const [a, b, t] = this.segment(p);
    this.state = {};
    for (const part of this.parts) {
      const n = part.object.name, sa = a.parts[n], sb = b.parts[n];
      let x = lerp(sa.x, sb.x, t), o = lerp(sa.o, sb.o, t);
      const tr = this.travel.find((q) => q.n === n);
      if (tr) {
        const u = clamp01((p - tr.start) / tr.dur);
        x = u;
        o = u <= 0 || u >= 1 ? 0 : Math.min(1, u * 8, (1 - u) * 8);
      }
      part.object.position.copy(part.base).addScaledVector(part.offset, x);
      part.object.visible = o > 0.01;
      const cast = o > 0.6; // una pieza que se desvanece no debe dejar su sombra en el piso
      if (part.cast !== cast) { part.cast = cast; part.meshes.forEach((m) => { m.castShadow = cast; }); }
      for (const m of part.meshes) { m.material.opacity = o; m.material.depthWrite = o > 0.99; }
      this.state[n] = { o, l: lerp(sa.l, sb.l, t) * o };
    }
  }

  /** Cámara en el progreso p: {az, el, dist, target} con target en coordenadas locales del modelo. */
  camera(p) {
    const [a, b, t] = this.segment(p);
    return {
      az: lerp(a.cam.az, b.cam.az, t), el: lerp(a.cam.el, b.cam.el, t), dist: lerp(a.cam.dist, b.cam.dist, t),
      target: a.target.clone().lerp(b.target, t),
    };
  }

  labelOpacity(part) { return this.state?.[part.object.name]?.l ?? 0; }
}
