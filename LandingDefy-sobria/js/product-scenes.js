/**
 * Escenas 3D de producto para LandingDefy.
 * Three.js dibuja geometría 3D por pieza; Anime.js controla el progreso mediante scroll.
 * Las geometrías incluidas son modelos visuales propios, NO CAD oficial de los fabricantes.
 * Se pueden sustituir por GLB/GLTF oficiales/licenciados cuando estén disponibles.
 */
import * as THREE from 'three';
import { createTimeline, onScroll } from 'animejs';

const $ = (s, root = document) => root.querySelector(s);
const V = (x, y, z) => new THREE.Vector3(x, y, z);

function material(color, metalness = 0.35, roughness = 0.48) {
  return new THREE.MeshStandardMaterial({ color, metalness, roughness });
}

function roundedBox(w, h, d, radius, mat) {
  // Caja biselada con bevel real, sin depender de texturas externas.
  const shape = new THREE.Shape();
  const x = -w / 2, y = -h / 2;
  shape.moveTo(x + radius, y);
  shape.lineTo(x + w - radius, y); shape.quadraticCurveTo(x + w, y, x + w, y + radius);
  shape.lineTo(x + w, y + h - radius); shape.quadraticCurveTo(x + w, y + h, x + w - radius, y + h);
  shape.lineTo(x + radius, y + h); shape.quadraticCurveTo(x, y + h, x, y + h - radius);
  shape.lineTo(x, y + radius); shape.quadraticCurveTo(x, y, x + radius, y);
  const geo = new THREE.ExtrudeGeometry(shape, { depth: d, bevelEnabled: true, bevelSegments: 2, steps: 1, bevelSize: Math.min(radius * .35, .035), bevelThickness: Math.min(radius * .35, .035) });
  geo.translate(0, 0, -d / 2);
  const mesh = new THREE.Mesh(geo, mat);
  mesh.castShadow = true; mesh.receiveShadow = true;
  return mesh;
}

function addPart(root, mesh, assembled, exploded, name) {
  mesh.position.copy(assembled);
  mesh.userData.assembled = assembled.clone();
  mesh.userData.exploded = exploded.clone();
  mesh.userData.partName = name;
  root.add(mesh);
  return mesh;
}

function boxPart(root, size, pos, exp, color, name, bevel = .035, metal = .35) {
  const mesh = roundedBox(size[0], size[1], size[2], bevel, material(color, metal));
  return addPart(root, mesh, V(...pos), V(...exp), name);
}

function cylinderPart(root, radius, depth, pos, exp, color, name, segments = 24) {
  const mesh = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius, depth, segments), material(color, .58, .3));
  mesh.castShadow = true; mesh.receiveShadow = true;
  return addPart(root, mesh, V(...pos), V(...exp), name);
}

function createFirewall(root) {
  const dark = '#242936', graphite = '#343b49', silver = '#9aa5b4', black = '#111722', green = '#36c58a', gold = '#b7a16a';
  boxPart(root, [3.05, .34, 1.72], [0, 0, 0], [0, -.75, .15], dark, 'Chasis metálico');
  boxPart(root, [3.02, .12, 1.69], [0, .22, 0], [0, 1.0, -.22], '#505968', 'Cubierta superior');
  boxPart(root, [3.08, .32, .09], [0, -.02, .87], [0, -.1, 1.2], graphite, 'Frontal');
  boxPart(root, [3.08, .32, .09], [0, -.02, -.87], [0, -.1, -1.2], graphite, 'Panel trasero');
  // PCB visible en el estado desarmado.
  boxPart(root, [2.48, .055, 1.28], [0, .02, 0], [0, .45, 0], '#176b55', 'Placa electrónica');
  boxPart(root, [.48, .12, .42], [-.5, .12, -.12], [-.9, .85, -.5], '#171d29', 'Procesador de seguridad');
  boxPart(root, [.36, .08, .32], [.45, .1, -.12], [.95, .72, -.5], '#303b4a', 'Memoria');
  boxPart(root, [.62, .08, .5], [.72, .12, .34], [1.15, .8, .55], gold, 'Disipador');
  // Puertos Ethernet frontales: marcos y cavidades negras individuales.
  for (let i = 0; i < 8; i++) {
    const x = -1.27 + i * .36;
    boxPart(root, [.235, .145, .035], [x, -.015, .925], [x * 1.45, -.32, 1.42 + (i % 2) * .12], silver, `Marco RJ45 ${i + 1}`, .012, .65);
    boxPart(root, [.19, .105, .025], [x, -.015, .95], [x * 1.45, -.34, 1.48 + (i % 2) * .12], black, `Puerto RJ45 ${i + 1}`, .008, .2);
    boxPart(root, [.035, .025, .018], [x - .07, -.12, .97], [x * 1.45, -.42, 1.5], green, `LED ${i + 1}`, .006, .2);
  }
  // Rejillas laterales.
  for (let i = 0; i < 9; i++) {
    boxPart(root, [.045, .12, .025], [-1.43 + i * .12, .04, -.89], [-1.7 + i * .14, .32, -1.35], '#111722', `Ventilación ${i + 1}`, .006, .1);
  }
  cylinderPart(root, .28, .1, [-1.02, .12, -.3], [-1.35, .65, -.5], '#222b38', 'Ventilador', 32);
  cylinderPart(root, .17, .12, [-1.02, .18, -.3], [-1.35, .75, -.5], '#a7b4c4', 'Rotor', 8);
}

