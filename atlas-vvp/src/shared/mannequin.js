// Maniquí de simulación (cabeza, cuello y tórax), en centímetros. Estilo "simulador clínico":
// rasgos suaves, sin parecerse a ninguna persona real. Mira hacia +Z, arriba = +Y.
import * as THREE from 'three';
import { mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';

const g2 = (x, y, cx, cy, sx, sy) => Math.exp(-(((x - cx) / sx) ** 2 + ((y - cy) / sy) ** 2));

export const MANNEQUIN_SKIN = () => new THREE.MeshPhysicalMaterial({
  color: 0xe2b896, roughness: 0.5, sheen: 0.4, sheenColor: new THREE.Color(0xffe0cc), sheenRoughness: 0.6, clearcoat: 0.12, clearcoatRoughness: 0.6,
});

// Cabeza: esfera deformada con rasgos gaussianos sobre las coordenadas de la cara.
function headGeometry({ mouthOpen = 0 } = {}) {
  const geo = new THREE.SphereGeometry(1, 128, 96);
  const p = geo.attributes.position;
  const v = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i);
    const x = v.x, y = v.y, z = v.z;
    let ax = 7.4, ay = 10.6, az = 9.6;
    // mandíbula y mentón más angostos
    const jaw = THREE.MathUtils.smoothstep(-y, 0.15, 0.95);
    ax *= 1 - 0.32 * jaw; az *= 1 - 0.1 * jaw * (z < 0 ? 1.5 : 0.4);
    if (z < 0) { az *= 1.06; ax *= 1.02; } // occipital
    if (y > 0.2) { ax *= 1 + 0.04 * (y - 0.2); } // bóveda
    let r = 1 / Math.sqrt((x / ax) ** 2 + (y / ay) ** 2 + (z / az) ** 2);
    const front = THREE.MathUtils.smoothstep(z, 0.35, 0.9);
    // aplanar la cara
    r -= 0.55 * front * g2(x, y, 0, 0.05, 0.6, 0.55);
    // cuencas oculares y arco superciliar
    r -= 1.0 * front * (g2(x, y, 0.32, 0.17, 0.15, 0.085) + g2(x, y, -0.32, 0.17, 0.15, 0.085));
    r += 0.5 * front * (g2(x, y, 0.3, 0.3, 0.22, 0.05) + g2(x, y, -0.3, 0.3, 0.22, 0.05));
    // pómulos
    r += 0.5 * front * (g2(x, y, 0.5, -0.02, 0.16, 0.14) + g2(x, y, -0.5, -0.02, 0.16, 0.14));
    // labios y boca
    const lipY = -0.46;
    r += 0.32 * front * g2(x, y, 0, lipY + 0.05, 0.17, 0.045) + 0.28 * front * g2(x, y, 0, lipY - 0.06, 0.15, 0.05);
    r -= (0.35 + mouthOpen * 1.6) * front * g2(x, y, 0, lipY, 0.15 + mouthOpen * 0.03, 0.012 + mouthOpen * 0.04);
    // mentón
    r += 0.8 * front * g2(x, y, 0, -0.74, 0.2, 0.1);
    // surco nasogeniano suave
    r -= 0.12 * front * (g2(x, y, 0.2, -0.3, 0.05, 0.14) + g2(x, y, -0.2, -0.3, 0.05, 0.14));
    v.multiplyScalar(r);
    p.setXYZ(i, v.x, v.y, v.z);
  }
  geo.deleteAttribute('uv'); geo.deleteAttribute('normal');
  const m = mergeVertices(geo, 1e-4);
  m.computeVertexNormals();
  return m;
}

