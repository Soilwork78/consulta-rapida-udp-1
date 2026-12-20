// Escenarios del módulo Foley: sección uretral (calibre), biofilm/incrustación, molecular e instalación.
import * as THREE from 'three';
import { BRANDS, frMM } from './data.js';
import { lumenLayout, sectionShape } from './device.js';

const D = THREE.DoubleSide;
const smooth = (a, b, x) => THREE.MathUtils.smoothstep(x, a, b);
const tmpM = new THREE.Matrix4(), tmpQ = new THREE.Quaternion(), tmpV = new THREE.Vector3(), tmpS = new THREE.Vector3();
const UP = new THREE.Vector3(0, 1, 0);
function disposeGroup(g) { g.traverse(o => { if (o.geometry) o.geometry.dispose(); }); }

// ===========================================================================
// 1) CALIBRE: sección transversal de la uretra con la sonda
// ===========================================================================
export function createCalibreScene() {
  const group = new THREE.Group();
  let inner = null;
  const st = { fr: 16, brand: 'silicona', vias: 2 };
  const mTissue = new THREE.MeshStandardMaterial({ color: 0x8e2b3d, roughness: 0.8 });
  const mMucosa = new THREE.MeshStandardMaterial({ color: 0xe58a99, roughness: 0.6 });
  const mGland = new THREE.MeshStandardMaterial({ color: 0xf1b7c0, roughness: 0.6 });
  const mDuct = new THREE.MeshStandardMaterial({ color: 0xf6c9cf, roughness: 0.6 });
  const mUr = new THREE.MeshStandardMaterial({ color: 0xf2c230, emissive: 0x2a1e00, roughness: 0.3 });
  const mW = new THREE.MeshStandardMaterial({ color: 0x8fd3ff, roughness: 0.3 });
  const mS = new THREE.MeshStandardMaterial({ color: 0xbde8ff, roughness: 0.3 });
  const RT = 13;
  function ring(r0, r1, depth, mat, z) {
    const s = new THREE.Shape(); s.absarc(0, 0, r1, 0, Math.PI * 2, false);
    const h = new THREE.Path(); h.absarc(0, 0, r0, 0, Math.PI * 2, true); s.holes.push(h);
    const m = new THREE.Mesh(new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: false, curveSegments: 64 }), mat); m.position.z = z; return m;
  }
  function build() {
    if (inner) { group.remove(inner); disposeGroup(inner); }
    inner = new THREE.Group(); group.add(inner);
    const B = BRANDS[st.brand];
    const Rs = frMM(st.fr) / 2;
    const p = THREE.MathUtils.clamp((st.fr - 8) / 16, 0, 1);
    const muc = mMucosa.clone(); muc.color.lerpColors(new THREE.Color(0xe58a99), new THREE.Color(0xc81e3a), p);
    muc.emissive = new THREE.Color(0x400010).multiplyScalar(p);
    const mucT = 0.9 - 0.4 * p; // la mucosa se adelgaza al distenderse
    inner.add(ring(Rs + mucT, RT, 4, mTissue, -4));
    inner.add(ring(Rs, Rs + mucT, 4.4, muc, -4.2));
    // glándulas periuretrales y sus conductos: se comprimen con más calibre
    for (let i = 0; i < 9; i++) {
      const a = (i / 9) * Math.PI * 2 + 0.2;
      const rr = Rs + mucT + 2.2;
      const gl = new THREE.Mesh(new THREE.SphereGeometry(1, 18, 12), mGland);
      gl.position.set(Math.cos(a) * rr, Math.sin(a) * rr, 0.3);
      gl.scale.set(1.25 * (1 - 0.5 * p), 0.9, 0.6); gl.rotation.z = a;
      inner.add(gl);
      const len = 2.2 - 0.9 * (1 - 0.5 * p);
      const du = new THREE.Mesh(new THREE.CylinderGeometry(0.18 * (1 - 0.7 * p) + 0.02, 0.18 * (1 - 0.7 * p) + 0.02, len, 8), mDuct);
      du.position.set(Math.cos(a) * (Rs + mucT * 0.5 + len / 2), Math.sin(a) * (Rs + mucT * 0.5 + len / 2), 0.32); du.rotation.z = a - Math.PI / 2;
      inner.add(du);
    }
    // sección de la sonda (lúmenes esquemáticos)
    const lay = lumenLayout(B.base, st.vias);
    const sh = sectionShape(Rs, lay, ['drain', 'infl', 'irr']);
    const body = B.base === 'silicona'
      ? new THREE.MeshPhysicalMaterial({ color: 0xf1f5f9, roughness: 0.25, transmission: 0.4, thickness: 1, side: D })
      : new THREE.MeshPhysicalMaterial({ color: B.color, roughness: 0.35, clearcoat: 0.8, side: D });
    const cath = new THREE.Mesh(new THREE.ExtrudeGeometry(sh, { depth: 5, bevelEnabled: false, curveSegments: 48 }), body);
    // la shape usa (sx = −y, sy = −z) del mundo; en esta vista frontal se rota para que "arriba" coincida
    cath.rotation.z = -Math.PI / 2; cath.position.z = -4.6; inner.add(cath);
    const fill = (k, mat) => { const l = lay[k]; if (!l) return; const d = new THREE.Mesh(new THREE.CircleGeometry(l.r * Rs * 0.98, 40), mat); d.position.set(-l.z * Rs, l.y * Rs, -0.5); inner.add(d); };
    fill('drain', mUr); fill('infl', mW); fill('irr', mS);
  }
  build();
  function set(fr, brand, vias) { st.fr = fr; st.brand = brand; st.vias = vias; build(); }
  return { group, set, st, camera: { pos: [0, 0, 72], target: [0, 0, 0] } };
}