function createArubaSwitch(root) {
  const dark = '#252d38', silver = '#9da9b8', black = '#111722', green = '#39c58b', blue = '#5e8fe8';
  boxPart(root, [3.55, .32, 1.72], [0, 0, 0], [0, -.78, .12], dark, 'Chasis switch 1U');
  boxPart(root, [3.5, .1, 1.68], [0, .21, 0], [0, .95, -.2], '#586373', 'Cubierta superior');
  boxPart(root, [3.58, .3, .08], [0, -.01, .88], [0, -.12, 1.22], '#343d4b', 'Panel frontal');
  boxPart(root, [3.0, .045, 1.32], [0, .035, 0], [0, .52, 0], '#17634f', 'PCB del switch');
  boxPart(root, [.48, .12, .42], [-.25, .12, -.1], [-.75, .86, -.45], '#1a2230', 'ASIC de switching');
  boxPart(root, [.52, .1, .38], [.62, .12, -.12], [.95, .78, -.52], '#a5aeb9', 'Disipador ASIC');
  for (let i = 0; i < 24; i++) {
    const x = -1.62 + (i % 12) * .285;
    const y = i < 12 ? .035 : -.105;
    boxPart(root, [.22, .105, .025], [x, y, .93], [x * 1.35, (i % 2 ? .5 : -.45), 1.42 + (i % 3) * .08], silver, `Marco Ethernet ${i + 1}`, .008, .65);
    boxPart(root, [.18, .075, .022], [x, y, .95], [x * 1.35, (i % 2 ? .5 : -.45), 1.48 + (i % 3) * .08], black, `Puerto Ethernet ${i + 1}`, .006, .1);
    boxPart(root, [.025, .018, .014], [x - .07, y - .065, .96], [x * 1.35, (i % 2 ? .5 : -.45), 1.5], green, `LED Ethernet ${i + 1}`, .004, .1);
  }
  for (let i = 0; i < 4; i++) {
    boxPart(root, [.19, .11, .04], [.95 + i * .24, -.02, .93], [1.3 + i * .28, -.45, 1.3], blue, `Bahía SFP ${i + 1}`, .01, .6);
  }
  cylinderPart(root, .2, .08, [-1.25, .12, -.38], [-1.5, .65, -.55], '#252e3b', 'Ventilador A', 32);
  cylinderPart(root, .2, .08, [1.25, .12, -.38], [1.5, .65, -.55], '#252e3b', 'Ventilador B', 32);
  boxPart(root, [.42, .16, .56], [1.35, .08, -.42], [1.65, .8, -.7], '#aab4c0', 'Fuente de alimentación');
}