// Nariz: perfil extruido y redondeado, con narinas abiertas hacia abajo.
function noseGeometry() {
  // sección lateral (y, z) del dorso nasal y el ancho por altura
  const rows = 26, cols = 28;
  const pos = [], idx = [];
  for (let i = 0; i <= rows; i++) {
    const t = i / rows; // 0 = raíz (arriba), 1 = punta/base
    const y = THREE.MathUtils.lerp(2.6, -1.25, t);
    const proj = 0.6 + 2.4 * Math.pow(t, 1.15) - 0.5 * Math.pow(Math.max(0, t - 0.85) / 0.15, 2);
    const halfW = 0.6 + 1.05 * Math.pow(t, 2.2);
    for (let j = 0; j <= cols; j++) {
      const a = (j / cols) * Math.PI; // 0..π alrededor del dorso
      const x = Math.cos(a) * halfW;
      const z = Math.sin(a) * proj;
      pos.push(x, y, z);
    }
  }
  for (let i = 0; i < rows; i++) for (let j = 0; j < cols; j++) {
    const a = i * (cols + 1) + j, b = a + cols + 1;
    idx.push(a, b, a + 1, b, b + 1, a + 1);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setIndex(idx); geo.computeVertexNormals();
  return geo;
}

function earGeometry() {
  const s = new THREE.Shape();
  s.moveTo(0, 3); s.bezierCurveTo(1.9, 3, 2.1, 0.6, 1.3, -0.8); s.bezierCurveTo(0.9, -1.6, 1.0, -2.9, 0, -3); s.bezierCurveTo(-0.6, -3, -0.7, -1.4, -0.5, 0); s.bezierCurveTo(-0.6, 1.6, -0.9, 3, 0, 3);
  const geo = new THREE.ExtrudeGeometry(s, { depth: 0.35, bevelEnabled: true, bevelThickness: 0.3, bevelSize: 0.25, bevelSegments: 4, curveSegments: 24 });
  return geo;
}

export function buildMannequin({ mouthOpen = 0, gown = 0x8fb3c9 } = {}) {
  const skin = MANNEQUIN_SKIN();
  const root = new THREE.Group();
  const head = new THREE.Group(); root.add(head);
  const skull = new THREE.Mesh(headGeometry({ mouthOpen }), skin); skull.castShadow = true; skull.receiveShadow = true; head.add(skull);
  // nariz
  const noseMat = skin.clone(); noseMat.side = THREE.DoubleSide;
  const nose = new THREE.Mesh(noseGeometry(), noseMat); nose.castShadow = true;
  nose.position.set(0, 0.6, 8.0); head.add(nose);
  const nostrilMat = new THREE.MeshStandardMaterial({ color: 0x3a2520, roughness: 0.9 });
  const nostrils = [];
  for (const sx of [-1, 1]) {
    const n = new THREE.Mesh(new THREE.CircleGeometry(0.36, 20), nostrilMat);
    n.scale.set(1, 1.6, 1); n.rotation.x = Math.PI / 2; n.rotation.z = sx * 0.35;
    n.position.set(sx * 0.5, 0.6 - 1.27, 8.0 + 1.55); head.add(n);
    nostrils.push(n);
  }
  // párpados cerrados (línea) y cejas sutiles
  const lidMat = new THREE.MeshStandardMaterial({ color: 0x9c7258, roughness: 0.8 });
  for (const sx of [-1, 1]) {
    const lid = new THREE.Mesh(new THREE.TorusGeometry(1.2, 0.07, 6, 24, Math.PI * 0.8), lidMat);
    lid.position.set(sx * 2.35, 1.45, 8.05); lid.rotation.set(0.15, sx * 0.3, Math.PI + Math.PI * 0.1); head.add(lid);
  }
  // orejas
  const earL = new THREE.Mesh(earGeometry(), skin), earR = earL.clone();
  earL.position.set(-7.25, 0.2, -0.4); earL.rotation.set(0, -Math.PI / 2 + 0.3, 0); earL.scale.set(-1, 1, 1);
  earR.position.set(7.25, 0.2, -0.4); earR.rotation.set(0, Math.PI / 2 - 0.3, 0);
  head.add(earL, earR);
  // cuello
  const neck = new THREE.Mesh(new THREE.CylinderGeometry(5.3, 6.2, 11, 48, 1, true), skin);
  neck.position.set(0, -11.5, -1.2); neck.rotation.x = 0.12; neck.castShadow = true; root.add(neck);
  // tórax con bata
  const gownMat = new THREE.MeshPhysicalMaterial({ color: gown, roughness: 0.85, sheen: 0.5, sheenColor: new THREE.Color(0xdff0ff) });
  const torsoGeo = new THREE.CapsuleGeometry(13, 22, 12, 48);
  torsoGeo.scale(1.45, 1, 0.62);
  const torso = new THREE.Mesh(torsoGeo, gownMat); torso.position.set(0, -34, -2.6); torso.castShadow = true; torso.receiveShadow = true; root.add(torso);
  const collar = new THREE.Mesh(new THREE.TorusGeometry(6.4, 0.7, 12, 40), gownMat); collar.position.set(0, -17.2, -1.3); collar.rotation.x = Math.PI / 2 + 0.15; root.add(collar);
  // referencias anatómicas (coordenadas locales de root)
  const P = {
    noseTip: new THREE.Vector3(0, -0.1, 10.7),
    nostrilR: new THREE.Vector3(0.48, -0.65, 9.6),
    nostrilL: new THREE.Vector3(-0.48, -0.65, 9.6),
    earLobe: new THREE.Vector3(7.9, -2.4, -0.6),
    mouth: new THREE.Vector3(0, -4.85, 8.9),
    xiphoid: new THREE.Vector3(0, -38, 5.6),
    chin: new THREE.Vector3(0, -7.6, 8.2),
  };
  return { root, head, skin, gownMat, torso, neck, nostrils, P };
}
