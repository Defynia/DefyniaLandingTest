// Carga de modelos: GLB/GLTF declarado en assets/models/manifest.json o, si no hay archivo
// autorizado, el modelo procedural de la escena (marcado como provisional en hardware).
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

THREE.Cache.enabled = true; // un GLB se descarga una vez aunque la escena se monte varias veces

let manifestPromise;
const getManifest = () => (manifestPromise ??= fetch('assets/models/manifest.json')
  .then((r) => (r.ok ? r.json() : {}))
  .catch(() => ({})));

let loader;

/**
 * @returns {Promise<{root: THREE.Object3D, parts: object[], source: 'glb'|'procedural', provisional: boolean, credit?: string}>}
 */
export async function loadModel(def, ctx) {
  const entry = (await getManifest())[def.id];
  if (entry?.file) {
    try {
      loader ??= new GLTFLoader();
      const gltf = await loader.loadAsync(entry.file);
      return { ...fromGLTF(gltf.scene, entry), source: 'glb', provisional: false, credit: entry.credit };
    } catch (err) {
      console.warn(`[LandingDefy] No se pudo cargar ${entry.file}; se usa el modelo procedural.`, err);
    }
  }
  const built = def.build(ctx);
  return { ...built, source: 'procedural', provisional: def.kind === 'hardware' };
}

/**
 * Convierte un GLB en piezas. Cada nodo hijo directo (o los nombrados en entry.parts) es una pieza.
 * Si el nodo trae extras de glTF { explode:[x,y,z], order, label } se usan; si no, se separa radialmente.
 */
function fromGLTF(scene, entry) {
  const root = new THREE.Group();
  const box = new THREE.Box3().setFromObject(scene);
  const size = box.getSize(new THREE.Vector3());
  const scale = (entry.size ?? 3) / Math.max(size.x, size.y, size.z);
  scene.scale.setScalar(scale);
  scene.position.copy(box.getCenter(new THREE.Vector3()).multiplyScalar(-scale));
  root.add(scene);
  scene.updateMatrixWorld(true);

  const nodes = entry.parts
    ? entry.parts.map((n) => scene.getObjectByName(n)).filter(Boolean)
    : (scene.children.length === 1 ? scene.children[0].children : scene.children);
  const center = new THREE.Vector3();
  const parts = nodes.map((o, i) => {
    o.traverse((m) => { if (m.isMesh) { m.castShadow = m.receiveShadow = true; } });
    const x = o.userData ?? {};
    const c = new THREE.Box3().setFromObject(o).getCenter(new THREE.Vector3());
    const dir = c.sub(center);
    const offset = x.explode
      ? new THREE.Vector3(...x.explode)
      : (dir.lengthSq() > 1e-6 ? dir.normalize() : new THREE.Vector3(0, 1, 0)).multiplyScalar(1.1 / scale);
    return { object: o, offset, rotate: new THREE.Vector3(), scale: 1, order: x.order ?? i % 4, label: x.label ?? null, anchor: new THREE.Vector3() };
  });
  return { root, parts, radius: (Math.max(size.x, size.y, size.z) * scale) * 0.6, floorY: -(size.y * scale) / 2 };
}
