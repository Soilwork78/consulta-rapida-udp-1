// Jeringas y agujas a escala 1:1 (mm) sobre una superficie oscura.
import * as THREE from 'three';
import { makeSyringe } from '../shared/props.js';
import { NEEDLES } from './data.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);

function needle({ mm, od, color }) {
  const g = new THREE.Group();
  const hubM = new THREE.MeshPhysicalMaterial({ color, roughness: 0.35, clearcoat: 0.5, transmission: 0.15 });
  const hub = new THREE.Mesh(new THREE.CylinderGeometry(1.5, 2.6, 13, 24), hubM); hub.rotation.z = -Math.PI / 2; hub.position.x = 6.5; g.add(hub);
  const ring = new THREE.Mesh(new THREE.CylinderGeometry(3.2, 3.2, 1.4, 24), hubM); ring.rotation.z = Math.PI / 2; ring.position.x = 0.7; g.add(ring);
  const steel = new THREE.MeshPhysicalMaterial({ color: 0xe3e9f0, metalness: 1, roughness: 0.14 });
  const sh = new THREE.Mesh(new THREE.CylinderGeometry(od / 2, od / 2, mm, 16), steel); sh.rotation.z = -Math.PI / 2; sh.position.x = 13 + mm / 2; g.add(sh);
  const bev = new THREE.Mesh(new THREE.ConeGeometry(od / 2, od * 2.4, 16), steel); bev.rotation.z = -Math.PI / 2; bev.position.x = 13 + mm + od * 1.2; g.add(bev);
  g.traverse(o => { if (o.isMesh) o.castShadow = true; });
  return g;
}

export function createKitScene() {
  const group = new THREE.Group();
  const table = new THREE.Mesh(new THREE.BoxGeometry(260, 4, 190), new THREE.MeshStandardMaterial({ color: 0x1b2534, roughness: 0.9 }));
  table.position.y = -6; table.receiveShadow = true; group.add(table);
  // regla en mm
  const ruler = new THREE.Group(); group.add(ruler);
  const rM = new THREE.MeshStandardMaterial({ color: 0xe9eef4, roughness: 0.6 });
  const base = new THREE.Mesh(new THREE.BoxGeometry(110, 0.6, 9), rM); base.position.set(-10, -3.7, 78); ruler.add(base);
  const tickM = new THREE.MeshBasicMaterial({ color: 0x1b2534 });
  for (let i = 0; i <= 100; i += 5) { const t = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.2, i % 10 ? 2.5 : 4.5), tickM); t.position.set(-60 + i, -3.3, 75.5 + (i % 10 ? 1.25 : 2.25) - 2.25); ruler.add(t); }

  const items = [];
  NEEDLES.forEach((n, i) => {
    const g = needle(n); g.position.set(-62, 0, -60 + i * 24); group.add(g);
    items.push({ name: `${n.g} G · ${n.mm} mm · ${n.uso}`, pos: V(-62 + 13 + n.mm + 6, 4, -60 + i * 24), id: n.id });
  });
  // jeringa de 3 mL (escala: props en cm → ×10 = mm)
  const s3 = makeSyringe({ len: 5.0, r: 0.48, liquid: 0xd7f0ff, tipLen: 0.6, label: '3 mL' }); s3.group.scale.setScalar(10); s3.group.position.set(18, 0, -54); group.add(s3.group);
  items.push({ name: 'Jeringa 3 mL · Luer', pos: V(48, 9, -54), id: 's3' });
  // jeringa de insulina U-100 (aguja fija)
  const si = makeSyringe({ len: 5.6, r: 0.27, liquid: 0xe8f6ff, tipLen: 0.35, label: 'U-100' }); si.group.scale.setScalar(10); si.group.position.set(18, 0, -28); group.add(si.group);
  const fix = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.17, 8, 10), new THREE.MeshPhysicalMaterial({ color: 0xe3e9f0, metalness: 1, roughness: 0.14 })); fix.rotation.z = -Math.PI / 2; fix.position.set(18 + 59.5 + 4, 0, -28); group.add(fix);
  items.push({ name: 'Jeringa de insulina U-100 · solo insulina', pos: V(52, 7, -28), id: 'si' });
  // jeringa prellenada de suero 10 mL
  const sf = makeSyringe({ len: 7.4, r: 0.78, liquid: 0xeef7ff, tipLen: 0.6, label: 'SF 0,9 % 10 mL' }); sf.group.scale.setScalar(10); sf.group.position.set(18, 0, 6); group.add(sf.group);
  items.push({ name: 'Suero prellenado 10 mL · lavado EV', pos: V(60, 12, 6), id: 'sf' });
  // conector sin aguja
  const cn = new THREE.Group(); cn.position.set(40, 0, 40); group.add(cn);
  const cnM = new THREE.MeshPhysicalMaterial({ color: 0x9fd8ff, roughness: 0.2, transmission: 0.35, clearcoat: 0.7, thickness: 2 });
  const c1 = new THREE.Mesh(new THREE.CylinderGeometry(5.2, 5.2, 16, 28), cnM); c1.rotation.z = Math.PI / 2; cn.add(c1);
  const c2 = new THREE.Mesh(new THREE.CylinderGeometry(3.4, 3.4, 6, 24), new THREE.MeshPhysicalMaterial({ color: 0xf6f8fb, roughness: 0.4 })); c2.rotation.z = Math.PI / 2; c2.position.x = 10; cn.add(c2);
  const sept = new THREE.Mesh(new THREE.CircleGeometry(2.6, 24), new THREE.MeshStandardMaterial({ color: 0x8a94a3, roughness: 0.6 })); sept.rotation.y = Math.PI / 2; sept.position.x = 13.05; cn.add(sept);
  items.push({ name: 'Conector sin aguja · se desinfecta en cada acceso', pos: V(60, 9, 40), id: 'cn' });
  group.traverse(o => { if (o.isMesh) { o.castShadow = true; } });
  return { group, labels: () => items.map(i => [i.name, i.pos]) };
}