// ===========================================================================
// 2) BIOFILM E INCRUSTACIÓN: látex vs silicona, mismo Fr
// ===========================================================================
export function createBioScene() {
  const group = new THREE.Group();
  const state = { t: 0 };
  const S = 3.2; // ampliación visual
  const Rs = frMM(16) / 2 * S;
  const lanes = [];
  const mUrine = new THREE.MeshPhysicalMaterial({ color: 0xf3d36b, roughness: 0.2, transmission: 0.6, transparent: true, opacity: 0.25, side: D, depthWrite: false });
  const mFilm = new THREE.MeshStandardMaterial({ color: 0x6ee7b7, roughness: 0.6, transparent: true, opacity: 0, side: D, depthWrite: false });
  const mCrust = new THREE.MeshStandardMaterial({ color: 0xf5f0e6, roughness: 0.95, side: D });
  const mCrystal = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.35, metalness: 0.1, emissive: 0x222222 });
  const mBact = new THREE.MeshStandardMaterial({ color: 0x22c55e, roughness: 0.5, emissive: 0x052e16 });
  const bactGeo = new THREE.CapsuleGeometry(0.35, 1.1, 4, 8);
  const crysGeo = new THREE.OctahedronGeometry(0.55);
  const clip = [new THREE.Plane(new THREE.Vector3(0, 0, -1), 0.01)];
  [['latex', 'Látex (pared gruesa)', 0.5, 15, 0xd6a35c], ['silicona', 'Silicona 100 % (pared delgada)', 0.62, -15, 0xeef3f8]].forEach(([kind, label, rr, y, col]) => {
    const g = new THREE.Group(); g.position.y = y; group.add(g);
    const len = 80;
    const ri = Rs * rr;
    const body = new THREE.MeshPhysicalMaterial({ color: col, roughness: 0.35, clearcoat: 0.5, side: D, transmission: kind === 'silicona' ? 0.5 : 0.1, clippingPlanes: clip });
    const outerC = new THREE.Mesh(new THREE.CylinderGeometry(Rs, Rs, len, 48, 1, true), body);
    const innerC = new THREE.Mesh(new THREE.CylinderGeometry(ri, ri, len, 48, 1, true), body);
    const capG = new THREE.RingGeometry(ri, Rs, 48);
    const cap1 = new THREE.Mesh(capG, body), cap2 = new THREE.Mesh(capG, body);
    [outerC, innerC].forEach(m => { m.rotation.z = Math.PI / 2; g.add(m); });
    cap1.rotation.y = Math.PI / 2; cap1.position.x = len / 2; cap2.rotation.y = -Math.PI / 2; cap2.position.x = -len / 2; g.add(cap1, cap2);
    // sección de corte (la cara cortada del tubo): dos franjas sólidas
    const cut = new THREE.MeshStandardMaterial({ color: col, roughness: 0.6 });
    for (const s of [1, -1]) { const b = new THREE.Mesh(new THREE.PlaneGeometry(len, Rs - ri), cut); b.position.set(0, s * (ri + (Rs - ri) / 2), 0); g.add(b); }
    // costra y biofilm interno
    const crustM = mCrust.clone(); crustM.clippingPlanes = clip;
    const crust = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, len - 0.2, 40, 1, true), crustM); crust.rotation.z = Math.PI / 2; g.add(crust);
    const filmM = mFilm.clone(); filmM.clippingPlanes = clip;
    const film = new THREE.Mesh(new THREE.CylinderGeometry(Rs + 0.25, Rs + 0.25, len, 48, 1, true), filmM); film.rotation.z = Math.PI / 2; g.add(film);
    const stripM = new THREE.MeshStandardMaterial({ color: 0xf5f0e6, roughness: 0.95 });
    const strips = [1, -1].map(s => { const m = new THREE.Mesh(new THREE.PlaneGeometry(len - 0.4, 1), stripM); m.userData.s = s; m.position.z = 0.005; g.add(m); return m; });
    const crys = new THREE.InstancedMesh(crysGeo, mCrystal, 120); g.add(crys);
    const seeds = Array.from({ length: 120 }, (_, i) => ({ x: (Math.random() - 0.5) * (len - 4), a: Math.PI * (0.05 + Math.random() * 0.9) + (Math.random() < 0.5 ? 0 : Math.PI), out: Math.random() < 0.45, s: 0.6 + Math.random() * 0.9, th: i / 120 }));
    const bact = new THREE.InstancedMesh(bactGeo, mBact, 40); g.add(bact);
    const bs = Array.from({ length: 40 }, () => ({ x: (Math.random() - 0.5) * len, y: (Math.random() - 0.5) * 14, z: Math.random() * 6, a: Math.random() * 6.28, out: Math.random() < 0.5, ph: Math.random() * 6.28 }));
    lanes.push({ kind, label, g, ri, crust, film, filmM, strips, crys, seeds, bact, bs, len, y });
  });

  // la costra crece igual en ambos materiales (ningún material es resistente); lo que cambia es el lumen de partida
  const K = lanes[1].ri * 0.94; // grosor que tapa el lumen mayor en t = 1
  function thick(t) { return K * Math.max(0, (t - 0.2) / 0.8); }
  function lumen(l) { const th = Math.min(thick(state.t), l.ri); return Math.max(0, ((l.ri - th) / l.ri) ** 2); }
  function update(dt, time) {
    const t = state.t;
    for (const l of lanes) {
      const th = Math.min(thick(t), l.ri);
      const rIn = Math.max(0.001, l.ri - th);
      l.crust.visible = th > 0.02;
      l.crust.scale.set(rIn, 1, rIn);
      // en la cara cortada, la costra ocupa la franja entre rIn y el radio interno original
      for (const m of l.strips) { m.visible = th > 0.02; m.scale.y = Math.max(0.001, th); m.position.y = m.userData.s * (rIn + th / 2); }
      l.filmM.opacity = 0.45 * smooth(0.05, 0.25, t);
      const nC = Math.floor(120 * smooth(0.2, 0.95, t));
      for (let i = 0; i < 120; i++) {
        const s = l.seeds[i];
        const show = i < nC;
        const r = s.out ? (frMM(16) / 2 * 3.2 + 0.35) : Math.max(0.2, l.ri - th * (0.3 + 0.7 * s.th));
        tmpV.set(s.x, Math.cos(s.a) * r, -Math.abs(Math.sin(s.a)) * r);
        tmpQ.setFromAxisAngle(UP, s.a * 3);
        tmpM.compose(tmpV, tmpQ, tmpS.setScalar(show ? s.s * (0.6 + 0.6 * smooth(0.2, 1, t)) : 0.0001));
        l.crys.setMatrixAt(i, tmpM);
      }
      l.crys.instanceMatrix.needsUpdate = true;
      const attach = smooth(0.02, 0.25, t);
      for (let i = 0; i < 40; i++) {
        const b = l.bs[i];
        const free = new THREE.Vector3(b.x + Math.sin(time * 0.7 + b.ph) * 3, b.y + Math.cos(time * 0.5 + b.ph) * 1.5, b.z);
        const r = b.out ? frMM(16) / 2 * 3.2 + 0.5 : Math.max(0.3, l.ri - th - 0.3);
        const stuck = new THREE.Vector3(b.x, Math.cos(b.a) * r, -Math.abs(Math.sin(b.a)) * r);
        tmpV.lerpVectors(free, stuck, attach);
        tmpQ.setFromAxisAngle(new THREE.Vector3(0, 0, 1), b.a + time * (1 - attach));
        tmpM.compose(tmpV, tmpQ, tmpS.setScalar(1));
        l.bact.setMatrixAt(i, tmpM);
      }
      l.bact.instanceMatrix.needsUpdate = true;
    }
  }
  return { group, state, lanes, update, lumen, camera: { pos: [0, 6, 150], target: [0, 0, 0] } };
}

