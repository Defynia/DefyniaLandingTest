// Cámara en órbita alrededor de un punto del modelo (la pieza que se está mostrando).
import * as THREE from 'three';

export class CameraController {
  constructor(camera, { radius, zoom = 1 }) {
    this.camera = camera;
    this.radius = radius;
    this.zoom = zoom; // >1 aleja la cámara (pantallas estrechas)
  }

  /** Distancia a la que la esfera envolvente del modelo ensamblado ocupa el encuadre. */
  fitDistance() {
    const { camera, radius } = this;
    const vFov = THREE.MathUtils.degToRad(camera.fov) / 2;
    const hFov = Math.atan(Math.tan(vFov) * camera.aspect);
    return (radius / Math.sin(Math.min(vFov, hFov))) * 1.08;
  }

  /** az/el en grados (az 0 = de frente), dist = múltiplo de fitDistance, target en coordenadas de mundo. */
  place({ az, el, dist }, target) {
    const d = this.fitDistance() * dist * this.zoom;
    const a = THREE.MathUtils.degToRad(az), e = THREE.MathUtils.degToRad(el);
    this.camera.position.set(
      target.x + d * Math.cos(e) * Math.sin(a),
      target.y + d * Math.sin(e),
      target.z + d * Math.cos(e) * Math.cos(a),
    );
    this.camera.lookAt(target);
  }
}