function createArubaAp(root) {
  const white = '#e7ebef', shell = '#c5ccd5', dark = '#222b38', green = '#37c98a', gold = '#b9a36a';
  // Punto de acceso de techo de formato circular. La geometría es genérica: no representa un SKU concreto.
  const lower = new THREE.Mesh(new THREE.CylinderGeometry(.82, .84, .16, 64), material(shell, .24, .58));
  lower.position.set(0, 0, 0); lower.userData.assembled = V(0, 0, 0); lower.userData.exploded = V(0, -.72, 0); lower.userData.partName = 'Base del access point'; lower.castShadow = true; root.add(lower);
  const upper = new THREE.Mesh(new THREE.CylinderGeometry(.84, .82, .18, 64), material(white, .12, .38));
  upper.position.set(0, .17, 0); upper.userData.assembled = V(0, .17, 0); upper.userData.exploded = V(0, 1.05, 0); upper.userData.partName = 'Cubierta superior'; upper.castShadow = true; root.add(upper);
  const mounting = new THREE.Mesh(new THREE.CylinderGeometry(.5, .5, .08, 48), material('#737f8d', .72, .35));
  mounting.position.set(0, -.14, 0); mounting.userData.assembled = V(0, -.14, 0); mounting.userData.exploded = V(0, -1.05, -.25); mounting.userData.partName = 'Soporte de montaje'; root.add(mounting);
  const pcb = new THREE.Mesh(new THREE.CylinderGeometry(.64, .64, .055, 48), material('#176b55', .28, .62));
  pcb.position.set(0, .03, 0); pcb.userData.assembled = V(0, .03, 0); pcb.userData.exploded = V(0, .62, .25); pcb.userData.partName = 'Placa electrónica'; root.add(pcb);
  // Antenas internas distribuidas alrededor del perímetro.
  for (let i = 0; i < 8; i++) {
    const a = i * Math.PI / 4;
    const antenna = new THREE.Mesh(new THREE.BoxGeometry(.075, .24, .19), material('#d5b56f', .55, .35));
    antenna.position.set(Math.cos(a) * .48, .13, Math.sin(a) * .48); antenna.rotation.y = -a;
    antenna.userData.assembled = antenna.position.clone(); antenna.userData.exploded = V(Math.cos(a) * 1.18, .62 + (i % 2) * .22, Math.sin(a) * 1.18); antenna.userData.partName = `Antena interna ${i + 1}`; root.add(antenna);
  }
  const soc = new THREE.Mesh(new THREE.BoxGeometry(.28, .11, .28), material('#252e3b', .55, .3));
  soc.position.set(0, .12, 0); soc.userData.assembled = V(0, .12, 0); soc.userData.exploded = V(0, 1.0, .62); soc.userData.partName = 'Procesador de red'; root.add(soc);
  const heatsink = new THREE.Mesh(new THREE.BoxGeometry(.4, .06, .32), material(gold, .8, .28));
  heatsink.position.set(.02, .22, -.03); heatsink.userData.assembled = V(.02, .22, -.03); heatsink.userData.exploded = V(.3, 1.28, .65); heatsink.userData.partName = 'Disipador'; root.add(heatsink);
  const port = new THREE.Mesh(new THREE.BoxGeometry(.34, .15, .25), material(dark, .45, .42));
  port.position.set(.42, -.03, -.42); port.userData.assembled = V(.42, -.03, -.42); port.userData.exploded = V(1.05, -.35, -.85); port.userData.partName = 'Puerto Ethernet / PoE'; root.add(port);
  const led = new THREE.Mesh(new THREE.SphereGeometry(.035, 16, 12), new THREE.MeshBasicMaterial({ color: green }));
  led.position.set(0, .27, .78); led.userData.assembled = V(0, .27, .78); led.userData.exploded = V(0, .82, 1.1); led.userData.partName = 'Indicador LED'; root.add(led);
  const ring = new THREE.Mesh(new THREE.TorusGeometry(.72, .012, 8, 96), new THREE.MeshBasicMaterial({ color: '#58c8df', transparent: true, opacity: .7 }));
  ring.rotation.x = Math.PI / 2; ring.position.y = .27; ring.userData.assembled = V(0, .27, 0); ring.userData.exploded = V(0, 1.6, 0); ring.userData.partName = 'Cobertura inalámbrica · visual'; ring.userData.isRing = true; root.add(ring);
}