// ===========================================================================
// 3) MOLECULAR
// ===========================================================================
const EL = {
  C: { c: 0x6b7280, r: 0.34 }, H: { c: 0xf1f5f9, r: 0.2 }, O: { c: 0xef4444, r: 0.31 }, N: { c: 0x3b82f6, r: 0.32 },
  S: { c: 0xfacc15, r: 0.42 }, Si: { c: 0xe0b03a, r: 0.42 }, Ag: { c: 0xd9dde3, r: 0.6 }, Au: { c: 0xf5b82e, r: 0.6 }, Pd: { c: 0x8b95a5, r: 0.58 },
  Cl: { c: 0x22c55e, r: 0.44 }, Cp: { c: 0xf59e0b, r: 0.3 }, Mg: { c: 0x4ade80, r: 0.5 }, P: { c: 0xf97316, r: 0.45 }, Agp: { c: 0xe0f2fe, r: 0.3 }, Pr: { c: 0xfb923c, r: 2.2 },
};

function buildLatex() {
  const atoms = [], bonds = [], dbl = [];
  let phase = 0;
  const add = (el, x, y, z, cls = 'chain') => { atoms.push({ el, b: new THREE.Vector3(x, y, z), cls, ph: Math.random() * 6.28, coil: cls === 'chain' ? new THREE.Vector3(0, Math.sin(x * 0.45 + phase) * 1.3, Math.cos(x * 0.33 + phase * 1.4) * 2.2) : new THREE.Vector3() }); return atoms.length - 1; };
  const chains = [];
  for (let c = 0; c < 3; c++) {
    phase = c * 2.1;
    const y0 = (c - 1) * 4.6; let prev = -1; const ids = [];
    for (let u = 0; u < 7; u++) {
      const x0 = -15 + u * 4.4;
      const c1 = add('C', x0, y0 + 0.35, 0), c2 = add('C', x0 + 1.1, y0 - 0.35, 0), c3 = add('C', x0 + 2.2, y0 + 0.35, 0), c4 = add('C', x0 + 3.3, y0 - 0.35, 0);
      const me = add('C', x0 + 1.1, y0 - 1.75, 0.2);
      if (prev >= 0) bonds.push([prev, c1]);
      bonds.push([c1, c2], [c2, c3], [c3, c4], [c2, me]); dbl.push([c2, c3]);
      for (const [id, dy] of [[c1, 0.9], [c4, -0.9], [c3, 0.95]]) { const h = add('H', atoms[id].b.x, atoms[id].b.y + dy, 0.4); bonds.push([id, h]); }
      prev = c4; ids.push(c1, c3);
    }
    chains.push(ids);
  }
  // puentes de azufre (vulcanización)
  for (let c = 0; c < 2; c++) for (const k of [2, 7, 11]) {
    const a = chains[c][k], b = chains[c + 1][k];
    const mid = atoms[a].b.clone().add(atoms[b].b).multiplyScalar(0.5);
    const s1 = add('S', mid.x - 0.4, mid.y + 0.7, 0.3, 'link'), s2 = add('S', mid.x + 0.4, mid.y - 0.7, 0.3, 'link');
    bonds.push([a, s1], [s1, s2], [s2, b]);
  }
  // proteínas residuales de Hevea
  for (const [x, y] of [[-17, 7], [15, -7.5]]) add('Pr', x, y, 1.5, 'protein');
  return { atoms, bonds, dbl, stretch: true };
}

