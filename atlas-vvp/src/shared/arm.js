// Brazo del paciente extendido en supinación (palma arriba), en centímetros, con la mano real (GLB).
// Hombro hacia −X, mano hacia +X; fosa antecubital en x ≈ 0; lado radial (pulgar, vena cefálica) hacia +Z.
// En la zona de trabajo (x de −10 a 8 cm) la sección es constante: ry × rz, así los insumos y las venas
// que se apoyan en la piel no cambian de lugar.
import * as THREE from 'three';
import { createHand } from './hands.js';
import { orientHand } from './procedure.js';

const ss = (a, b, x) => { const t = THREE.MathUtils.clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
// interpolación suave entre puntos de control [x, valor]
const prof = pts => x => {
  if (x <= pts[0][0]) return pts[0][1];
  for (let i = 1; i < pts.length; i++) if (x <= pts[i][0]) { const [x0, v0] = pts[i - 1], [x1, v1] = pts[i]; return v0 + (v1 - v0) * ss(x0, x1, x); }
  return pts[pts.length - 1][1];
};

export async function buildArm({ skin, RY = 3.4, RZ = 4, base = 0.6, x0 = -44, xw = 24 } = {}) {
  const group = new THREE.Group();
  // perfiles anatómicos: brazo (bíceps), codo, masa flexora del antebrazo y muñeca aplanada
  const ry = prof([[x0, RY * 1.12], [-22, RY * 1.16], [-12, RY], [8, RY], [12, RY * 1.04], [xw - 4, RY * 0.62], [xw, RY * 0.56]]);
  const rz = prof([[x0, RZ * 1.12], [-22, RZ * 1.14], [-12, RZ], [8, RZ], [12, RZ * 1.05], [xw - 4, RZ * 0.76], [xw, RZ * 0.72]]);
  const cy = x => base + ry(x);
  const end = x => { const k = Math.min(1, (x - x0) / 5); return Math.sqrt(Math.max(0, 1 - (1 - k) ** 2)); }; // cierre redondeado del hombro
  const nx = 200, nt = 96, pos = [], idx = [];
  for (let i = 0; i <= nx; i++) {
    const x = x0 + (xw + 0.6 - x0) * i / nx, e = end(x);
    for (let j = 0; j <= nt; j++) {
      const a = j / nt * Math.PI * 2;
      // sección: elipse con la cara posterior algo aplanada (apoyada en la cama)
      const c = Math.cos(a), s = Math.sin(a);
      const flat = c < 0 ? 1 - 0.18 * c * c : 1;
      pos.push(x, cy(x) + ry(x) * c * flat * e, rz(x) * s * e);
    }
  }
  for (let i = 0; i < nx; i++) for (let j = 0; j < nt; j++) { const a = i * (nt + 1) + j, b = a + nt + 1; idx.push(a, a + 1, b, b, a + 1, b + 1); }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(idx); g.computeVertexNormals();
  const mesh = new THREE.Mesh(g, skin); mesh.castShadow = true; mesh.receiveShadow = true; group.add(mesh);

  // mano izquierda del paciente, palma arriba, dedos relajados
  const hand = await createHand('left', { scale: 92, material: skin });
  hand.setPose({ thumb: 0.25, index: 0.3, middle: 0.34, ring: 0.4, pinky: 0.46, thumbIn: 0.05 });
  hand.root.quaternion.copy(orientHand(hand, [1, 0.02, 0], [0, 1, 0]));
  hand.root.position.set(xw - 0.4, cy(xw) - 0.15, 0);
  hand.root.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
  group.add(hand.root);

  const top = (z, x = 0) => { const r = rz(x), h = ry(x); return cy(x) + h * Math.sqrt(Math.max(0, 1 - (z / r) ** 2)); };
  return { group, mesh, hand, top, ry, rz, cy };
}