function createEndpoint(root) {
  const graphite = '#252b36', silver = '#aeb8c5', black = '#101722', purple = '#8056df', green = '#39c58b';
  // Laptop de referencia como endpoint protegido (no es hardware SentinelOne).
  boxPart(root, [2.35, .12, 1.55], [0, .1, -.12], [0, .78, -.3], graphite, 'Base del endpoint');
  boxPart(root, [2.28, .075, 1.48], [0, .2, -.12], [0, .95, -.3], '#aab5c3', 'Cubierta de teclado');
  boxPart(root, [2.0, .035, 1.16], [0, .255, -.12], [0, 1.05, -.3], '#303b4b', 'Teclado');
  boxPart(root, [1.25, .018, .62], [0, .28, -.12], [0, 1.15, -.3], '#151d2a', 'Trackpad');
  // Pantalla y marco.
  boxPart(root, [2.35, 1.42, .09], [0, .88, -.86], [0, 1.85, -1.35], graphite, 'Marco de pantalla');
  boxPart(root, [2.17, 1.24, .025], [0, .88, -.805], [0, 1.9, -1.42], '#17142b', 'Panel de pantalla');
  // Componentes internos separados en la animación.
  boxPart(root, [.72, .055, .62], [-.35, .38, -.1], [-.95, .95, .1], '#176b55', 'Placa base');
  boxPart(root, [.3, .09, .3], [-.42, .46, -.1], [-1.2, 1.3, .18], '#262d3a', 'CPU');
  boxPart(root, [.42, .06, .24], [.45, .37, -.1], [1.0, .95, .2], '#8793a2', 'SSD NVMe');
  cylinderPart(root, .24, .055, [.78, .38, .25], [1.35, .85, .55], '#303c4d', 'Ventilador de enfriamiento', 32);
  // Anillo de seguridad como capa visual de software, no como pieza física.
  const ring = new THREE.Mesh(new THREE.TorusGeometry(1.55, .018, 8, 96), new THREE.MeshBasicMaterial({ color: purple, transparent: true, opacity: .8 }));
  ring.rotation.x = Math.PI / 2.7; ring.position.set(0, .3, 0); ring.userData.assembled = V(0, .3, 0); ring.userData.exploded = V(0, 1.7, 0); ring.userData.partName = 'Capa visual Singularity'; ring.userData.isRing = true; root.add(ring);
  // Nodos endpoint.
  for (let i = 0; i < 6; i++) {
    const a = i / 6 * Math.PI * 2;
    const node = new THREE.Mesh(new THREE.SphereGeometry(.055, 16, 12), new THREE.MeshBasicMaterial({ color: green }));
    node.position.set(Math.cos(a) * 1.65, .35, Math.sin(a) * 1.65);
    node.userData.assembled = node.position.clone(); node.userData.exploded = node.position.clone().multiplyScalar(1.35).add(V(0, .5, 0)); node.userData.partName = `Endpoint conectado ${i + 1}`; root.add(node);
  }
}

function createBackup(root) {
  const dark = '#252d39', graphite = '#3c4654', silver = '#aab4c0', black = '#101722', green = '#35c878';
  boxPart(root, [2.65, 1.05, 1.55], [0, 0, 0], [0, -.8, .1], dark, 'Chasis de backup');
  boxPart(root, [2.58, .09, 1.48], [0, .58, 0], [0, 1.05, -.25], '#596474', 'Cubierta del servidor');
  boxPart(root, [2.68, .88, .08], [0, .02, .8], [0, -.2, 1.2], graphite, 'Frontal del servidor');
  boxPart(root, [2.1, .06, 1.2], [0, .2, -.05], [0, .8, -.25], '#176b55', 'Placa base del servidor');
  for (let i = 0; i < 8; i++) {
    const x = -1.12 + i * .32;
    boxPart(root, [.25, .52, .48], [x, .05, .35], [x * 1.25, .9 + (i % 2) * .2, .75], silver, `Unidad de almacenamiento ${i + 1}`, .025, .55);
    boxPart(root, [.18, .12, .025], [x, .05, .6], [x * 1.25, .95 + (i % 2) * .2, .95], black, `Frontal de unidad ${i + 1}`, .008, .2);
    boxPart(root, [.035, .025, .014], [x - .06, .05, .62], [x * 1.25, 1.05 + (i % 2) * .2, 1.0], green, `LED de unidad ${i + 1}`, .004, .1);
  }
  boxPart(root, [.55, .18, .45], [-.35, .38, -.25], [-.75, .9, -.55], '#252c38', 'Controladora de almacenamiento');
  boxPart(root, [.45, .16, .38], [.45, .36, -.2], [.8, .85, -.55], '#a4afbd', 'Módulo de memoria');
  cylinderPart(root, .22, .12, [-.92, .3, -.45], [-1.2, .75, -.7], '#293443', 'Ventilador de servidor', 32);
  // Copias: tres volúmenes de datos representados como unidades independientes.
  for (let i = 0; i < 3; i++) {
    const disk = new THREE.Mesh(new THREE.CylinderGeometry(.32, .32, .12, 40), material(i === 2 ? '#38b978' : '#8995a5', .55, .28));
    disk.rotation.x = Math.PI / 2; disk.position.set(-.72 + i * .72, 1.1, -.1); disk.userData.assembled = disk.position.clone(); disk.userData.exploded = V(-1.4 + i * 1.4, 2.0 + (i % 2) * .35, -.1); disk.userData.partName = `Copia de respaldo ${i + 1}`; root.add(disk);
  }
}