function buildPVC() {
  // PVC: cadena –CH2–CHCl– ; entre las cadenas, moléculas de plastificante (ftalato tipo DEHP, ámbar) que NO están unidas químicamente
  const atoms = [], bonds = [];
  let phase = 0;
  const add = (el, v, cls = 'chain', extra = {}) => { atoms.push({ el, b: v.clone(), cls, ph: Math.random() * 6.28, coil: cls === 'chain' ? new THREE.Vector3(0, Math.sin(v.x * 0.4 + phase) * 0.6, Math.cos(v.x * 0.3 + phase) * 1.2) : new THREE.Vector3(), ...extra }); return atoms.length - 1; };
  for (let c = 0; c < 3; c++) {
    phase = c * 2.3; let prev = -1; const y0 = (c - 1) * 5.6;
    for (let i = 0; i < 22; i++) {
      const v = new THREE.Vector3(-14 + i * 1.3, y0 + (i % 2 ? 0.4 : -0.4), 0);
      const id = add('C', v); if (prev >= 0) bonds.push([prev, id]); prev = id;
      const sgn = i % 2 ? 1 : -1;
      if (i % 2) { const cl = add('Cl', v.clone().add(new THREE.Vector3(0, sgn * 1.4, 0.5))); bonds.push([id, cl]); }
      const h = add('H', v.clone().add(new THREE.Vector3(0, i % 2 ? -0.2 : sgn * 1.0, i % 2 ? -1.0 : 0.6))); bonds.push([id, h]);
    }
  }
  let pi = 0;
  for (const yy of [-2.8, 2.8]) for (const xx of [-9, 0, 9]) {
    const cx = xx + (yy > 0 ? 2 : -2), ring = [];
    for (let k = 0; k < 6; k++) ring.push(add('Cp', new THREE.Vector3(cx + Math.cos(k * 1.047) * 0.9, yy + Math.sin(k * 1.047) * 0.9, 0.8), 'plast', { pi }));
    for (let k = 0; k < 6; k++) bonds.push([ring[k], ring[(k + 1) % 6]]);
    for (const [r, dir] of [[ring[0], 1], [ring[3], -1]]) {
      let prv = r; let q = atoms[r].b.clone();
      for (let k = 0; k < 4; k++) { q = q.clone().add(new THREE.Vector3(dir * 1.1, (k % 2 ? 0.5 : -0.5), 0)); const id = add(k === 1 ? 'O' : 'Cp', q, 'plast', { pi }); bonds.push([prv, id]); prv = id; }
    }
    pi++;
  }
  return { atoms, bonds, dbl: [], leach: true, nPl: pi };
}

function buildPDMS() {
  const atoms = [], bonds = [];
  let phase = 0;
  const add = (el, v, cls = 'chain') => { atoms.push({ el, b: v.clone(), cls, ph: Math.random() * 6.28, coil: new THREE.Vector3(0, Math.sin(v.x * 0.4 + phase) * 1.4, Math.cos(v.x * 0.3 + phase * 1.3) * 2.4) }); return atoms.length - 1; };
  for (let c = 0; c < 3; c++) {
    phase = c * 1.9;
    let p = new THREE.Vector3(-14, (c - 1) * 4.4, 0); let prev = -1;
    for (let i = 0; i < 22; i++) {
      const el = i % 2 === 0 ? 'Si' : 'O';
      p = new THREE.Vector3(-14 + i * 1.35, (c - 1) * 4.4 + (i % 2 ? 0.45 : -0.45), 0);
      const id = add(el, p); if (prev >= 0) bonds.push([prev, id]); prev = id;
      if (el === 'Si') for (const s of [1, -1]) {
        const cc = add('C', p.clone().add(new THREE.Vector3(0, s * 1.1, s * 1.1))); bonds.push([id, cc]);
        for (let k = 0; k < 3; k++) { const h = add('H', atoms[cc].b.clone().add(new THREE.Vector3(Math.cos(k * 2.1) * 0.8, s * 0.6, s * 0.5 + Math.sin(k * 2.1) * 0.6))); bonds.push([cc, h]); }
      }
    }
  }
  return { atoms, bonds, dbl: [], stretch: true };
}

function buildHydrogel() {
  const atoms = [], bonds = [];
  const add = (el, v, cls = 'net') => { atoms.push({ el, b: v.clone(), cls, ph: Math.random() * 6.28, coil: new THREE.Vector3() }); return atoms.length - 1; };
  const nodes = [];
  for (let i = 0; i < 4; i++) for (let j = 0; j < 3; j++) nodes.push(add('C', new THREE.Vector3(-12 + i * 8, -6 + j * 6, (Math.random() - 0.5) * 3)));
  const link = (a, b) => {
    const A = atoms[a].b, B = atoms[b].b; let prev = a;
    for (let k = 1; k < 5; k++) {
      const p = A.clone().lerp(B, k / 5).add(new THREE.Vector3(0, 0, Math.sin(k) * 0.8));
      const id = add('C', p); bonds.push([prev, id]); prev = id;
      if (k % 2) { const o = add('O', p.clone().add(new THREE.Vector3(0, 0, 1.2))); bonds.push([id, o]); const h = add('H', atoms[o].b.clone().add(new THREE.Vector3(0.5, 0.3, 0.6))); bonds.push([o, h]); }
    }
    bonds.push([prev, b]);
  };
  for (let i = 0; i < 4; i++) for (let j = 0; j < 3; j++) { const n = i * 3 + j; if (i < 3) link(n, n + 3); if (j < 2) link(n, n + 1); }
  for (let i = 0; i < 46; i++) {
    const c = new THREE.Vector3(-14 + Math.random() * 28, -8 + Math.random() * 16, (Math.random() - 0.5) * 6);
    const o = add('O', c, 'water'); const h1 = add('H', c.clone().add(new THREE.Vector3(0.6, 0.45, 0)), 'water'); const h2 = add('H', c.clone().add(new THREE.Vector3(-0.6, 0.45, 0)), 'water');
    bonds.push([o, h1], [o, h2]); atoms[o].wi = atoms[h1].wi = atoms[h2].wi = i / 46;
  }
  return { atoms, bonds, dbl: [], swell: true };
}

function buildSilver() {
  const atoms = [];
  const add = (el, v, cls) => { atoms.push({ el, b: v.clone(), cls, ph: Math.random() * 6.28, coil: new THREE.Vector3() }); return atoms.length - 1; };
  const a = 2.2;
  for (let i = 0; i < 12; i++) for (let k = 0; k < 5; k++) for (let j = 0; j < 2; j++) {
    const r = Math.random(); const el = r < 0.7 ? 'Ag' : r < 0.85 ? 'Au' : 'Pd';
    add(el, new THREE.Vector3(-13 + i * a + (j % 2) * a / 2, -9 + j * a * 0.8, -5 + k * a + (j % 2) * a / 2), 'metal');
  }
  for (let i = 0; i < 40; i++) {
    const id = add('Agp', new THREE.Vector3(-12 + Math.random() * 24, -7, -4 + Math.random() * 8), 'ion');
    atoms[id].delay = Math.random(); atoms[id].tgt = new THREE.Vector3(4 + (Math.random() - 0.5) * 5, 5 + (Math.random() - 0.5) * 2.4, (Math.random() - 0.5) * 2);
  }
  return { atoms, bonds: [], dbl: [], ions: true };
}

