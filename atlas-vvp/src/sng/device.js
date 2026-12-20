import * as THREE from 'three';
import { BRANDS, frMM } from './data.js';

// Modelo esquemático de la sonda (unidades: mm). Diámetro externo real según Fr; largo acortado.
const L = 200, X0 = -L / 2, X1 = L / 2;

function mat(c, o = {}) { return new THREE.MeshPhysicalMaterial({ color: c, roughness: 0.32, clearcoat: 0.6, ...o }); }
function tag(m, part) { m.userData.part = part; return m; }

export function buildTube(brandKey, fr) {
  const B = BRANDS[brandKey];
  const R = frMM(fr) / 2;
  const root = new THREE.Group();
  const anchors = {};
  const pvc = B.material === 'pvc';
  const bodyMat = pvc ? mat(0xeef6ff, { transmission: 0.55, transparent: true, opacity: 0.85, roughness: 0.15, thickness: 1 })
    : mat(B.tipo === 'feed' && brandKey === 'kangaroo' ? 0xf4f1ea : 0xf3f6fa, { transmission: 0.2, transparent: true, opacity: 0.95 });

  // cuerpo: de X0 hasta la punta (X1 - R)
  const body = tag(new THREE.Mesh(new THREE.CylinderGeometry(R, R, L - R, 40, 1, true), bodyMat), 'body');
  body.rotation.z = Math.PI / 2; body.position.x = -R / 2; root.add(body);
  const tip = tag(new THREE.Mesh(new THREE.SphereGeometry(R, 40, 20, 0, Math.PI * 2, 0, Math.PI / 2), bodyMat), 'tip');
  tip.rotation.z = -Math.PI / 2; tip.position.x = X1 - R; root.add(tip);
  anchors.tip = [tip, new THREE.Vector3(0, R * 0.6, 0)];

  // punta con peso (Kangaroo): bloque interno oscuro
  if (brandKey === 'kangaroo') {
    const w = tag(new THREE.Mesh(new THREE.CylinderGeometry(R * 0.55, R * 0.55, 14, 24), mat(0x6b7280, { metalness: 0.8, roughness: 0.3 })), 'tip');
    w.rotation.z = Math.PI / 2; w.position.x = X1 - 10; root.add(w);
  }

  // ojos laterales (elipses oscuras sobre la superficie)
  const eyeMat = mat(0x0b1220, { roughness: 0.8, clearcoat: 0 });
  const nEyes = B.tipo === 'sump' ? 4 : 2;
  for (let i = 0; i < nEyes; i++) {
    const e = tag(new THREE.Mesh(new THREE.SphereGeometry(1, 20, 12), eyeMat), 'eyes');
    const ang = (i % 2 ? 1 : -1) * Math.PI / 2 + (i > 1 ? Math.PI : 0) * 0;
    e.scale.set(Math.max(2.2, R * 1.3), R * 0.55, 0.35);
    e.position.set(X1 - 10 - i * 11, Math.sin(ang) * R * 0.98, Math.cos(ang) * R * 0.98 + (i % 2 ? 0 : 0));
    e.rotation.x = ang;
    root.add(e);
    if (i === 0) anchors.eyes = [e, new THREE.Vector3(0, 1.5, 0)];
  }

  // línea(s) radiopaca(s)
  const lineMat = mat(pvc ? 0x60a5fa : 0xe2e8f0, { roughness: 0.4 });
  const nLines = brandKey === 'freka' ? 3 : brandKey === 'salem' ? 1 : 0;
  for (let i = 0; i < nLines; i++) {
    const a = Math.PI / 2 + (i - (nLines - 1) / 2) * 0.7;
    const s = tag(new THREE.Mesh(new THREE.BoxGeometry(L - 14, 0.35, Math.max(0.5, R * 0.28)), lineMat), 'xray');
    s.position.set(-7, Math.sin(a) * (R + 0.05), Math.cos(a) * (R + 0.05)); s.rotation.x = -(a - Math.PI / 2);
    root.add(s);
    if (i === 0) anchors.xray = [s, new THREE.Vector3(-40, 0.6, 0)];
  }
  if (!nLines) anchors.xray = [body, new THREE.Vector3(0, -40, R)]; // todo el material es radiopaco

  // marcas en cm
  if (!(brandKey === 'salem' && fr === 10)) {
    const mk = mat(0x111827, { roughness: 0.6 });
    for (let x = X1 - 40; x > X0 + 20; x -= 10) {
      const ring = tag(new THREE.Mesh(new THREE.TorusGeometry(R + 0.04, x % 50 === 0 ? 0.28 : 0.14, 6, 40), mk), 'marks');
      ring.rotation.y = Math.PI / 2; ring.position.x = x; root.add(ring);
      if (!anchors.marks) anchors.marks = [ring, new THREE.Vector3(0, R + 1.5, 0)];
    }
  }

  // extremo proximal
  if (B.tipo === 'sump') {
    // embudo/adaptador del lumen de aspiración
    const fun = tag(new THREE.Mesh(new THREE.CylinderGeometry(R * 2.6, R * 1.05, 22, 36, 1, true), mat(0x93c5fd, { transmission: 0.4, transparent: true, opacity: 0.9, side: THREE.DoubleSide })), 'connector');
    fun.rotation.z = Math.PI / 2; fun.position.x = X0 - 11; root.add(fun);
    anchors.connector = [fun, new THREE.Vector3(0, R * 2.8, 0)];
    // cola azul de ventilación
    const vR = Math.max(0.9, R * 0.45);
    const curve = new THREE.CatmullRomCurve3([new THREE.Vector3(X0 + 6, 0, 0), new THREE.Vector3(X0 - 4, R * 2.5, 0), new THREE.Vector3(X0 - 20, R * 5 + 8, 0), new THREE.Vector3(X0 - 42, R * 5 + 12, 0)]);
    const vent = tag(new THREE.Mesh(new THREE.TubeGeometry(curve, 40, vR, 16), mat(0x2563eb)), 'vent');
    root.add(vent);
    const vEnd = tag(new THREE.Mesh(new THREE.CylinderGeometry(vR * 1.8, vR * 1.2, 8, 20), mat(0x1d4ed8)), 'vent');
    vEnd.rotation.z = Math.PI / 2; vEnd.position.set(X0 - 46, R * 5 + 12, 0); root.add(vEnd);
    anchors.vent = [vent, new THREE.Vector3(X0 - 22, R * 5 + 11, 0)];
  } else {
    // puerto enteral morado en Y (ENFit)
    const pm = mat(0x7c3aed, { roughness: 0.35 });
    const hub = tag(new THREE.Mesh(new THREE.CylinderGeometry(R * 2.2, R * 1.1, 18, 32), pm), 'connector');
    hub.rotation.z = Math.PI / 2; hub.position.x = X0 - 9; root.add(hub);
    const port2 = tag(new THREE.Mesh(new THREE.CylinderGeometry(R * 1.2, R * 1.2, 12, 24), pm), 'connector');
    port2.position.set(X0 - 8, R * 2.4 + 4, 0); port2.rotation.z = -0.6; root.add(port2);
    anchors.connector = [hub, new THREE.Vector3(0, R * 2.6, 0)];
    if (brandKey === 'kangaroo') {
      // estilete: alambre interno + mango
      const sm = mat(0xcbd5e1, { metalness: 0.9, roughness: 0.25 });
      const wire = tag(new THREE.Mesh(new THREE.CylinderGeometry(R * 0.28, R * 0.28, L - 6, 10), sm), 'stylet');
      wire.rotation.z = Math.PI / 2; wire.position.x = -3; root.add(wire);
      const handle = tag(new THREE.Mesh(new THREE.CylinderGeometry(R * 1.6, R * 1.6, 10, 24), mat(0xe5e7eb)), 'stylet');
      handle.rotation.z = Math.PI / 2; handle.position.x = X0 - 24; root.add(handle);
      anchors.stylet = [handle, new THREE.Vector3(0, R * 1.8, 0)];
    }
  }
  return { root, anchors, R };
}
