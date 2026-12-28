import * as THREE from 'three';
import { GAUGES } from './data.js';
import { buildDevice } from './device.js';

const smooth = (a, b, x) => THREE.MathUtils.smoothstep(x, a, b);
const tmpM = new THREE.Matrix4(), tmpQ = new THREE.Quaternion(), tmpV = new THREE.Vector3(), tmpS = new THREE.Vector3();
const UP = new THREE.Vector3(0, 1, 0);

// ---------------------------------------------------------------------------
// Texturas procedurales
// ---------------------------------------------------------------------------
function canvasTex(w, h, draw, repeat = [1, 1]) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(...repeat);
  t.anisotropy = 4;
  return t;
}
export const TEX = {
  endothelium: () => canvasTex(512, 256, (g, w, h) => {
    g.fillStyle = '#c9707a'; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 420; i++) {
      const x = Math.random() * w, y = Math.random() * h, rx = 14 + Math.random() * 10, ry = 5 + Math.random() * 3;
      g.beginPath(); g.ellipse(x, y, rx, ry, (Math.random() - 0.5) * 0.25, 0, Math.PI * 2);
      g.fillStyle = `rgba(${225 + Math.random() * 20},${140 + Math.random() * 30},${150 + Math.random() * 20},0.9)`; g.fill();
      g.strokeStyle = 'rgba(120,40,55,0.45)'; g.lineWidth = 1.2; g.stroke();
      g.beginPath(); g.ellipse(x, y, 3.2, 2, 0, 0, Math.PI * 2); g.fillStyle = 'rgba(110,40,80,0.55)'; g.fill();
    }
  }, [3, 1]),
  fat: () => canvasTex(256, 256, (g, w, h) => {
    g.fillStyle = '#e9c46a'; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 160; i++) {
      const x = Math.random() * w, y = Math.random() * h, r = 8 + Math.random() * 12;
      g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fillStyle = `rgba(255,${215 + Math.random() * 30},${120 + Math.random() * 40},0.8)`; g.fill();
      g.strokeStyle = 'rgba(170,120,50,0.5)'; g.stroke();
    }
  }, [4, 1]),
  dermis: () => canvasTex(256, 64, (g, w, h) => {
    g.fillStyle = '#d98b7e'; g.fillRect(0, 0, w, h);
    g.strokeStyle = 'rgba(250,200,190,0.5)';
    for (let i = 0; i < 90; i++) { g.beginPath(); const y = Math.random() * h; g.moveTo(0, y); g.bezierCurveTo(w / 3, y + (Math.random() - 0.5) * 20, 2 * w / 3, y + (Math.random() - 0.5) * 20, w, y); g.stroke(); }
  }, [4, 1]),
  skin: () => canvasTex(256, 256, (g, w, h) => {
    g.fillStyle = '#e8b796'; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 1500; i++) { g.fillStyle = `rgba(150,90,70,${Math.random() * 0.12})`; g.fillRect(Math.random() * w, Math.random() * h, 2, 2); }
    g.strokeStyle = 'rgba(160,100,80,0.18)';
    for (let i = 0; i < 40; i++) { g.beginPath(); g.moveTo(Math.random() * w, Math.random() * h); g.lineTo(Math.random() * w, Math.random() * h); g.stroke(); }
  }, [3, 2]),
  radial: (rgb) => canvasTex(256, 256, (g, w, h) => {
    const gr = g.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2);
    gr.addColorStop(0, `rgba(${rgb},0.85)`); gr.addColorStop(0.75, `rgba(${rgb},0.55)`); gr.addColorStop(1, `rgba(${rgb},0)`);
    g.fillStyle = gr; g.fillRect(0, 0, w, h);
  }),
};

// glóbulo rojo (disco bicóncavo aproximado)
function rbcGeometry(r = 0.5) {
  const pts = [];
  for (let i = 0; i <= 16; i++) {
    const t = i / 16, x = t * r;
    const y = 0.5 * r * Math.sqrt(Math.max(0, 1 - t * t)) * (0.22 + 0.78 * t * t) + 0.02;
    pts.push(new THREE.Vector2(x, y));
  }
  for (let i = 16; i >= 0; i--) pts.push(new THREE.Vector2(pts[i].x, -pts[i].y));
  return new THREE.LatheGeometry(pts, 18);
}