function buildStruvite() {
  const atoms = [], bonds = [];
  const add = (el, v, cls) => { atoms.push({ el, b: v.clone(), cls, ph: Math.random() * 6.28, coil: new THREE.Vector3() }); return atoms.length - 1; };
  // urea que llega a la bacteria (izquierda) y productos que salen
  for (let i = 0; i < 6; i++) {
    const c = new THREE.Vector3(-20 + (i % 3) * 2.5, 4 - Math.floor(i / 3) * 6, (Math.random() - 0.5) * 3);
    const C = add('C', c, 'urea'), O = add('O', c.clone().add(new THREE.Vector3(0, 1.2, 0)), 'urea');
    const N1 = add('N', c.clone().add(new THREE.Vector3(-1.05, -0.65, 0)), 'urea'), N2 = add('N', c.clone().add(new THREE.Vector3(1.05, -0.65, 0)), 'urea');
    bonds.push([C, O], [C, N1], [C, N2]);
    for (const N of [N1, N2]) for (const s of [-1, 1]) { const h = add('H', atoms[N].b.clone().add(new THREE.Vector3(s * 0.55, -0.6, 0.3)), 'urea'); bonds.push([N, h]); }
    atoms[C].ui = atoms[O].ui = atoms[N1].ui = atoms[N2].ui = i;
  }
  // red cristalina de estruvita (derecha), aparece con el pH
  let n = 0;
  for (let i = 0; i < 5; i++) for (let j = 0; j < 4; j++) for (let k = 0; k < 3; k++) {
    const base = new THREE.Vector3(6 + i * 2.6, -6 + j * 2.6, -3 + k * 2.6);
    const el = (i + j + k) % 3 === 0 ? 'Mg' : (i + j + k) % 3 === 1 ? 'P' : 'N';
    const id = add(el, base, 'crystal'); atoms[id].order = n++;
    if (el === 'P') for (let q = 0; q < 4; q++) { const o = add('O', base.clone().add(new THREE.Vector3(Math.cos(q * 1.57) * 0.8, Math.sin(q * 1.57) * 0.8, q % 2 ? 0.6 : -0.6)), 'crystal'); atoms[o].order = n - 1; bonds.push([id, o]); }
  }
  return { atoms, bonds, dbl: [], struvite: true, nCrystal: n };
}

