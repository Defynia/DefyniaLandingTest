// Etiquetas técnicas en SVG sobre el canvas: punto en la pieza + línea guía + texto.
// Se recalculan solo cuando cambia el progreso (no hay bucle continuo).
import * as THREE from 'three';

const NS = 'http://www.w3.org/2000/svg';
const tmp = new THREE.Vector3();

export class Labels {
  constructor(stage, parts) {
    this.items = parts.filter((p) => p.label);
    this.svg = document.createElementNS(NS, 'svg');
    this.svg.setAttribute('class', 'tech-labels');
    this.svg.setAttribute('aria-hidden', 'true');
    this.nodes = this.items.map((p) => {
      const g = document.createElementNS(NS, 'g');
      g.innerHTML = '<line/><circle r="3.5"/><circle class="ring" r="8"/><rect class="plate" rx="6" height="22"/><text/>';
      g.querySelector('text').textContent = p.label;
      this.svg.appendChild(g);
      return g;
    });
    stage.appendChild(this.svg);
  }

  /** opacityOf(part) → 0–1: solo se dibujan y se acomodan las etiquetas visibles. */
  update(camera, width, height, opacityOf) {
    const ops = this.items.map((p) => opacityOf(p));
    this.nodes.forEach((g, i) => { g.style.opacity = ops[i].toFixed(3); });
    if (ops.every((o) => o < 0.01)) return;
    this.svg.setAttribute('viewBox', `0 0 ${width} ${height}`);
    // 1) Proyectar cada pieza a pantalla y decidir el lado de su etiqueta.
    const placed = this.items.map((p, i) => ({ p, i })).filter(({ i }) => ops[i] >= 0.01).map(({ p, i }) => {
      p.object.localToWorld(tmp.copy(p.anchor));
      tmp.project(camera);
      const x = (tmp.x * 0.5 + 0.5) * width;
      const y = (-tmp.y * 0.5 + 0.5) * height;
      const text = this.nodes[i].lastChild;
      const tw = (text.__w ||= text.getComputedTextLength() || p.label.length * 8) + 14; // ancho real del texto
      const right = x >= width / 2;
      // La etiqueta sale hacia el borde más cercano sin salirse del canvas.
      const lx = right ? Math.min(x + 44, width - tw) : Math.max(x - 44, tw);
      return { i, x, y, right, lx, ly: y - 24 };
    });
    // 2) Evitar que se encimen: separación vertical mínima de 28 px (placa de 22 px + aire).
    let prev = -Infinity;
    placed.sort((a, b) => a.ly - b.ly).forEach((q) => {
      q.ly = Math.max(q.ly, prev + 28, 16);
      prev = q.ly;
    });
    placed.forEach(({ i, x, y, right, lx, ly }) => {
      ly = Math.min(height - 10, ly);
      const [line, dot, ring, plate, text] = this.nodes[i].children;
      line.setAttribute('x1', x); line.setAttribute('y1', y);
      line.setAttribute('x2', lx); line.setAttribute('y2', ly);
      dot.setAttribute('cx', x); dot.setAttribute('cy', y);
      ring.setAttribute('cx', x); ring.setAttribute('cy', y);
      text.setAttribute('x', lx + (right ? 6 : -6));
      text.setAttribute('y', ly + 4);
      text.setAttribute('text-anchor', right ? 'start' : 'end');
      // Placa detrás del texto: legible sobre piezas claras u oscuras.
      const w = text.__w + 12; // el texto empieza a 6 px de la línea: 6 px de margen a cada lado
      plate.setAttribute('width', w); plate.setAttribute('y', ly - 11);
      plate.setAttribute('x', right ? lx : lx - w);
    });
  }

  dispose() { this.svg.remove(); }
}