// ===========================================================================
// 1) CALIBRE Y FLUJO
// ===========================================================================
export function createCalibreScene() {
  const group = new THREE.Group();
  const vein = { D: 4.0 };
  const veinMat = new THREE.MeshPhysicalMaterial({ color: 0xc46a78, roughness: 0.5, transparent: true, opacity: 0.22, side: THREE.DoubleSide, depthWrite: false });
  const veinMesh = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 64, 64, 1, true).rotateZ(Math.PI / 2), veinMat);
  group.add(veinMesh);
  const backMat = new THREE.MeshStandardMaterial({ map: TEX.endothelium(), roughness: 0.6, side: THREE.BackSide });
  const back = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 64, 64, 1, true, Math.PI / 2, Math.PI).rotateZ(Math.PI / 2), backMat);
  group.add(back);
  const irritMat = new THREE.MeshBasicMaterial({ color: 0xff3b3b, transparent: true, opacity: 0, side: THREE.DoubleSide, depthWrite: false });
  const irrit = new THREE.Mesh(new THREE.CylinderGeometry(1.01, 1.01, 14, 48, 1, true).rotateZ(Math.PI / 2), irritMat);
  irrit.position.x = 11; group.add(irrit);

  const cathMat = new THREE.MeshPhysicalMaterial({ color: 0xf5f7fa, roughness: 0.3, clearcoat: 0.6 });
  let cath = null;
  const hubMat = new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: 0.35, clearcoat: 0.6 });
  const hub = new THREE.Mesh(new THREE.CylinderGeometry(3, 3, 8, 32).rotateZ(Math.PI / 2), hubMat);
  hub.position.x = -36; group.add(hub);

  const N = 700;
  const rbc = new THREE.InstancedMesh(rbcGeometry(0.42), new THREE.MeshStandardMaterial({ color: 0xb3121f, roughness: 0.45, emissive: 0x220003 }), N);
  group.add(rbc);
  const cells = Array.from({ length: N }, () => ({ x: Math.random() * 64 - 32, r: Math.sqrt(Math.random()), a: Math.random() * Math.PI * 2, rot: new THREE.Euler(Math.random() * 3, Math.random() * 3, 0) }));
  const M2 = 260;
  const infMat = new THREE.MeshStandardMaterial({ color: 0x56b4ff, emissive: 0x0b3d70, transparent: true, opacity: 0.85, depthWrite: false });
  const infm = new THREE.InstancedMesh(new THREE.SphereGeometry(0.16, 8, 6), infMat, M2);
  group.add(infm);
  const parts = Array.from({ length: M2 }, (_, i) => ({ age: Math.random() * 4, x: 4, r: 0, a: 0 }));
  const TIP = 4;
  let gauge = 20, rc = 0.55;

  function setGauge(g) {
    gauge = g; rc = GAUGES[g].od / 2;
    if (cath) { group.remove(cath); cath.geometry.dispose(); }
    const pts = [[0.001, -32], [rc, -32], [rc, TIP - 1.2], [rc * 0.72, TIP], [0.001, TIP]].map(p => new THREE.Vector2(p[0], p[1]));
    const geo = new THREE.LatheGeometry(pts, 40).rotateZ(-Math.PI / 2);
    cath = new THREE.Mesh(geo, cathMat); group.add(cath);
    hubMat.color.set(GAUGES[g].color);
  }
  setGauge(20);

  function metrics() {
    const D = vein.D, Rv = D / 2;
    const ratio = GAUGES[gauge].od / D;
    const occ = ratio * ratio;            // fracción del área ocupada
    const free = Math.max(0, 1 - occ);
    return { ratio, occ, free, Rv };
  }

  function update(dt, t) {
    const { Rv, free, ratio } = metrics();
    veinMesh.scale.set(1, Rv, Rv); back.scale.set(1, Rv * 0.995, Rv * 0.995); irrit.scale.set(1, Rv, Rv);
    const vmax = 9 * free * free + 0.25;
    for (let i = 0; i < N; i++) {
      const c = cells[i];
      let r = c.r * (Rv - 0.35);
      if (c.x < TIP + 0.5) r = rc + 0.3 + c.r * Math.max(0.05, Rv - rc - 0.65);
      const v = vmax * (1 - (r / Rv) ** 2) + 0.15;
      c.x += v * dt;
      if (c.x > 32) { c.x = -32; }
      tmpV.set(c.x, r * Math.cos(c.a), r * Math.sin(c.a));
      c.rot.z += dt * 0.6;
      tmpQ.setFromEuler(c.rot);
      tmpM.compose(tmpV, tmpQ, tmpS.set(1, 1, 1));
      rbc.setMatrixAt(i, tmpM);
    }
    rbc.instanceMatrix.needsUpdate = true;
    // infusato: se diluye según el flujo que pasa alrededor del catéter
    const mix = 0.15 + 2.2 * free * free;     // velocidad de dispersión radial
    for (let i = 0; i < M2; i++) {
      const p = parts[i];
      p.age += dt;
      if (p.age > 4) { p.age = 0; p.x = TIP; p.r = Math.random() * rc * 0.6; p.a = Math.random() * Math.PI * 2; }
      const vloc = vmax * (1 - (p.r / Rv) ** 2) + 0.15;
      p.x += (vloc + 2.5 * Math.exp(-p.age * 2)) * dt;
      p.r = Math.min(Rv - 0.2, p.r + mix * dt * (0.4 + Math.random()));
      const conc = Math.max(0.05, 1 - (p.r / Rv) * free * 1.2);
      const s = 0.6 + conc * 0.9;
      tmpV.set(p.x, p.r * Math.cos(p.a), p.r * Math.sin(p.a));
      tmpM.compose(tmpV, tmpQ.identity(), tmpS.set(s, s, s));
      infm.setMatrixAt(i, tmpM);
    }
    infm.instanceMatrix.needsUpdate = true;
    irritMat.opacity = THREE.MathUtils.clamp((ratio - 0.42) * 1.6, 0, 0.45) * (0.75 + 0.25 * Math.sin(t * 3));
  }

  return { group, vein, setGauge, update, metrics, camera: { pos: [16, 12, 40], target: [0, 0, 0] } };
}

// ===========================================================================
// 2) BIOMATERIAL A 37 °C: PU vs FEP dentro de una vena curva
// ===========================================================================
export function createBioScene() {
  const group = new THREE.Group();
  const R = 2.0, cr = 0.55, X0 = -24, X1 = 22, CL = 14; // catéter llega hasta x = CL
  const lanes = [{ y: 6.5, kind: 'pu' }, { y: -6.5, kind: 'fep' }];
  const state = { t: 0 };   // 0 = recién insertado (20 °C), 1 = 30 min (37 °C, hidratado)
  for (const ln of lanes) {
    ln.veinMat = new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: 0.5, side: THREE.DoubleSide, depthWrite: false });
    ln.cathMat = new THREE.MeshPhysicalMaterial({ color: ln.kind === 'pu' ? 0xf7f4ee : 0xe8f1fb, roughness: ln.kind === 'pu' ? 0.35 : 0.12, clearcoat: 0.8 });
    ln.vein = new THREE.Mesh(new THREE.BufferGeometry(), ln.veinMat);
    ln.cath = new THREE.Mesh(new THREE.BufferGeometry(), ln.cathMat);
    group.add(ln.vein, ln.cath);
  }
  const bend = (x, k) => k * (x - X0) * (x - X0);
  let lastContact = { pu: 0, fep: 0 };

  function softness(kind) { return kind === 'pu' ? 0.14 + 0.74 * smooth(0, 1, state.t) : 0.12; }

  function rebuild(time) {
    const k = 0.0024 * (1 + 0.3 * Math.sin(time * 1.3)); // micromovimiento del brazo
    for (const ln of lanes) {
      const veinPts = []; for (let i = 0; i <= 60; i++) { const x = X0 + (X1 - X0) * i / 60; veinPts.push(new THREE.Vector3(x, ln.y + bend(x, k), 0)); }
      const vc = new THREE.CatmullRomCurve3(veinPts);
      const s = softness(ln.kind);
      const maxDev = R - cr - 0.04;
      const cy = x => x > X0 ? bend(x, k) - Math.min((1 - s) * bend(x, k), maxDev) : 0; // la pared limita al catéter rígido
      const cPts = []; for (let i = 0; i <= 40; i++) { const x = X0 - 6 + (CL - X0 + 6) * i / 40; cPts.push(new THREE.Vector3(x, ln.y + cy(x), 0)); }
      const cc = new THREE.CatmullRomCurve3(cPts);
      ln.vein.geometry.dispose(); ln.cath.geometry.dispose();
      const vg = new THREE.TubeGeometry(vc, 90, R, 28, false);
      ln.cath.geometry = new THREE.TubeGeometry(cc, 60, cr, 14, false);
      // contacto: desviación catéter vs eje de la vena
      const pos = vg.attributes.position; const col = new Float32Array(pos.count * 3);
      const base = new THREE.Color(0x9c5a68), hot = new THREE.Color(0xff1a1a);
      let maxC = 0;
      for (let i = 0; i < pos.count; i++) {
        const x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i);
        let c = 0;
        if (x > X0 && x < CL) {
          const d = Math.hypot(y - (ln.y + cy(x)), z);
          c = THREE.MathUtils.clamp(1 - (d - cr) / 0.7, 0, 1);
        }
        maxC = Math.max(maxC, c);
        const cl = base.clone().lerp(hot, c);
        col[i * 3] = cl.r; col[i * 3 + 1] = cl.g; col[i * 3 + 2] = cl.b;
      }
      vg.setAttribute('color', new THREE.BufferAttribute(col, 3));
      ln.vein.geometry = vg;
      lastContact[ln.kind] = maxC;
    }
  }
  function update(dt, t) { rebuild(t); }
  rebuild(0);
  return { group, state, update, lanes, contact: () => lastContact, softness, camera: { pos: [-2, 1, 42], target: [-2, 1, 0] } };
}

