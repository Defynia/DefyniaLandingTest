// Cámara en órbita alrededor del producto, interpolada por fotogramas clave del progreso 0–1.
import * as THREE from 'three';

// az: azimut en grados (0 = vista frontal) · el: elevación · dist: múltiplo de la distancia de encuadre · y: altura del objetivo
export const DEFAULT_KEYS = [
  { p: 0, az: -32, el: 14, dist: 1.0, y: 0 },
  { p: 0.12, az: -32, el: 14, dist: 1.0, y: 0 },
  { p: 0.3, az: 34, el: 22, dist: 0.95, y: 0 },     // gira hacia la perspectiva lateral
  { p: 0.6, az: 18, el: 30, dist: 1.4, y: 0.1 },    // se aleja para ver todo el despiece
  { p: 0.75, az: -8, el: 26, dist: 1.36, y: 0.1 },
  { p: 0.92, az: -30, el: 15, dist: 1.0, y: 0 },
  { p: 1, az: -44, el: 10, dist: 1.08, y: 0 },
];

const ease = (t) => t * t * (3 - 2 * t);

export class CameraController {
  constructor(camera, { radius, keys = DEFAULT_KEYS, zoom = 1 }) {
    this.camera = camera;
    this.radius = radius;
    this.keys = keys;
    this.zoom = zoom; // >1 aleja la cámara (pantallas estrechas)
    this.target = new THREE.Vector3();
  }

  /** Distancia a la que la esfera envolvente del modelo ensamblado ocupa el encuadre. */
  fitDistance() {
    const { camera, radius } = this;
    const vFov = THREE.MathUtils.degToRad(camera.fov) / 2;
    const hFov = Math.atan(Math.tan(vFov) * camera.aspect);
    return (radius / Math.sin(Math.min(vFov, hFov))) * 1.08;
  }

  sample(p) {
    const k = this.keys;
    if (p <= k[0].p) return k[0];
    for (let i = 1; i < k.length; i++) {
      if (p <= k[i].p) {
        const a = k[i - 1], b = k[i];
        const t = ease((p - a.p) / (b.p - a.p || 1));
        return { az: a.az + (b.az - a.az) * t, el: a.el + (b.el - a.el) * t, dist: a.dist + (b.dist - a.dist) * t, y: a.y + (b.y - a.y) * t };
      }
    }
    return k[k.length - 1];
  }

  update(p) {
    const s = this.sample(p);
    const d = this.fitDistance() * s.dist * this.zoom;
    const az = THREE.MathUtils.degToRad(s.az), el = THREE.MathUtils.degToRad(s.el);
    this.target.set(0, s.y * this.radius, 0);
    this.camera.position.set(
      this.target.x + d * Math.cos(el) * Math.sin(az),
      this.target.y + d * Math.sin(el),
      this.target.z + d * Math.cos(el) * Math.cos(az),
    );
    this.camera.lookAt(this.target);
  }
}
