// Vista explosionada controlada por un progreso normalizado 0–1.
// Es una función pura del progreso: el mismo valor siempre produce la misma pose,
// por lo que el scroll hacia atrás reconstruye exactamente el estado anterior.
import * as THREE from 'three';

const ss = (a, b, x) => THREE.MathUtils.smoothstep(x, a, b);

/** Fases de cada capítulo (ver README). */
export const PHASES = {
  assembled: [0, 0.12],   // A · producto ensamblado (entrada)
  orbit: [0.12, 0.3],     // cámara gira alrededor del producto
  open: [0.3, 0.42],      // B · la carcasa se separa (orden 0)
  explode: [0.42, 0.6],   // C · resto de componentes, escalonados por orden
  technical: [0.6, 0.75], // D · descompuesto + etiquetas técnicas
  rebuild: [0.75, 0.92],  // E · reconstrucción en orden inverso
  exit: [0.92, 1],        // transición al siguiente capítulo
};

export class ExplodedView {
  constructor(parts) {
    this.parts = parts.map((p) => ({
      ...p,
      basePos: p.object.position.clone(),
      baseRot: p.object.rotation.clone(),
      baseScale: p.object.scale.clone(),
    }));
    this.maxOrder = Math.max(1, ...this.parts.map((p) => p.order));
  }

  /** Cantidad de separación (0 ensamblado → 1 explosionado) de una pieza en el progreso p. */
  amount(part, p) {
    const k = part.order / this.maxOrder;
    const out = ss(0.3 + k * 0.16, 0.3 + k * 0.16 + 0.14, p);
    const back = ss(0.75 + (1 - k) * 0.08, 0.75 + (1 - k) * 0.08 + 0.09, p); // la última en salir vuelve primero
    return out * (1 - back);
  }

  apply(p) {
    for (const part of this.parts) {
      const e = this.amount(part, p);
      const { object: o, basePos, baseRot, baseScale, offset, rotate, scale } = part;
      o.position.copy(basePos).addScaledVector(offset, e);
      o.rotation.set(baseRot.x + rotate.x * e, baseRot.y + rotate.y * e, baseRot.z + rotate.z * e);
      o.scale.copy(baseScale).multiplyScalar(1 + (scale - 1) * e);
    }
  }

  static labelOpacity(p) {
    return ss(0.58, 0.64, p) * (1 - ss(0.76, 0.8, p));
  }
}