// ===========================================================================
// 3) MOLECULAR
// ===========================================================================
const EL = {
  C: { c: 0x6b7280, r: 0.34 }, H: { c: 0xf1f5f9, r: 0.2 }, O: { c: 0xef4444, r: 0.31 }, N: { c: 0x3b82f6, r: 0.32 },
  F: { c: 0x7ee2a8, r: 0.29 }, Si: { c: 0xe0b03a, r: 0.42 }, Fe: { c: 0x9ca3af, r: 0.62 }, Cr: { c: 0x5fa58c, r: 0.6 }, Ni: { c: 0xd8d4c8, r: 0.6 },
};

function buildPU() {
  const atoms = [], bonds = [], hb = [], water = [];
  const add = (el, x, y, z, cls, coil) => { atoms.push({ el, b: new THREE.Vector3(x, y, z), cls, ph: Math.random() * 6.28, coil: coil || new THREE.Vector3() }); return atoms.length - 1; };
  const nC = 4, gap = 3.3, Hs = [], Os = [];
  for (let c = 0; c < nC; c++) {
    const y0 = (c - (nC - 1) / 2) * gap; let x = -21; let prev = -1; const phase = Math.random() * 6;
    const link = i => { if (prev >= 0) bonds.push([prev, i]); prev = i; };
    Hs[c] = []; Os[c] = [];
    const urethane = (hUp) => {
      const iO = add('O', x, y0, 0, 'hard'); link(iO); x += 0.95;
      const iC = add('C', x, y0, 0, 'hard'); link(iC); const iOd = add('O', x, y0 - 1.05, 0, 'hard'); bonds.push([iC, iOd]); Os[c].push(iOd); x += 0.95;
      const iN = add('N', x, y0, 0, 'hard'); link(iN); const iH = add('H', x, y0 + 0.9, 0, 'hard'); bonds.push([iN, iH]); Hs[c].push(iH); x += 0.95;
    };
    const ringAt = () => {
      const cx = x + 1.15; const ids = [];
      for (let k = 0; k < 6; k++) { const a = Math.PI + k * Math.PI / 3; ids.push(add('C', cx + 1.15 * Math.cos(a), y0, 1.15 * Math.sin(a), 'hard')); }
      for (let k = 0; k < 6; k++) bonds.push([ids[k], ids[(k + 1) % 6]]);
      link(ids[0]); prev = ids[3]; x = cx + 1.15 + 0.95;
    };
    const soft = () => {
      for (let k = 0; k < 10; k++) {
        const el = (k % 5 === 4) ? 'O' : 'C';
        const coil = new THREE.Vector3(0, Math.sin(x * 0.55 + phase) * 1.1, Math.cos(x * 0.42 + phase * 1.3) * 1.5);
        const i = add(el, x, y0 + (k % 2 ? 0.32 : -0.32), 0, 'soft', coil); link(i); x += 0.92;
      }
    };
    soft(); urethane(); ringAt(); { const i = add('C', x, y0, 0, 'hard'); link(i); x += 0.95; } ringAt();
    // segundo uretano invertido (N primero)
    { const iN = add('N', x, y0, 0, 'hard'); link(iN); const iH = add('H', x, y0 + 0.9, 0, 'hard'); bonds.push([iN, iH]); Hs[c].push(iH); x += 0.95;
      const iC = add('C', x, y0, 0, 'hard'); link(iC); const iOd = add('O', x, y0 - 1.05, 0, 'hard'); bonds.push([iC, iOd]); Os[c].push(iOd); x += 0.95;
      const iO = add('O', x, y0, 0, 'hard'); link(iO); x += 0.95; }
    soft();
  }
  for (let c = 0; c < nC - 1; c++) for (let k = 0; k < Hs[c].length; k++) if (Os[c + 1][k] !== undefined) hb.push([Hs[c][k], Os[c + 1][k]]);
  for (let i = 0; i < 22; i++) {
    const side = Math.random() < 0.5 ? -1 : 1;
    const x = side < 0 ? -19 + Math.random() * 8 : 12 + Math.random() * 8;
    const y = (Math.random() - 0.5) * gap * nC, z = (Math.random() - 0.5) * 4;
    const o = add('O', x, y, z, 'water'); const h1 = add('H', x + 0.6, y + 0.45, z, 'water'); const h2 = add('H', x - 0.6, y + 0.45, z, 'water');
    bonds.push([o, h1], [o, h2]); water.push(o, h1, h2);
  }
  return { atoms, bonds, hb };
}

