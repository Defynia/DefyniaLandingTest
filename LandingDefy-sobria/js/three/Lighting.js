// Iluminación de estudio: entorno PBR (RoomEnvironment), luz clave con sombra, contraluces de marca y suelo que recibe sombra.
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

export function setupLighting(renderer, scene, { mobile, floorY }) {
  const pmrem = new THREE.PMREMGenerator(renderer);
  const envRT = pmrem.fromScene(new RoomEnvironment(), 0.04);
  scene.environment = envRT.texture;
  scene.environmentIntensity = 0.55;
  pmrem.dispose();

  const key = new THREE.DirectionalLight(0xffffff, 2.4);
  key.position.set(3.5, 6, 4.5);
  if (!mobile) {
    key.castShadow = true;
    key.shadow.mapSize.set(1024, 1024);
    key.shadow.camera.near = 1; key.shadow.camera.far = 20;
    Object.assign(key.shadow.camera, { left: -4, right: 4, top: 4, bottom: -4 });
    key.shadow.bias = -0.0004;
    key.shadow.radius = 4;
  }
  const violet = new THREE.PointLight(0x7c3aed, 30, 12); violet.position.set(-4, 2.2, -3);
  const rim = new THREE.PointLight(0xe4e6ff, 10, 10); rim.position.set(3.5, -0.5, 3.5);
  const fill = new THREE.HemisphereLight(0xdcd6ff, 0x12052e, 0.6);
  scene.add(key, violet, rim, fill);

  const floor = new THREE.Mesh(new THREE.PlaneGeometry(14, 14), new THREE.ShadowMaterial({ color: 0x0b0320, opacity: 0.45 }));
  floor.rotation.x = -Math.PI / 2;
  floor.position.y = floorY;
  floor.receiveShadow = true;
  scene.add(floor);

  return () => { envRT.dispose(); floor.geometry.dispose(); floor.material.dispose(); };
}
