// Globo de puntos con arcos de conexión (referencia: el globo de los videos, en morado y turquesa sobre blanco).
import * as THREE from 'three';

export function mountGlobe(canvas, { reduce, isPaused = () => false }) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(35, 1, .1, 100);
  camera.position.z = 7.4;
  const globe = new THREE.Group();
  globe.rotation.set(.35, -.6, .12);
  scene.add(globe);

  // puntos en esfera (Fibonacci); el ruido barato agrupa puntos en "masas" para que no parezca una malla perfecta
  const N = innerWidth < 700 ? 5000 : 9000, R = 1.6;
  const pos = [], col = [];
  const cA = new THREE.Color('#6d28d9'), cB = new THREE.Color('#00c2a8'), cSea = new THREE.Color('#d6caf6'), tmp = new THREE.Color();
  for (let i = 0; i < N; i++) {
    const y = 1 - (i / (N - 1)) * 2, r = Math.sqrt(1 - y * y), th = i * 2.399963;
    const x = Math.cos(th) * r, z = Math.sin(th) * r;
    const land = Math.sin(x * 4.1 + 1.3) * Math.cos(y * 3.3 - z * 2.2) + Math.sin(z * 5.7 + y * 1.9) * .6;
    pos.push(x * R, y * R, z * R);
    // tierra en morado (algunos puntos turquesa), mar en lila claro para que se lea la esfera completa
    if (land < .05) tmp.copy(cSea); else tmp.copy(cA).lerp(cB, Math.random() < .12 ? 1 : 0);
    col.push(tmp.r, tmp.g, tmp.b);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  // sin cuerpo: los puntos de la cara frontal van plenos y los de atrás se desvanecen, así se lee la esfera sobre blanco
  globe.add(new THREE.Points(g, new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, vertexColors: true,
    uniforms: { px: { value: 3.2 * Math.min(devicePixelRatio, 2) } },
    vertexShader: `uniform float px; varying vec3 vColor; varying float vA;
      void main(){
        vColor = color;
        float facing = normalize(normalMatrix * position).z;
        vA = mix(.1, 1., smoothstep(-.15, .35, facing));
        vec4 mv = modelViewMatrix * vec4(position, 1.);
        gl_PointSize = px * (7.4 / -mv.z) * mix(.7, 1., vA);
        gl_Position = projectionMatrix * mv;
      }`,
    fragmentShader: `varying vec3 vColor; varying float vA;
      void main(){
        float d = length(gl_PointCoord - .5);
        if (d > .5) discard;
        gl_FragColor = vec4(vColor, vA * smoothstep(.5, .35, d));
      }`,
  })));

  // oclusor invisible: se pinta después de los puntos (no los tapa) y antes de los arcos, para esconder los arcos traseros
  const occluder = new THREE.Mesh(new THREE.SphereGeometry(R * .99, 48, 48), new THREE.MeshBasicMaterial({ colorWrite: false, transparent: true })); // transparente: así respeta renderOrder frente a los puntos
  occluder.renderOrder = 1;
  globe.add(occluder);

  // arcos cortos entre ciudades aleatorias; cada uno se dibuja y se borra en bucle
  const arcs = [];
  const rnd = () => new THREE.Vector3().randomDirection().multiplyScalar(R);
  for (let i = 0; i < 12; i++) {
    const a = rnd(), b = rnd(), ang = a.angleTo(b);
    if (ang < .4 || ang > 1.3) { i--; continue; }
    const mid = a.clone().add(b).normalize().multiplyScalar(R * (1.08 + ang * .12));
    const pts = new THREE.QuadraticBezierCurve3(a, mid, b).getPoints(64);
    const line = new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts),
      new THREE.LineBasicMaterial({ color: i % 3 ? '#00c2a8' : '#6d28d9', transparent: true, opacity: .9 }));
    line.renderOrder = 2;
    line.userData = { off: Math.random() * 4, speed: .25 + Math.random() * .25 };
    globe.add(line);
    arcs.push(line);
  }

  function resize() {
    const s = canvas.getBoundingClientRect();
    renderer.setSize(s.width, s.height, false);
    camera.aspect = s.width / s.height;
    camera.updateProjectionMatrix();
  }
  resize();
  addEventListener('resize', resize);

  let mx = 0, my = 0;
  addEventListener('pointermove', (e) => { mx = e.clientX / innerWidth - .5; my = e.clientY / innerHeight - .5; }, { passive: true });

  const draw = (t) => {
    globe.rotation.y += reduce ? 0 : .0012;
    globe.rotation.x += ((.35 + my * .25) - globe.rotation.x) * .04;
    scene.rotation.y += (mx * .3 - scene.rotation.y) * .04;
    for (const l of arcs) {
      const k = ((t / 1000) * l.userData.speed + l.userData.off) % 2; // 0–1 dibuja, 1–2 borra
      const n = 65;
      l.geometry.setDrawRange(k < 1 ? 0 : Math.floor((k - 1) * n), k < 1 ? Math.floor(k * n) : n);
    }
    renderer.render(scene, camera);
  };

  if (reduce) { draw(2500); return; }
  let visible = true;
  new IntersectionObserver(([e]) => { visible = e.isIntersecting; }).observe(canvas);
  let clock = 0, last = 0;
  renderer.setAnimationLoop((t) => {
    const dt = t - last; last = t;
    if (!visible || isPaused()) return; // el botón «Pausar animación» congela el globo
    clock += dt;
    draw(clock);
  });
}