function buildFEP() {
  const atoms = [], bonds = [];
  const add = (el, v, cls = 'rigid') => { atoms.push({ el, b: v.clone(), cls, ph: Math.random() * 6.28, coil: new THREE.Vector3() }); return atoms.length - 1; };
  const centers = [[-2.6, -2.6], [2.6, -2.6], [-2.6, 2.6], [2.6, 2.6], [0, 0]];
  for (const [cy, cz] of centers) {
    let prev = -1;
    for (let i = 0; i < 26; i++) {
      const a = i * (6 / 13) * Math.PI * 2;
      const C = new THREE.Vector3(-16 + i * 1.28, cy + 0.42 * Math.cos(a), cz + 0.42 * Math.sin(a));
      const ic = add('C', C); if (prev >= 0) bonds.push([prev, ic]); prev = ic;
      const rad = new THREE.Vector3(0, Math.cos(a), Math.sin(a));
      const perp = new THREE.Vector3(1, 0, 0);
      for (const s of [1, -1]) {
        const dir = rad.clone().multiplyScalar(0.75).addScaledVector(perp, s * 0.55).normalize();
        if (i % 9 === 4 && s === 1) { // grupo lateral CF3 (lo que distingue FEP de PTFE)
          const c2 = add('C', C.clone().addScaledVector(rad, 1.4)); bonds.push([ic, c2]);
          for (let k = 0; k < 3; k++) { const aa = k * 2.094; const d2 = rad.clone().multiplyScalar(0.5).add(new THREE.Vector3(Math.cos(aa) * 0.8, 0, 0)).add(perp.clone().cross(rad).multiplyScalar(Math.sin(aa) * 0.8)); const f = add('F', atoms[c2].b.clone().addScaledVector(d2.normalize(), 1.15)); bonds.push([c2, f]); }
        } else { const f = add('F', C.clone().addScaledVector(dir, 1.15)); bonds.push([ic, f]); }
      }
    }
  }
  return { atoms, bonds, hb: [] };
}

function buildSteel() {
  const atoms = [];
  const a = 2.3, nx = 7, ny = 3, nz = 4;
  const basis = [[0, 0, 0], [0.5, 0.5, 0], [0.5, 0, 0.5], [0, 0.5, 0.5]];
  for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) for (let k = 0; k < nz; k++) for (const b of basis) {
    const r = Math.random(); const el = r < 0.71 ? 'Fe' : r < 0.9 ? 'Cr' : 'Ni';
    atoms.push({ el, b: new THREE.Vector3((i + b[0]) * a - nx * a / 2, (j + b[1]) * a - ny * a, (k + b[2]) * a - nz * a / 2), cls: 'metal', ph: Math.random() * 6.28, coil: new THREE.Vector3() });
  }
  // película pasiva Cr2O3 (amorfa, 1–3 nm)
  for (let i = 0; i < 150; i++) {
    const el = Math.random() < 0.4 ? 'Cr' : 'O';
    atoms.push({ el, b: new THREE.Vector3((Math.random() - 0.5) * nx * a, 0.9 + Math.random() * 1.9, (Math.random() - 0.5) * nz * a), cls: 'oxide', ph: Math.random() * 6.28, coil: new THREE.Vector3() });
  }
  return { atoms, bonds: [], hb: [] };
}

function buildPDMS() {
  const atoms = [], bonds = [];
  const add = (el, v, cls = 'flex') => { atoms.push({ el, b: v.clone(), cls, ph: Math.random() * 6.28, coil: new THREE.Vector3(Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5).multiplyScalar(1.2) }); return atoms.length - 1; };
  for (let c = 0; c < 3; c++) {
    let p = new THREE.Vector3(-14, (c - 1) * 4.2, (Math.random() - 0.5) * 2); let dir = new THREE.Vector3(1, 0, 0); let prev = -1;
    for (let i = 0; i < 26; i++) {
      const el = i % 2 === 0 ? 'Si' : 'O';
      const id = add(el, p); if (prev >= 0) bonds.push([prev, id]); prev = id;
      if (el === 'Si') {
        for (const s of [1, -1]) {
          const side = new THREE.Vector3(0, s, 0).applyAxisAngle(dir, Math.random() * 0.6).add(new THREE.Vector3(0, 0, s * 0.6)).normalize();
          const cc = add('C', p.clone().addScaledVector(side, 1.6)); bonds.push([id, cc]);
          for (let k = 0; k < 3; k++) { const hdir = side.clone().add(new THREE.Vector3(Math.cos(k * 2.1), Math.sin(k * 2.1), Math.cos(k * 1.3)).multiplyScalar(0.8)).normalize(); const h = add('H', atoms[cc].b.clone().addScaledVector(hdir, 0.95)); bonds.push([cc, h]); }
        }
      }
      dir = dir.clone().add(new THREE.Vector3(0.15, (Math.random() - 0.5) * 0.9, (Math.random() - 0.5) * 0.9)).normalize();
      if (dir.x < 0.4) dir.x = 0.4; dir.normalize();
      p = p.clone().addScaledVector(dir, 1.5);
    }
  }
  return { atoms, bonds, hb: [] };
}