export function createMoleculeScene() {
  const group = new THREE.Group();
  let cur = null;
  const state = { x: 0, kind: 'latex' };
  const bondMat = new THREE.MeshStandardMaterial({ color: 0xaab2bd, roughness: 0.5 });
  const bondGeo = new THREE.CylinderGeometry(0.09, 0.09, 1, 8);
  // bacteria (ureasa / blanco del Ag⁺)
  const bactMat = new THREE.MeshPhysicalMaterial({ color: 0x22c55e, roughness: 0.4, transmission: 0.3, transparent: true, opacity: 0.85 });
  const bact = new THREE.Mesh(new THREE.CapsuleGeometry(2.2, 6, 8, 16), bactMat);
  const phBar = new THREE.Group();

  function clear() { if (!cur) return; group.remove(cur.g); disposeGroup(cur.g); cur = null; }
  function build(kind) {
    clear(); state.kind = kind; state.x = kind === 'estruvita' ? 0 : 0;
    const data = { latex: buildLatex, pdms: buildPDMS, hidrogel: buildHydrogel, plata: buildSilver, estruvita: buildStruvite, pvc: buildPVC }[kind]();
    const g = new THREE.Group();
    const byEl = {};
    data.atoms.forEach((a, i) => { (byEl[a.el] ||= []).push(i); });
    const meshes = {};
    for (const el in byEl) {
      const metal = ['Ag', 'Au', 'Pd'].includes(el);
      const mat = new THREE.MeshPhysicalMaterial({ color: EL[el].c, roughness: el === 'Pr' ? 0.7 : 0.3, clearcoat: 0.6, metalness: metal ? 0.85 : 0, transparent: el === 'Pr', opacity: el === 'Pr' ? 0.8 : 1, emissive: el === 'Agp' ? 0x3b82f6 : 0, emissiveIntensity: el === 'Agp' ? 0.6 : 0 });
      const m = new THREE.InstancedMesh(new THREE.SphereGeometry(EL[el].r, el === 'Pr' ? 10 : 18, 12), mat, byEl[el].length);
      byEl[el].forEach((ai, k) => { data.atoms[ai].mesh = m; data.atoms[ai].k = k; });
      meshes[el] = m; g.add(m);
    }
    const nb = data.bonds.length + data.dbl.length;
    const bonds = nb ? new THREE.InstancedMesh(bondGeo, bondMat, nb) : null;
    if (bonds) g.add(bonds);
    if (kind === 'plata') { bact.position.set(4, 5, 0); bact.rotation.z = Math.PI / 2; g.add(bact); }
    if (kind === 'estruvita') { bact.position.set(-12, 0, 0); bact.rotation.z = 0; g.add(bact); }
    cur = { g, data, meshes, bonds, pos: data.atoms.map(a => a.b.clone()), vis: data.atoms.map(() => 1) };
    group.add(g);
  }

  function update(dt, t) {
    if (!cur) return;
    const { data, pos, vis } = cur;
    const x = state.x;
    data.atoms.forEach((a, i) => {
      const p = pos[i].copy(a.b); let sc = 1, amp = 0.05;
      if (data.stretch && a.cls !== 'protein') {
        // estiramiento: la cadena se alarga en x y pierde su ovillo; los puentes la devuelven al soltar
        p.x *= 1 + 0.55 * x; p.addScaledVector(a.coil, 1 - x); amp = 0.06;
      }
      if (data.leach) {
        if (a.cls === 'plast') {
          // el plastificante migra hacia afuera del material con el tiempo
          const k = THREE.MathUtils.clamp(x * 1.5 - a.pi * 0.1, 0, 1);
          p.z += k * 16; p.y += (a.b.y > 0 ? 1 : -1) * k * 4; sc = 1 - Math.max(0, k - 0.55) * 2.6; if (sc < 0.2) sc = 0.0001;
        } else { p.y *= 1 - 0.3 * x; p.addScaledVector(a.coil, 1 - x); amp = 0.12 * (1 - 0.8 * x); }
      }
      if (data.swell) {
        p.multiplyScalar(0.78 + 0.35 * x);
        if (a.cls === 'water') { sc = a.wi < x ? 1 : 0.0001; p.x += Math.sin(t * 0.5 + a.ph) * 0.6; amp = 0.2; }
      }
      if (data.ions && a.cls === 'ion') {
        const k = THREE.MathUtils.clamp((x * 1.4 - a.delay * 0.6) / 0.8, 0, 1);
        p.lerp(a.tgt, k); sc = x > a.delay * 0.4 ? 1 : 0.0001; amp = 0.15 * (1 - k);
      }
      if (data.struvite) {
        if (a.cls === 'urea') {
          // la urea es absorbida por la bacteria a medida que sube el pH (más ureasa actuando)
          const k = THREE.MathUtils.clamp(x * 1.6 - a.ui * 0.12, 0, 1);
          p.lerp(new THREE.Vector3(-12, 0, 0), k * 0.85); sc = 1 - k * 0.95;
        }
        if (a.cls === 'crystal') { const k = THREE.MathUtils.clamp((x - 0.35) / 0.6, 0, 1); sc = a.order < k * data.nCrystal ? 1 : 0.0001; amp = 0.02; }
      }
      p.x += Math.sin(t * 7.1 + a.ph) * amp; p.y += Math.sin(t * 6.3 + a.ph * 1.7) * amp; p.z += Math.sin(t * 5.7 + a.ph * 2.3) * amp;
      vis[i] = sc;
      tmpM.compose(p, tmpQ.identity(), tmpS.setScalar(sc));
      a.mesh.setMatrixAt(a.k, tmpM);
    });
    for (const m of Object.values(cur.meshes)) m.instanceMatrix.needsUpdate = true;
    if (cur.bonds) {
      const all = data.bonds.map(b => [b, 0]).concat(data.dbl.map(b => [b, 1]));
      all.forEach(([[i, j], off], k) => {
        const a = pos[i], b = pos[j];
        tmpV.subVectors(b, a); const len = tmpV.length();
        tmpQ.setFromUnitVectors(UP, tmpV.clone().divideScalar(len || 1));
        const v = Math.min(vis[i], vis[j]) > 0.01 ? 1 : 0.0001;
        const mid = tmpS.addVectors(a, b).multiplyScalar(0.5);
        if (off) mid.z += 0.22;
        tmpM.compose(mid, tmpQ, new THREE.Vector3(v, len * v, v));
        cur.bonds.setMatrixAt(k, tmpM);
      });
      cur.bonds.instanceMatrix.needsUpdate = true;
    }
    if (state.kind === 'plata') { const hit = THREE.MathUtils.clamp(x * 1.3 - 0.3, 0, 1); bactMat.color.setRGB(0.13 + 0.35 * hit, 0.77 - 0.45 * hit, 0.37 - 0.15 * hit); bactMat.opacity = 0.85 - 0.4 * hit; }
    if (state.kind === 'estruvita') { bactMat.color.setRGB(0.13, 0.77, 0.37); bactMat.opacity = 0.85; }
  }
  build('latex');
  return { group, state, build, update, camera: { pos: [0, 4, 62], target: [0, 0, 0] } };
}

