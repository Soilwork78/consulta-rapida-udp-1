// Cuerpo continuo por secciones elípticas (loft) y ropa que lo cubre.
// Cada sección: [x, cy, cz, ry, rz]. El cuerpo corre a lo largo de X.
import * as THREE from 'three';

// Interpolación cúbica de Hermite (Catmull-Rom no uniforme) sobre muestras ordenadas.
function interp(xs, vs) {
  const n = xs.length;
  const m = vs.map((v, i) => i === 0 ? (vs[1] - v) / (xs[1] - xs[0]) : i === n - 1 ? (v - vs[n - 2]) / (xs[n - 1] - xs[n - 2]) : (vs[i + 1] - vs[i - 1]) / (xs[i + 1] - xs[i - 1]));
  return x => {
    if (x <= xs[0]) return vs[0];
    if (x >= xs[n - 1]) return vs[n - 1];
    let i = 0; while (x > xs[i + 1]) i++;
    const h = xs[i + 1] - xs[i], t = (x - xs[i]) / h, t2 = t * t, t3 = t2 * t;
    return (2 * t3 - 3 * t2 + 1) * vs[i] + (t3 - 2 * t2 + t) * h * m[i] + (-2 * t3 + 3 * t2) * vs[i + 1] + (t3 - t2) * h * m[i + 1];
  };
}

export function bodyShape(sections) {
  const s = [...sections].sort((a, b) => a[0] - b[0]);
  const xs = s.map(r => r[0]);
  const f = [1, 2, 3, 4].map(k => interp(xs, s.map(r => r[k])));
  return { x0: xs[0], x1: xs[xs.length - 1], at: x => ({ cy: f[0](x), cz: f[1](x), ry: f[2](x), rz: f[3](x) }) };
}

// Superficie: θ = 0 arriba (+Y), crece hacia +Z.
function surface(shape, { x0, x1, off = 0, edge0 = null, edge1 = null, nx = 140, nt = 72, caps = true }) {
  const pos = [], uv = [], idx = [];
  for (let j = 0; j <= nt; j++) {
    const th = (j / nt) * Math.PI * 2;
    const a = edge0 ? x0 + edge0(th) : x0, b = edge1 ? x1 + edge1(th) : x1;
    for (let i = 0; i <= nx; i++) {
      const x = a + (b - a) * (i / nx), c = shape.at(x);
      let ry = c.ry + off, rz = c.rz + off;
      if (caps) { // redondea los extremos para que no queden cortes
        const e0 = Math.min(1, (x - shape.x0) / 6), e1 = Math.min(1, (shape.x1 - x) / 6);
        const k = Math.sqrt(Math.max(0.02, Math.min(e0, e1) * (2 - Math.min(e0, e1))));
        ry *= k; rz *= k;
      }
      pos.push(x, c.cy + Math.cos(th) * ry, c.cz + Math.sin(th) * rz);
      uv.push(i / nx, j / nt);
    }
  }
  const w = nx + 1;
  for (let j = 0; j < nt; j++) for (let i = 0; i < nx; i++) { const a = j * w + i; idx.push(a, a + w, a + 1, a + 1, a + w, a + w + 1); }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx); g.computeVertexNormals();
  return g;
}

export function makeBody(shape, material) {
  const m = new THREE.Mesh(surface(shape, { x0: shape.x0, x1: shape.x1 }), material);
  m.castShadow = m.receiveShadow = true; return m;
}

// Tela (bata o sábana) sobre un tramo del cuerpo, con borde ondulado y arrugas suaves.
export function makeCloth(shape, { x0, x1, color = 0x9cc3dc, off = 0.45, wave0 = 0, wave1 = 0, pattern = 'dots' } = {}) {
  const g = surface(shape, { x0, x1, off, caps: false, nx: 90, nt: 72,
    edge0: wave0 ? th => wave0 * Math.sin(th * 3 + 1) : null, edge1: wave1 ? th => wave1 * Math.sin(th * 4) : null });
  // arrugas: pequeño desplazamiento a lo largo de la normal
  const p = g.attributes.position, nrm = g.attributes.normal;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
    const d = 0.25 * Math.sin(x * 0.55 + z * 0.3) * Math.sin(z * 0.8 - x * 0.2) + 0.12 * Math.sin(x * 1.7 + y);
    p.setXYZ(i, x + nrm.getX(i) * d, y + nrm.getY(i) * d, z + nrm.getZ(i) * d);
  }
  g.computeVertexNormals();
  const c = document.createElement('canvas'); c.width = c.height = 256;
  const x = c.getContext('2d');
  x.fillStyle = '#' + new THREE.Color(color).getHexString(); x.fillRect(0, 0, 256, 256);
  x.fillStyle = 'rgba(255,255,255,0.35)';
  if (pattern === 'dots') for (let i = 0; i < 16; i++) for (let j = 0; j < 16; j++) { x.beginPath(); x.arc(i * 16 + (j % 2) * 8 + 4, j * 16 + 4, 2.2, 0, Math.PI * 2); x.fill(); }
  else { x.fillStyle = 'rgba(120,140,160,0.12)'; for (let i = 0; i < 256; i += 8) x.fillRect(0, i, 256, 1); }
  const tex = new THREE.CanvasTexture(c); tex.wrapS = tex.wrapT = THREE.RepeatWrapping; tex.repeat.set(5, 9); tex.colorSpace = THREE.SRGBColorSpace;
  const m = new THREE.Mesh(g, new THREE.MeshPhysicalMaterial({ map: tex, roughness: 0.95, sheen: 0.2, sheenColor: 0xdfe9f2, side: THREE.DoubleSide }));
  m.castShadow = m.receiveShadow = true; return m;
}