export function createMoleculeScene() {
  const group = new THREE.Group();
  let cur = null;
  const state = { T: 20, kind: 'pu', t: 0 };
  const bondMat = new THREE.MeshStandardMaterial({ color: 0xaab2bd, roughness: 0.5 });
  const bondGeo = new THREE.CylinderGeometry(0.09, 0.09, 1, 8);
  const hbMat = new THREE.LineDashedMaterial({ color: 0x7dd3fc, dashSize: 0.18, gapSize: 0.14 });

  function clear() {
    if (!cur) return;
    group.remove(cur.g);
    cur.g.traverse(o => { if (o.geometry) o.geometry.dispose(); });
    cur = null;
  }

  function build(kind) {
    clear(); state.kind = kind;
    if (kind === 'sangre') { cur = buildBloodInterface(); group.add(cur.g); return; }
    const data = kind === 'pu' ? buildPU() : kind === 'fep' ? buildFEP() : kind === 'steel' ? buildSteel() : buildPDMS();
    const g = new THREE.Group();
    const c = new THREE.Vector3(); data.atoms.forEach(a => c.add(a.b)); c.divideScalar(data.atoms.length);
    data.atoms.forEach(a => a.b.sub(c));
    const byEl = {};
    data.atoms.forEach((a, i) => { (byEl[a.el] ||= []).push(i); });
    const meshes = {};
    for (const el in byEl) {
      const m = new THREE.InstancedMesh(new THREE.SphereGeometry(EL[el].r, 18, 12), new THREE.MeshPhysicalMaterial({ color: EL[el].c, roughness: 0.3, clearcoat: 0.6, metalness: ['Fe', 'Cr', 'Ni'].includes(el) ? 0.6 : 0 }), byEl[el].length);
      byEl[el].forEach((ai, k) => { data.atoms[ai].mesh = m; data.atoms[ai].k = k; });
      meshes[el] = m; g.add(m);
    }
    const bonds = data.bonds.length ? new THREE.InstancedMesh(bondGeo, bondMat, data.bonds.length) : null;
    if (bonds) g.add(bonds);
    let hbl = null;
    if (data.hb.length) {
      const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(data.hb.length * 6), 3));
      hbl = new THREE.LineSegments(geo, hbMat); g.add(hbl);
    }
    cur = { g, data, meshes, bonds, hbl, pos: data.atoms.map(a => a.b.clone()) };
    group.add(g);
    // etiquetas: qué es cada cosa y qué propiedad da (siguen al átomo animado)
    const near = (cls, x, y, z) => { let best = -1, bd = 1e9; const t = new THREE.Vector3(x, y, z); data.atoms.forEach((a, i) => { if (a.cls !== cls && !(cls === 'Si' && a.el === 'Si') && !(cls === 'F' && a.el === 'F') && !(cls === 'Cbb' && a.el === 'C')) return; const d = a.b.distanceTo(t); if (d < bd) { bd = d; best = i; } }); return best; };
    const L = {
      pu: () => [['Puente de hidrógeno: amarra las cadenas → firmeza', data.hb.length ? { hb: 0 } : null], ['Segmento blando: a 37 °C se mueve → flexible', { i: near('soft', 11, -5, 0), r: 1 }]],
      steel: () => [['Óxido de cromo (1–3 nm): no se oxida con la sangre', { i: near('oxide', 4, 3, 0) }], ['Red de Fe–Cr–Ni: rígida, permite un filo fino', { i: near('metal', -6, -6, 5) }]],
      pdms: () => [['Enlace Si–O: gira libre → elástico, se cierra solo', { i: near('Si', -6, 4, 0) }], ['Grupos metilo: superficie lisa e hidrófoba', { i: near('Cbb', 2, -4, 0) }]],
      fep: () => [['Flúor: capa lisa, no absorbe agua', { i: near('F', -8, 3, 3) }], ['Esqueleto rígido: no se ablanda a 37 °C', { i: near('Cbb', 2, -3, 0) }]],
    }[kind];
    cur.labels = (L ? L() : []).filter(l => l[1] && (l[1].hb != null || l[1].i >= 0)).map(([txt, ref]) => ({ txt, ref, r: !!ref.r, v: new THREE.Vector3() }));
  }

  function update(dt, t) {
    if (!cur) return;
    if (cur.update) { cur.update(dt, t, state); return; }
    const soft = smooth(20, 37, state.T);
    const { data, pos } = cur;
    data.atoms.forEach((a, i) => {
      let amp, coilF = 0, sc = 1;
      switch (a.cls) {
        case 'soft': amp = 0.04 + 0.2 * soft; coilF = 0.15 + 0.95 * soft; break;
        case 'hard': amp = 0.035 + 0.025 * soft; break;
        case 'water': amp = 0.25; sc = soft; break;
        case 'rigid': amp = 0.03 + 0.01 * soft; break;
        case 'metal': amp = 0.03 + 0.015 * soft; break;
        case 'oxide': amp = 0.04; break;
        default: amp = 0.12 + 0.05 * soft; coilF = 0.5 + 0.3 * Math.sin(t * 0.5 + a.ph);
      }
      const p = pos[i].copy(a.b).addScaledVector(a.coil, coilF);
      if (a.cls === 'water') p.x += Math.sin(t * 0.4 + a.ph) * 1.2;
      p.x += Math.sin(t * 7.1 + a.ph) * amp; p.y += Math.sin(t * 6.3 + a.ph * 1.7) * amp; p.z += Math.sin(t * 5.7 + a.ph * 2.3) * amp;
      tmpM.compose(p, tmpQ.identity(), tmpS.setScalar(Math.max(sc, 0.0001)));
      a.mesh.setMatrixAt(a.k, tmpM);
    });
    for (const m of Object.values(cur.meshes)) m.instanceMatrix.needsUpdate = true;
    if (cur.bonds) {
      data.bonds.forEach(([i, j], k) => {
        const a = pos[i], b = pos[j];
        tmpV.subVectors(b, a); const len = tmpV.length();
        tmpQ.setFromUnitVectors(UP, tmpV.divideScalar(len || 1));
        const vis = (data.atoms[i].cls === 'water' ? soft : 1);
        tmpM.compose(tmpS.addVectors(a, b).multiplyScalar(0.5), tmpQ, new THREE.Vector3(vis, len * (vis > 0.01 ? 1 : 0.0001), vis));
        cur.bonds.setMatrixAt(k, tmpM);
      });
      cur.bonds.instanceMatrix.needsUpdate = true;
    }
    for (const l of cur.labels || []) {
      if (l.ref.hb != null) { const [i, j] = data.hb[l.ref.hb]; l.v.addVectors(pos[i], pos[j]).multiplyScalar(0.5); } else l.v.copy(pos[l.ref.i]);
      l.v.y += 0.4; group.localToWorld(l.v);
    }
    if (cur.hbl) {
      const arr = cur.hbl.geometry.attributes.position.array;
      data.hb.forEach(([i, j], k) => { arr.set([pos[i].x, pos[i].y, pos[i].z, pos[j].x, pos[j].y, pos[j].z], k * 6); });
      cur.hbl.geometry.attributes.position.needsUpdate = true; cur.hbl.computeLineDistances();
    }
  }

  build('pu');
  return { group, state, build, update, labels: () => (cur?.labels || []).map(l => [l.txt, l.v, l.r]), camera: { pos: [0, 5, 40], target: [0, 0, 0] } };
}