// ===========================================================================
// 4) INSTALACIÓN: corte sagital esquemático (hombre / mujer)
// ===========================================================================
// Ejes: +x = caudal (hacia los pies), +y = anterior (paciente en decúbito supino). 1 = 1 mm.
const PATHS = {
  m: [[10, 28], [16, 20], [22, 14], [30, 9], [42, 6], [52, 7], [60, 13], [64, 26], [64, 40], [64, 70], [64, 110], [64, 150], [64, 166]],
  f: [[10, 28], [22, 31], [34, 35], [46, 39]],
};
export function createInsertionScene() {
  const group = new THREE.Group();
  const anat = new THREE.Group(); group.add(anat);
  const st = { d: -20, inflate: 0, lube: 0, clean: 0, secure: 0, routes: 0, sex: 'm', fr: 16, brand: 'silicona', blad: 1, noUrine: 0, squash: 0 };
  const BLAD = new THREE.Vector3(-15, 46, 0), BR = 30;
  const mBladder = new THREE.MeshPhysicalMaterial({ color: 0xe8a0a8, roughness: 0.5, transmission: 0.35, transparent: true, opacity: 0.38, side: D, depthWrite: false });
  const mUrine = new THREE.MeshPhysicalMaterial({ color: 0xf3cf4f, roughness: 0.2, transparent: true, opacity: 0.32, side: D, depthWrite: false });
  const mBone = new THREE.MeshStandardMaterial({ color: 0xede4cf, roughness: 0.8 });
  const mProst = new THREE.MeshPhysicalMaterial({ color: 0xc9787f, roughness: 0.6, transparent: true, opacity: 0.55, depthWrite: false });
  const mUreth = new THREE.MeshPhysicalMaterial({ color: 0xf08a9a, roughness: 0.5, transparent: true, opacity: 0.26, side: D, depthWrite: false, emissive: 0x000000 });
  const mSkin = new THREE.MeshPhysicalMaterial({ color: 0xe9b48f, roughness: 0.7, transparent: true, opacity: 0.22, side: D, depthWrite: false });
  const mVag = new THREE.MeshPhysicalMaterial({ color: 0xd98c99, roughness: 0.6, transparent: true, opacity: 0.35, side: D, depthWrite: false });
  const mGel = new THREE.MeshStandardMaterial({ color: 0xbfe6ff, roughness: 0.1, transparent: true, opacity: 0.0, depthWrite: false });
  const mTape = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.9, transparent: true, opacity: 0 });
  const mCathUrine = new THREE.MeshStandardMaterial({ color: 0xf2c230, emissive: 0x3a2a00, roughness: 0.3 });
  const mExt = new THREE.MeshStandardMaterial({ color: 0x22c55e, emissive: 0x0b3d1d });
  const mInt = new THREE.MeshStandardMaterial({ color: 0xa855f7, emissive: 0x2e1065 });
  let cathMat = new THREE.MeshPhysicalMaterial({ color: 0xf3f7fb, roughness: 0.25, transmission: 0.6, side: D });
  let balMat = cathMat, cathGhost = cathMat;

  const bladder = new THREE.Mesh(new THREE.SphereGeometry(BR, 48, 32), mBladder); bladder.position.copy(BLAD); anat.add(bladder);
  const urineV = new THREE.Mesh(new THREE.SphereGeometry(BR - 1.2, 40, 28), mUrine); urineV.position.copy(BLAD); anat.add(urineV);
  const pubis = new THREE.Mesh(new THREE.SphereGeometry(1, 32, 20), mBone); pubis.scale.set(8, 17, 14); pubis.position.set(28, 72, 0); pubis.rotation.z = -0.75; anat.add(pubis);
  const sexG = new THREE.Group(); anat.add(sexG);

  let path = null, lens = null, Lint = 0, outDir = new THREE.Vector3();
  function buildPath() {
    const pts = PATHS[st.sex].map(([x, y]) => new THREE.Vector3(x, y, 0));
    // de meato a vejiga: invertir y prolongar dentro de la vejiga
    pts.reverse();
    const curve = new THREE.CatmullRomCurve3(pts, false, 'centripetal');
    const samp = curve.getSpacedPoints(400);
    const inDir = samp[samp.length - 1].clone().sub(samp[samp.length - 4]).normalize();
    const L0 = curve.getLength();
    // Dentro de la vejiga la sonda no sigue recta: el exceso se curva contra la pared
    // (en el hombre se avanza hasta la bifurcación y sobran varios cm intravesicales).
    const P0 = samp[400];
    const ctrl = [P0.clone(), P0.clone().addScaledVector(inDir, 10)];
    const R = BR - 9;
    const a0 = Math.atan2(ctrl[1].y - BLAD.y, ctrl[1].x - BLAD.x);
    for (let k = 1; k <= 14; k++) {
      const a = a0 + k * 0.42, r = R - k * 0.5;
      ctrl.push(new THREE.Vector3(BLAD.x + r * Math.cos(a), BLAD.y + r * Math.sin(a), Math.sin(k * 0.5) * 4));
    }
    const ext = new THREE.CatmullRomCurve3(ctrl, false, 'centripetal').getSpacedPoints(160);
    for (let i = 1; i < ext.length; i++) samp.push(ext[i]);
    path = samp; Lint = L0;
    lens = [0]; for (let i = 1; i < path.length; i++) lens.push(lens[i - 1] + path[i].distanceTo(path[i - 1]));
    outDir = path[0].clone().sub(path[3]).normalize();
  }
  function at(s, out = new THREE.Vector3()) {
    if (s <= 0) return out.copy(path[0]).addScaledVector(outDir, -s);
    const L = lens[lens.length - 1];
    if (s >= L) return out.copy(path[path.length - 1]);
    let lo = 0, hi = lens.length - 1;
    while (hi - lo > 1) { const m = (lo + hi) >> 1; if (lens[m] < s) lo = m; else hi = m; }
    const f = (s - lens[lo]) / (lens[hi] - lens[lo] || 1);
    return out.lerpVectors(path[lo], path[hi], f);
  }

  let urethra = null;
  function buildAnatomy() {
    while (sexG.children.length) { const c = sexG.children.pop(); disposeGroup(c); }
    buildPath();
    const urCurve = new THREE.CatmullRomCurve3(path.slice(0, 401));
    urethra = new THREE.Mesh(new THREE.TubeGeometry(urCurve, 200, 3.2, 16, false), mUreth); sexG.add(urethra);
    const gel = new THREE.Mesh(new THREE.TubeGeometry(urCurve, 200, 2.4, 12, false), mGel); sexG.add(gel);
    if (st.sex === 'm') {
      const pr = new THREE.Mesh(new THREE.SphereGeometry(1, 32, 20), mProst); pr.scale.set(15, 12, 14); pr.position.set(20, 17, 0); pr.rotation.z = 0.6; sexG.add(pr);
      // pene sostenido perpendicular al cuerpo
      const pen = new THREE.Mesh(new THREE.CylinderGeometry(13, 14, 95, 32, 1, true), mSkin); pen.position.set(64, 112, 0); sexG.add(pen);
      const glans = new THREE.Mesh(new THREE.SphereGeometry(14, 32, 20, 0, Math.PI * 2, 0, Math.PI / 2), mSkin); glans.position.set(64, 158, 0); glans.scale.y = 0.75; sexG.add(glans);
      const scro = new THREE.Mesh(new THREE.SphereGeometry(22, 32, 20), mSkin); scro.position.set(84, 40, 0); scro.scale.set(1, 0.8, 1); sexG.add(scro);
    } else {
      const vag = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([new THREE.Vector3(-12, 2, 0), new THREE.Vector3(20, 10, 0), new THREE.Vector3(50, 22, 0)]), 40, 7, 20, false), mVag); sexG.add(vag);
      const lab = new THREE.Mesh(new THREE.SphereGeometry(1, 24, 16), mSkin); lab.scale.set(7, 26, 16); lab.position.set(56, 30, 0); sexG.add(lab);
    }
    // piel del abdomen/periné (referencia)
    gelMesh = gel;
  }
  let gelMesh = null;

  // sonda (se reconstruye al moverse)
  const cath = new THREE.Group(); group.add(cath);
  let tube = null, core = null, lastKey = '';
  const balloon = new THREE.Mesh(new THREE.SphereGeometry(1, 32, 20), cathMat); cath.add(balloon);
  const tape = new THREE.Mesh(new THREE.BoxGeometry(26, 0.6, 14), mTape); group.add(tape);
  const extDots = new THREE.InstancedMesh(new THREE.SphereGeometry(1.5, 10, 8), mExt, 26); group.add(extDots);
  const intDots = new THREE.InstancedMesh(new THREE.SphereGeometry(1.5, 10, 8), mInt, 18); group.add(intDots);
  const Lcat = () => Lint + 70;
  const Rs = () => frMM(st.fr) / 2;

  function rebuildCath() {
    const key = st.d.toFixed(1) + st.sex + st.fr + (st.inflate > 0.5 ? 1 : 0) + (st.urine ? 1 : 0) + (st.routes > 0.5 ? 1 : 0);
    if (key === lastKey) return; lastKey = key;
    if (tube) { cath.remove(tube); tube.geometry.dispose(); }
    if (core) { cath.remove(core); core.geometry.dispose(); core = null; }
    const pts = []; const s0 = st.d - Lcat(), s1 = st.d;
    for (let i = 0; i <= 120; i++) pts.push(at(s0 + (s1 - s0) * (i / 120)));
    const curve = new THREE.CatmullRomCurve3(pts);
    tube = new THREE.Mesh(new THREE.TubeGeometry(curve, 240, Rs(), 12, false), st.routes > 0.5 ? cathGhost : cathMat); cath.add(tube);
    if (st.urine) {
      const cp = []; const e = st.d - 9;
      for (let i = 0; i <= 80; i++) cp.push(at(s0 + (e - s0) * (i / 80)));
      core = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(cp), 160, Rs() * 0.55, 8, false), mCathUrine); cath.add(core);
    }
  }
  function setDevice(brand, fr) {
    st.brand = brand; st.fr = fr;
    const B = BRANDS[brand];
    cathMat = B.base === 'silicona'
      ? new THREE.MeshPhysicalMaterial({ color: 0xf3f7fb, roughness: 0.25, transmission: 0.6, thickness: 1, side: D })
      : new THREE.MeshPhysicalMaterial({ color: B.color, roughness: 0.32, clearcoat: 0.9, side: D });
    balMat = cathMat.clone(); balMat.transparent = true; balMat.opacity = 0.85;
    cathGhost = cathMat.clone(); cathGhost.transparent = true; cathGhost.opacity = 0.4; cathGhost.transmission = 0; cathGhost.depthWrite = false;
    balloon.material = balMat; lastKey = '';
  }
  function setSex(s) { st.sex = s; buildAnatomy(); lastKey = ''; }

  const m4 = new THREE.Matrix4();
  function update(dt, t) {
    st.urine = st.d - 9 > Lint + 0.5 && !st.noUrine;
    bladder.scale.setScalar(st.blad); urineV.scale.setScalar(st.blad);
    rebuildCath();
    const sb = st.d - 28;
    const Rb = Math.cbrt(3 * 10000 / (4 * Math.PI));
    const pb = at(sb), pb2 = at(sb + 1);
    balloon.position.copy(pb);
    const r = Rs() + (Rb - Rs()) * st.inflate;
    balloon.scale.set(r + 0.15, (r + 0.15) * (1 - 0.35 * st.squash), r + 0.15);
    balloon.quaternion.setFromUnitVectors(UP, pb2.sub(pb).normalize());
    balloon.visible = st.d > -10;
    mGel.opacity = 0.55 * st.lube;
    mUreth.emissive.setRGB(0.25 * st.clean, 0.2 * st.clean, 0.05 * st.clean);
    mTape.opacity = st.secure;
    const pm = at(-14); tape.position.copy(pm); tape.visible = st.secure > 0.01;
    // vías de infección
    extDots.visible = intDots.visible = st.routes > 0.01;
    if (st.routes > 0.01) {
      for (let i = 0; i < 26; i++) {
        const s = ((t * 18 + i * (Lint / 13)) % (Lint + 15)) - 15;
        const p = at(s); const a = i * 2.4;
        p.z += Math.cos(a) * (Rs() + 0.9); p.y += Math.sin(a) * 0.6; p.x += Math.sin(a) * 0.6;
        m4.makeScale(st.routes, st.routes, st.routes).setPosition(p); extDots.setMatrixAt(i, m4);
      }
      for (let i = 0; i < 18; i++) {
        const s0 = st.d - Lcat();
        const s = s0 + ((t * 14 + i * 9) % (Lcat() - 10));
        const p = at(s);
        m4.makeScale(st.routes * 0.7, st.routes * 0.7, st.routes * 0.7).setPosition(p); intDots.setMatrixAt(i, m4);
      }
      extDots.instanceMatrix.needsUpdate = true; intDots.instanceMatrix.needsUpdate = true;
    }
  }
  setDevice('silicona', 16);
  buildAnatomy();
  const api = {
    group, st, update, setDevice, setSex, at: (s, o) => at(s, o), get Lcat() { return Lcat(); }, get Rs() { return Rs(); }, balloon,
    get Lint() { return Lint; },
    get Rb() { return Math.cbrt(3 * 10000 / (4 * Math.PI)); },
    neck: new THREE.Vector3(10, 28, 0), meatus: () => path[0].clone(), bladder: BLAD,
    labels() {
      const L = [['Vejiga', BLAD.clone().add(new THREE.Vector3(-22, 26, 0))], ['Sínfisis del pubis', new THREE.Vector3(42, 64, 0)], ['Cuello vesical', new THREE.Vector3(-8, 22, 0)], ['Meato', path[0].clone().add(new THREE.Vector3(8, 4, 0))]];
      if (st.sex === 'm') L.push(['Próstata', new THREE.Vector3(24, 2, 0)], ['Uretra peneana', new THREE.Vector3(72, 110, 0)], ['Bulbo', new THREE.Vector3(66, 2, 0)], ['Escroto', new THREE.Vector3(96, 58, 0)]);
      else L.push(['Uretra (~4 cm)', new THREE.Vector3(30, 44, 0)], ['Vagina', new THREE.Vector3(18, -4, 0)]);
      return L;
    },
  };
  return api;
}