function createVulnerabilityScene(root) {
  const dark = '#222a36', silver = '#aab5c3', purple = '#8b5cf6', cyan = '#35c9dc', red = '#f07878';
  // Rack de infraestructura realista como conjunto de activos a evaluar.
  boxPart(root, [2.2, 3.0, .18], [0, 0, -.58], [0, -1.0, -.9], '#151c28', 'Bastidor de infraestructura');
  for (let i = 0; i < 4; i++) {
    const y = 1.05 - i * .72;
    boxPart(root, [1.92, .48, .95], [0, y, -.08], [0, y + (i - 1.5) * .42, -.8], i % 2 ? '#343e4d' : '#252f3c', `Activo de red ${i + 1}`);
    for (let p = 0; p < 8; p++) boxPart(root, [.12, .11, .035], [-.76 + p * .21, y, .42], [-1.1 + p * .28, y + .5, .85], silver, `Interfaz ${i + 1}.${p + 1}`, .006, .55);
  }
  // Capas de escaneo y hallazgos, visuales (no son hardware ni resultados reales).
  for (let i = 0; i < 3; i++) {
    const ring = new THREE.Mesh(new THREE.TorusGeometry(1.0 + i * .3, .012, 8, 96), new THREE.MeshBasicMaterial({ color: [cyan, purple, red][i], transparent: true, opacity: .62 }));
    ring.rotation.x = Math.PI / 2; ring.position.y = -.55 + i * .5; ring.userData.assembled = ring.position.clone(); ring.userData.exploded = V(0, ring.position.y + 1.1 + i * .3, .4); ring.userData.partName = `Anillo de escaneo ${i + 1}`; ring.userData.isRing = true; root.add(ring);
  }
  const positions = [[-1.25, 1.45, .55], [1.3, .65, .5], [-1.25, -.65, .5], [1.2, -1.25, .5]];
  positions.forEach((p, i) => {
    const node = new THREE.Mesh(new THREE.IcosahedronGeometry(.12, 1), new THREE.MeshStandardMaterial({ color: [red, '#f0b35e', cyan, purple][i], emissive: [red, '#f0b35e', cyan, purple][i], emissiveIntensity: .28 }));
    node.position.copy(V(...p)); node.userData.assembled = V(...p); node.userData.exploded = V(p[0] * 1.55, p[1] * 1.5, p[2] + 1.0); node.userData.partName = `Hallazgo visual ${i + 1}`; root.add(node);
  });
}

const builders = {
  firewall: createFirewall,
  'aruba-ap': createArubaAp,
  endpoint: createEndpoint,
  backup: createBackup,
  vulnerabilities: createVulnerabilityScene,
};