// Interfaz superficie–sangre: albúmina -> fibrinógeno (Vroman) -> plaquetas -> fibrina
function buildBloodInterface() {
  const g = new THREE.Group();
  const surf = new THREE.Mesh(new THREE.BoxGeometry(40, 1.2, 24), new THREE.MeshPhysicalMaterial({ color: 0xeef2f6, roughness: 0.25, clearcoat: 1 }));
  surf.position.y = -0.6; g.add(surf);
  const lab = new THREE.Mesh(new THREE.PlaneGeometry(40, 24), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.0 }));
  g.add(lab);
  const NA = 160, NF = 90, NP = 14, NR = 18;
  const alb = new THREE.InstancedMesh(new THREE.SphereGeometry(0.55, 14, 10), new THREE.MeshPhysicalMaterial({ color: 0x60a5fa, roughness: 0.4, clearcoat: 0.5 }), NA);
  const fibG = new THREE.CapsuleGeometry(0.28, 3.4, 4, 10);
  const fib = new THREE.InstancedMesh(fibG, new THREE.MeshPhysicalMaterial({ color: 0xfacc15, roughness: 0.4, clearcoat: 0.5 }), NF);
  const plt = new THREE.InstancedMesh(new THREE.SphereGeometry(1.3, 20, 14), new THREE.MeshPhysicalMaterial({ color: 0xc084fc, roughness: 0.5 }), NP);
  const rbc = new THREE.InstancedMesh(rbcGeometry(1.9), new THREE.MeshStandardMaterial({ color: 0xb3121f, roughness: 0.45 }), NR);
  const strands = new THREE.Group(); g.add(alb, fib, plt, rbc, strands);
  const strandMat = new THREE.MeshStandardMaterial({ color: 0xfef3c7, roughness: 0.6, transparent: true, opacity: 0 });
  for (let i = 0; i < 26; i++) {
    const a = new THREE.Vector3((Math.random() - 0.5) * 34, 0.5 + Math.random() * 3, (Math.random() - 0.5) * 20);
    const b = a.clone().add(new THREE.Vector3((Math.random() - 0.5) * 16, Math.random() * 2, (Math.random() - 0.5) * 12));
    const curve = new THREE.CatmullRomCurve3([a, a.clone().lerp(b, 0.5).add(new THREE.Vector3(0, 1.5, 0)), b]);
    strands.add(new THREE.Mesh(new THREE.TubeGeometry(curve, 20, 0.07, 5), strandMat));
  }
  const A = Array.from({ length: NA }, () => ({ x: (Math.random() - 0.5) * 38, z: (Math.random() - 0.5) * 22, y0: 4 + Math.random() * 12, d: Math.random() * 0.25 }));
  const F = Array.from({ length: NF }, () => ({ x: (Math.random() - 0.5) * 38, z: (Math.random() - 0.5) * 22, y0: 6 + Math.random() * 12, d: 0.2 + Math.random() * 0.35, ry: Math.random() * Math.PI }));
  const Pl = Array.from({ length: NP }, () => ({ x: (Math.random() - 0.5) * 30, z: (Math.random() - 0.5) * 16, y0: 10 + Math.random() * 6, d: 0.45 + Math.random() * 0.3 }));
  const Rb = Array.from({ length: NR }, () => ({ x: (Math.random() - 0.5) * 40, y: 7 + Math.random() * 8, z: (Math.random() - 0.5) * 22, s: 0.6 + Math.random() * 0.8, r: new THREE.Euler(Math.random() * 3, Math.random() * 3, 0) }));
  const spikeGeo = new THREE.ConeGeometry(0.22, 1.2, 6);
  const spikes = new THREE.InstancedMesh(spikeGeo, plt.material, NP * 8); g.add(spikes);
  function update(dt, t, st) {
    const T = st.t; // 0..1
    A.forEach((a, i) => {
      const land = smooth(a.d, a.d + 0.08, T); const leave = smooth(0.25 + a.d, 0.45 + a.d, T);
      const y = THREE.MathUtils.lerp(a.y0, 0.55, land) + leave * (4 + a.y0 * 0.5);
      const s = 1 - leave * 0.999;
      tmpM.compose(tmpV.set(a.x + Math.sin(t + i) * 0.1 * (1 - land), y, a.z), tmpQ.identity(), tmpS.setScalar(s));
      alb.setMatrixAt(i, tmpM);
    });
    F.forEach((f, i) => {
      const land = smooth(f.d, f.d + 0.12, T);
      const y = THREE.MathUtils.lerp(f.y0, 0.32, land);
      tmpQ.setFromEuler(new THREE.Euler(0, f.ry, Math.PI / 2 * land + (1 - land) * (i % 3)));
      const unfold = 1 + 0.35 * smooth(f.d + 0.12, f.d + 0.3, T);
      tmpM.compose(tmpV.set(f.x, y, f.z), tmpQ, tmpS.set(1, unfold, 1));
      fib.setMatrixAt(i, tmpM);
    });
    Pl.forEach((p, i) => {
      const land = smooth(p.d, p.d + 0.12, T); const act = smooth(p.d + 0.1, p.d + 0.25, T);
      const y = THREE.MathUtils.lerp(p.y0, 1.0 - 0.35 * act, land);
      tmpM.compose(tmpV.set(p.x, y, p.z), tmpQ.identity(), tmpS.set(1 + 0.5 * act, 1 - 0.45 * act, 1 + 0.5 * act));
      plt.setMatrixAt(i, tmpM);
      for (let k = 0; k < 8; k++) {
        const a = k * Math.PI / 4; const d = new THREE.Vector3(Math.cos(a), 0.15, Math.sin(a)).normalize();
        tmpQ.setFromUnitVectors(UP, d);
        tmpM.compose(tmpV.set(p.x, y, p.z).addScaledVector(d, 1.8 * (1 + 0.5 * act)), tmpQ, tmpS.setScalar(Math.max(act, 0.0001)));
        spikes.setMatrixAt(i * 8 + k, tmpM);
      }
    });
    Rb.forEach((r, i) => {
      r.x += dt * 3; if (r.x > 22) r.x = -22; r.r.x += dt * 0.5;
      const trap = smooth(0.8, 1, T) * (i % 2);
      tmpQ.setFromEuler(r.r);
      tmpM.compose(tmpV.set(r.x, THREE.MathUtils.lerp(r.y, 3 + (i % 3), trap), r.z), tmpQ, tmpS.setScalar(r.s));
      rbc.setMatrixAt(i, tmpM);
    });
    strandMat.opacity = smooth(0.7, 0.95, T);
    [alb, fib, plt, rbc, spikes].forEach(m => m.instanceMatrix.needsUpdate = true);
  }
  return { g, update };
}

// ===========================================================================
// 4) INSERCIÓN IN VIVO
// ===========================================================================
export function createInsertionScene() {
  const group = new THREE.Group();
  const C = -4.0, R0 = 1.6, W = 0.32, X0 = -42, X1 = 52, Z0 = -18;
  const box = (x0, x1, y0, y1, z0, z1, mat) => { const m = new THREE.Mesh(new THREE.BoxGeometry(x1 - x0, y1 - y0, z1 - z0), mat); m.position.set((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2); group.add(m); return m; };
  const skinMat = new THREE.MeshStandardMaterial({ map: TEX.skin(), roughness: 0.7 });
  const epiMat = new THREE.MeshStandardMaterial({ color: 0xc98c70, roughness: 0.8 });
  const derMat = new THREE.MeshStandardMaterial({ map: TEX.dermis(), roughness: 0.75 });
  const fatMat = new THREE.MeshStandardMaterial({ map: TEX.fat(), roughness: 0.8 });
  const muscle = new THREE.MeshStandardMaterial({ color: 0x8e2f35, roughness: 0.7 });
  const band0 = -1.75, band1 = C - (R0 * 1.19 + W) - 0.05;
  box(X0, X1, -0.35, 0, Z0, 0, [epiMat, epiMat, skinMat, epiMat, epiMat, epiMat]);
  box(X0, X1, -1.5, -0.35, Z0, 0, derMat);
  box(X0, X1, band0, -1.5, Z0, 0, fatMat);
  box(X0, X1, band1, band0, Z0, -(R0 * 1.19 + W) - 0.05, fatMat);
  box(X0, X1, -10, band1, Z0, 0, fatMat);
  box(X0, X1, -14, -10, Z0, 0, muscle);

  // vena (mitad posterior, cortada longitudinalmente en z = 0)
  const veinG = new THREE.Group(); veinG.position.y = C; group.add(veinG);
  const len = X1 - X0, cx = (X0 + X1) / 2;
  const half = (r, mat, side, full = false) => { const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, len, 64, 1, true, full ? 0 : Math.PI / 2, full ? Math.PI * 2 : Math.PI).rotateZ(-Math.PI / 2), mat); m.position.x = cx; m.material.side = side; veinG.add(m); return m; };
  const advMat = new THREE.MeshStandardMaterial({ color: 0x8d4a68, roughness: 0.6 });
  const intimaTex = TEX.endothelium(); intimaTex.repeat.set(10, 1);
  const intMat = new THREE.MeshStandardMaterial({ map: intimaTex, roughness: 0.55, color: 0xffffff });
  half(R0 + W, advMat, THREE.FrontSide);
  const intima = half(R0, intMat, THREE.BackSide);
  const frontHalf = new THREE.Mesh(new THREE.CylinderGeometry(R0, R0, len, 64, 1, true, -Math.PI / 2, Math.PI).rotateZ(-Math.PI / 2), new THREE.MeshStandardMaterial({ map: intimaTex, roughness: 0.55, side: THREE.BackSide }));
  frontHalf.position.x = cx; frontHalf.visible = false; veinG.add(frontHalf);
  // caras de corte de la pared (íntima / media / adventicia)
  const strip = (y0, y1, color) => { for (const s of [1, -1]) { const m = new THREE.Mesh(new THREE.PlaneGeometry(len, y1 - y0), new THREE.MeshStandardMaterial({ color, roughness: 0.6 })); m.position.set(cx, s * (y0 + y1) / 2, 0.002); veinG.add(m); } };
  strip(R0, R0 + 0.06, 0xf3c9cc); strip(R0 + 0.06, R0 + 0.22, 0xb4505f); strip(R0 + 0.22, R0 + W, 0x8d4a68);
  // válvula venosa
  const valveMat = new THREE.MeshStandardMaterial({ color: 0xf0b9c0, roughness: 0.5, side: THREE.DoubleSide, transparent: true, opacity: 0.9 });
  for (const s of [1, -1]) { const v = new THREE.Mesh(new THREE.ConeGeometry(R0 * 0.98, 4, 24, 1, true, Math.PI / 2, Math.PI), valveMat); v.rotation.z = -Math.PI / 2; v.scale.set(1, 1, 0.5); v.position.set(36, 0, 0); v.rotation.x = s > 0 ? 0 : Math.PI; veinG.add(v); }

  // sangre: glóbulos rojos
  const NC = 520;
  const rbcMat = new THREE.MeshStandardMaterial({ color: 0xb3121f, roughness: 0.45, emissive: 0x1a0002 });
  const rbc = new THREE.InstancedMesh(rbcGeometry(0.36), rbcMat, NC); veinG.add(rbc);
  const cells = Array.from({ length: NC }, () => ({ x: X0 + Math.random() * len, r: Math.sqrt(Math.random()) * (R0 - 0.3), a: Math.random() * Math.PI * 2, rot: new THREE.Euler(Math.random() * 3, Math.random() * 3, 0) }));
  const clipPlane = new THREE.Plane(new THREE.Vector3(0, 0, -1), 0);
  rbcMat.clippingPlanes = [clipPlane];

  // ligadura
  const tq = new THREE.Mesh(new THREE.BoxGeometry(7, 1.0, 19), new THREE.MeshPhysicalMaterial({ color: 0x2f6fde, roughness: 0.5, clearcoat: 0.4 }));
  tq.position.set(46, 0.5, -9); group.add(tq);
  // antiséptico
  const chg = new THREE.Mesh(new THREE.CircleGeometry(11, 48), new THREE.MeshBasicMaterial({ map: TEX.radial('235,140,60'), transparent: true, depthWrite: false, opacity: 0 }));
  chg.rotation.x = -Math.PI / 2; chg.position.set(-6, 0.03, -6); group.add(chg);
  // apósito transparente
  const dressGeo = new THREE.BoxGeometry(30, 4.2, 20);
  const dress = new THREE.Mesh(dressGeo, new THREE.MeshStandardMaterial({ color: 0xdbeafe, roughness: 0.1, metalness: 0, transparent: true, opacity: 0, depthWrite: false }));
  const dressEdge = new THREE.LineSegments(new THREE.EdgesGeometry(dressGeo), new THREE.LineBasicMaterial({ color: 0x9fd4ff, transparent: true, opacity: 0 }));
  dress.add(dressEdge);
  dress.position.set(-10, 2.1, -5); group.add(dress);
  // infusato (lavado)
  const NI = 140;
  const infMat = new THREE.MeshStandardMaterial({ color: 0x5fb8ff, emissive: 0x0a3a66, transparent: true, opacity: 0.9 });
  infMat.clippingPlanes = [clipPlane];
  const infm = new THREE.InstancedMesh(new THREE.SphereGeometry(0.13, 8, 6), infMat, NI); veinG.add(infm);
  const infP = Array.from({ length: NI }, () => ({ age: Math.random() * 3, x: 0, r: 0, a: 0 }));

  let dev = null;
  const st = { theta: 15, sN: -30, sC: -31.6, tq: 0, k: 1, chg: 0, dress: 0, flush: 0, endo: 0, flash: 0, withdraw: 0, connect: 0 };
  function setDevice(brandKey, gauge) {
    if (dev) { group.remove(dev.outer); }
    dev = buildDevice(brandKey, gauge);
    group.add(dev.outer);
  }
  const d = new THREE.Vector3();
  function placeDevice() {
    const th = THREE.MathUtils.degToRad(st.theta);
    d.set(Math.cos(th), -Math.sin(th), 0);
    const L = dev.L;
    dev.outer.rotation.z = -th;
    dev.outer.position.copy(d).multiplyScalar(st.sC - L);
    dev.state.ndlOffset = st.sN - st.sC - dev.tipExt;
    dev.state.withdraw = st.withdraw;
    dev.state.flash1 = st.flash;
    dev.state.flash2 = st.flash > 0.4 ? Math.min(1, (st.flash - 0.4) * 2) : 0;
    dev.state.blood = st.withdraw > 0.3 ? 1 : 0;
    dev.state.luer = dev.brand.extension ? st.connect : 0; // Nexiva: se conecta en el extremo de la extensión
    dev.apply(0, 0);
    dev.ndl.visible = st.withdraw < 0.98;
    if (dev.P.safety) for (const s of dev.P.safety) if (!s.isMesh) s.visible = st.withdraw < 0.98;
  }

  function needleTip() {
    const th = THREE.MathUtils.degToRad(st.theta);
    return new THREE.Vector3(Math.cos(th) * st.sN, -Math.sin(th) * st.sN, 0);
  }
  function tipInLumen() {
    const p = needleTip(); const R = R0 * st.k;
    return Math.abs(p.y - C) < R - 0.05 && p.x > X0;
  }

  function update(dt, t) {
    if (!dev) return;
    veinG.scale.set(1, st.k, st.k);
    tq.visible = st.tq > 0.01; tq.position.y = 0.5 + (1 - st.tq) * 6; tq.material.transparent = true; tq.material.opacity = st.tq;
    chg.material.opacity = st.chg * 0.85;
    dress.material.opacity = st.dress * 0.07; dressEdge.material.opacity = st.dress * 0.7; dress.visible = st.dress > 0.01;
    frontHalf.visible = st.endo > 0.5;
    rbcMat.clippingPlanes = st.endo > 0.5 ? [] : [clipPlane];
    infMat.clippingPlanes = rbcMat.clippingPlanes;
    rbcMat.needsUpdate = infMat.needsUpdate = true;
    // flujo sanguíneo (más lento con ligadura)
    const vmax = THREE.MathUtils.lerp(7, 1.2, st.tq);
    const R = R0 - 0.3;
    for (let i = 0; i < NC; i++) {
      const c = cells[i];
      c.x += vmax * (1 - (c.r / R0) ** 2) * dt + 0.05 * dt;
      if (c.x > X1) c.x = X0;
      c.rot.z += dt * 0.8;
      tmpQ.setFromEuler(c.rot);
      const cs = 1 - 0.62 * st.endo; // en la vista endoluminal se reduce el sobredimensionamiento didáctico
      tmpM.compose(tmpV.set(c.x, c.r * Math.cos(c.a), c.r * Math.sin(c.a)), tmpQ, tmpS.set(cs, cs / st.k, cs / st.k));
      rbc.setMatrixAt(i, tmpM);
    }
    rbc.instanceMatrix.needsUpdate = true;
    // flash dinámico: solo si la punta está en el lumen
    if (tipInLumen() && st.withdraw < 0.02) st.flash = Math.min(1, st.flash + dt * 0.8);
    // infusato desde la punta del catéter
    infm.visible = st.flush > 0.01;
    if (infm.visible) {
      const th = THREE.MathUtils.degToRad(st.theta);
      const tip = new THREE.Vector3(Math.cos(th) * st.sC, -Math.sin(th) * st.sC - C, 0);
      for (let i = 0; i < NI; i++) {
        const p = infP[i]; p.age += dt;
        if (p.age > 3) { p.age = 0; p.x = tip.x; p.r = 0; p.a = Math.random() * Math.PI * 2; p.y0 = tip.y / st.k; }
        p.x += (vmax * 0.8 + 4 * Math.exp(-p.age * 2)) * dt;
        p.r = Math.min(R0 - 0.25, p.r + dt * 0.9);
        const y = THREE.MathUtils.lerp(p.y0 || 0, 0, Math.min(1, p.age / 1.5)) + p.r * Math.cos(p.a);
        tmpM.compose(tmpV.set(p.x, y, p.r * Math.sin(p.a)), tmpQ.identity(), tmpS.setScalar(st.flush * (1 - p.age / 3.2) * (1 - 0.65 * st.endo)));
        infm.setMatrixAt(i, tmpM);
      }
      infm.instanceMatrix.needsUpdate = true;
    }
    placeDevice();
    // conexión: extensión al hub (marcas sin extensión integrada)
    if (dev.root.userData.ext === undefined) {
      const ext = new THREE.Group();
      const m = new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: 0.4, clearcoat: 0.3 });
      ext.add(new THREE.Mesh(new THREE.CylinderGeometry(2.3, 2.3, 6, 24).translate(0, -3, 0), m));
      const curve = new THREE.CatmullRomCurve3([new THREE.Vector3(0, -8, 0), new THREE.Vector3(-1, -18, 0), new THREE.Vector3(-6, -30, 0), new THREE.Vector3(-8, -44, 0)]);
      ext.add(new THREE.Mesh(new THREE.TubeGeometry(curve, 40, 1.0, 12), new THREE.MeshPhysicalMaterial({ color: 0xf6faff, transmission: 0.8, roughness: 0.15, thickness: 0.5 })));
      ext.position.y = dev.hubRear; dev.root.add(ext); dev.root.userData.ext = ext;
    }
    const ext = dev.root.userData.ext; ext.visible = !dev.brand.extension && st.connect > 0.01; ext.scale.setScalar(Math.max(st.connect, 0.001));
  }

  return {
    group, st, setDevice, update, needleTip, tipInLumen, C, R0,
    get dev() { return dev; },
  };
}