function makeStage(stage, chapter, mobile, staticOnly = false) {
  const kind = chapter.dataset.modelKind;
  if (!builders[kind]) return null;
  stage.classList.add('stage--3d');
  const oldIso = $('.iso', stage);
  if (oldIso) oldIso.hidden = true;
  const canvas = document.createElement('canvas');
  canvas.className = 'product-canvas';
  canvas.setAttribute('aria-hidden', 'true');
  stage.prepend(canvas);

  const scene = new THREE.Scene();
  scene.fog = new THREE.FogExp2(0x100a25, .055);
  const camera = new THREE.PerspectiveCamera(32, 1, .1, 100);
  camera.position.set(4.4, 3.0, 5.8);
  camera.lookAt(0, 0, 0);
  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: 'high-performance' });
  } catch (error) {
    console.warn('[LandingDefy] WebGL no disponible; se conserva la ilustración de respaldo.', error);
    canvas.remove(); stage.classList.remove('stage--3d');
    if (oldIso) oldIso.hidden = false;
    return null;
  }
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, mobile ? 1.35 : 1.8));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.18;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;

  scene.add(new THREE.HemisphereLight(0xcbd7ff, 0x17102d, 2.05));
  const key = new THREE.DirectionalLight(0xffffff, 3.2); key.position.set(4, 7, 5); key.castShadow = true; scene.add(key);
  const rim = new THREE.PointLight(0x7c4dff, 42, 10); rim.position.set(-4, 1.8, -3); scene.add(rim);
  const cyan = new THREE.PointLight(0x27d8e8, 24, 8); cyan.position.set(3, -1.5, 3); scene.add(cyan);
  const floor = new THREE.Mesh(new THREE.CircleGeometry(2.7, 64), new THREE.MeshBasicMaterial({ color: 0x160d31, transparent: true, opacity: .28 }));
  floor.rotation.x = -Math.PI / 2; floor.position.y = -1.75; scene.add(floor);
  const model = new THREE.Group(); scene.add(model);
  builders[kind](model);
  model.scale.setScalar(kind === 'endpoint' ? .86 : kind === 'vulnerabilities' ? .72 : kind === 'aruba-ap' ? 1.18 : .9);
  model.rotation.x = -.08;

  const resize = () => {
    const w = Math.max(1, stage.clientWidth), h = Math.max(1, stage.clientHeight);
    renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix();
  };
  const ro = new ResizeObserver(resize); ro.observe(stage); resize();

  let visible = true;
  let progress = 0;
  const update = (p) => {
    progress = Math.max(0, Math.min(1, p));
    // Entrada: disperso -> ensamblado. Centro: producto íntegro. Salida: explosión progresiva.
    const explode = progress < .22 ? 1 - progress / .22 : progress < .57 ? 0 : (progress - .57) / .43;
    model.rotation.y = -.28 + Math.max(0, Math.min(1, (progress - .2) / .37)) * .5;
    model.rotation.x = -.08 + Math.sin(progress * Math.PI) * .08;
    model.children.forEach((part) => {
      if (!part.userData.assembled || !part.userData.exploded) return;
      const a = part.userData.assembled, b = part.userData.exploded;
      part.position.copy(a).lerp(b, THREE.MathUtils.smoothstep(explode, 0, 1));
      if (part.userData.isRing) part.rotation.z = progress * .65;
    });
    if (visible) render();
  };
  const render = () => renderer.render(scene, camera);
  const io = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    if (visible) render();
  }, { rootMargin: '180px' });
  io.observe(stage);

  const proxy = { progress: 0 };
  const tl = staticOnly ? null : createTimeline({
    defaults: { ease: 'linear' },
    autoplay: onScroll({
      target: chapter,
      enter: mobile ? 'bottom top' : 'top top',
      leave: mobile ? 'top bottom' : 'bottom bottom',
      sync: .68,
    }),
  }).add(proxy, {
    progress: [0, 1], duration: 1000,
    onUpdate: () => update(proxy.progress),
  }, 0);
  update(staticOnly ? .38 : 0);

  return () => {
    io.disconnect(); ro.disconnect();
    if (tl) tl.pause(); renderer.dispose();
    scene.traverse((obj) => {
      if (obj.geometry) obj.geometry.dispose();
      if (obj.material) (Array.isArray(obj.material) ? obj.material : [obj.material]).forEach((m) => m.dispose());
    });
    canvas.remove(); stage.classList.remove('stage--3d');
    if (oldIso) oldIso.hidden = false;
  };
}

export function productScenes({ mobile, staticOnly = false }) {
  const cleanups = [];
  document.querySelectorAll('.chapter[data-model-kind]').forEach((chapter) => {
    const stage = $('.stage', chapter);
    if (!stage) return;
    const cleanup = makeStage(stage, chapter, mobile, staticOnly);
    if (cleanup) cleanups.push(cleanup);
  });
  return () => cleanups.forEach((fn) => fn());
}
