// Construcción paramétrica del catéter venoso periférico por marca y calibre.
// Unidades: 1 = 1 mm. Eje local Y = eje del catéter (punta hacia +Y).
// El grupo `outer` queda orientado con la punta hacia +X del mundo.
import * as THREE from 'three';
import { BRANDS, GAUGES } from './data.js';

export function lathe(pts, seg = 56) {
  return new THREE.LatheGeometry(pts.map(p => new THREE.Vector2(Math.max(p[0], 0.001), p[1])), seg);
}

export function deviceMaterials(gaugeColor) {
  const c = new THREE.Color(gaugeColor);
  const D = THREE.DoubleSide;
  return {
    cannula: new THREE.MeshPhysicalMaterial({ color: 0xf3f6fa, roughness: 0.3, transmission: 0.45, thickness: 0.3, ior: 1.5, clearcoat: 0.7, side: D }),
    hub: new THREE.MeshPhysicalMaterial({ color: c, roughness: 0.28, transmission: 0.3, thickness: 1.5, clearcoat: 0.8, side: D }),
    hubSolid: new THREE.MeshPhysicalMaterial({ color: c, roughness: 0.42, clearcoat: 0.5, side: D }),
    clear: new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: 0.05, transmission: 0.94, thickness: 1.2, ior: 1.58, side: D }),
    white: new THREE.MeshPhysicalMaterial({ color: 0xf2f3f5, roughness: 0.45, clearcoat: 0.3, side: D }),
    steel: new THREE.MeshStandardMaterial({ color: 0xe3e8ee, metalness: 1, roughness: 0.15, side: D }),
    silicone: new THREE.MeshPhysicalMaterial({ color: 0xece2d4, roughness: 0.55, transmission: 0.2, thickness: 0.8, side: D }),
    blood: new THREE.MeshStandardMaterial({ color: 0xa0101c, roughness: 0.25, emissive: 0x300006, side: D }),
    stripe: new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.7 }),
    dark: new THREE.MeshStandardMaterial({ color: 0x30363f, roughness: 0.5 }),
    tube: new THREE.MeshPhysicalMaterial({ color: 0xf6faff, roughness: 0.12, transmission: 0.85, thickness: 0.6, side: D }),
    vent: new THREE.MeshStandardMaterial({ color: 0xfafafa, roughness: 0.95 }),
  };
}

function wingGeometry(kind) {
  const s = new THREE.Shape();
  if (kind === 'small') {
    s.moveTo(-1.6, -3); s.lineTo(-6.5, -4.2); s.quadraticCurveTo(-7.6, -6, -6.5, -8.2); s.lineTo(-1.6, -9);
    s.lineTo(1.6, -9); s.lineTo(6.5, -8.2); s.quadraticCurveTo(7.6, -6, 6.5, -4.2); s.lineTo(1.6, -3); s.closePath();
  } else if (kind === 'platform') {
    s.moveTo(-1.8, -2); s.lineTo(-5.8, -2.8); s.quadraticCurveTo(-6.6, -6, -5.8, -9.8); s.lineTo(-1.8, -10.6);
    s.lineTo(1.8, -10.6); s.lineTo(5.8, -9.8); s.quadraticCurveTo(6.6, -6, 5.8, -2.8); s.lineTo(1.8, -2); s.closePath();
  } else { // large (Nexiva)
    s.moveTo(-2, -1); s.bezierCurveTo(-9, -1, -11.5, -4, -11.5, -8); s.bezierCurveTo(-11.5, -12, -9, -15, -2, -15);
    s.lineTo(2, -15); s.bezierCurveTo(9, -15, 11.5, -12, 11.5, -8); s.bezierCurveTo(11.5, -4, 9, -1, 2, -1); s.closePath();
  }
  const g = new THREE.ExtrudeGeometry(s, { depth: 0.55, bevelEnabled: true, bevelSize: 0.18, bevelThickness: 0.12, bevelSegments: 2 });
  // forma en XY (X lateral, Y eje) -> lateral a Z local, espesor a X local
  g.rotateY(Math.PI / 2);
  return g;
}

function housingProfile(type) {
  if (type === 'curved') return [[1.0, -11.3], [1.75, -11.3], [1.75, -13], [2.5, -13.6], [2.8, -17], [2.45, -22], [2.6, -26.4], [3.1, -31], [2.8, -35], [3.15, -38], [2.4, -39.4], [1.5, -39.4], [1.5, -27], [1.25, -26.6], [1.25, -13.8], [1.0, -13.5], [1.0, -11.3]];
  return [[1.0, -11.3], [1.75, -11.3], [1.75, -13], [2.45, -13.4], [2.45, -26], [2.65, -26.4], [2.65, -38], [2.2, -38.8], [1.5, -38.8], [1.5, -27], [1.25, -26.6], [1.25, -13.8], [1.0, -13.5], [1.0, -11.3]];
}

export function buildDevice(brandKey, gauge) {
  const B = BRANDS[brandKey], G = GAUGES[gauge];
  const M = deviceMaterials(G.color);
  const L = G.len, ro = G.od / 2;
  const wall = gauge <= 16 ? 0.17 : gauge <= 20 ? 0.13 : 0.1;
  const ri = ro - wall, nro = ri - 0.012, nri = nro * 0.68, tipExt = 1.6;
  const nexiva = B.extension;
  const hubRear = nexiva ? -16 : -11.7;
  const chamberFront = nexiva ? -21 : -14.2;

  const outer = new THREE.Group();
  const root = new THREE.Group(); root.rotation.z = -Math.PI / 2; outer.add(root);
  const cath = new THREE.Group(), ndl = new THREE.Group();
  root.add(cath, ndl);
  const P = {};
  const ex = [];
  const reg = (obj, key) => { obj.traverse(o => { if (o.isMesh) o.userData.part = key; }); (P[key] ||= []).push(obj); return obj; };
  const mesh = (geo, mat) => new THREE.Mesh(geo, mat);
  const explode = (obj, x, y, z) => ex.push({ obj, base: obj.position.clone(), v: new THREE.Vector3(x, y, z) });

  // ---------- cánula ----------
  const tl = Math.min(1.6, L * 0.07);
  const cannulaG = new THREE.Group();
  const cannula = mesh(lathe([[ri, -1.6], [ro, -1.6], [ro, L - tl], [ri + 0.035, L], [ri, L], [ri, -1.6]], 40), M.cannula);
  cannulaG.add(cannula);
  for (let k = 0; k < 3; k++) {
    const a = k * Math.PI * 2 / 3 + 0.3;
    const st = mesh(new THREE.BoxGeometry(Math.max(0.05, ro * 0.12), L - tl - 1.2, 0.012), M.stripe);
    st.position.set((ro - 0.003) * Math.sin(a), (L - tl) / 2 - 0.6, (ro - 0.003) * Math.cos(a));
    st.rotation.y = a;
    cannulaG.add(st);
  }
  reg(cannulaG, 'cannula');
  // punta (zona separada solo para el hotspot)
  const tipMark = new THREE.Object3D(); tipMark.position.set(0, L, 0); cannulaG.add(tipMark);
  cath.add(cannulaG); explode(cannulaG, 0, 6, 0);

  // ---------- hub ----------
  const hubG = new THREE.Group();
  const n1 = Math.max(ro + 0.45, 1.0);
  let hubPts;
  if (nexiva) {
    hubPts = [[ro + 0.12, 0.3], [n1, -0.5], [Math.max(1.6, n1 + 0.2), -2.2], [2.3, -4.5], [2.6, -8], [2.6, -15.2], [2.3, -16], [0.6, -16], [0.6, -15], [2.0, -14.6], [2.0, -5], [ro, -1.8], [ro, 0.3], [ro + 0.12, 0.3]];
  } else {
    hubPts = [[ro + 0.12, 0.3], [n1, -0.5], [Math.max(1.3, n1 + 0.1), -2.2], [Math.max(1.75, n1 + 0.3), -4.6], [2.05, -8], [2.15, -10.4], [2.95, -10.6], [2.95, -11.5], [2.2, -11.7], [1.92, -11.7], [1.84, -9], [1.72, -5], [ro, -1.8], [ro, 0.3], [ro + 0.12, 0.3]];
  }
  const hub = mesh(lathe(hubPts), nexiva ? M.white : M.hub);
  hubG.add(hub);
  if (brandKey === 'introcan') { // rosca Luer elevada
    const th = mesh(new THREE.TorusGeometry(2.22, 0.18, 8, 40).rotateX(Math.PI / 2), M.hub);
    th.position.y = -9.6; hubG.add(th);
  }
  reg(hubG, 'hub');
  cath.add(hubG);

  if (B.alas !== 'none') {
    const w = mesh(wingGeometry(B.alas), nexiva ? M.hubSolid : M.hubSolid);
    w.position.x = nexiva ? 2.0 : 1.35; // bajo el hub (X local = abajo en el mundo)
    if (nexiva) w.position.y = -0.6;
    reg(w, 'wings'); hubG.add(w);
  }
  if (B.tab) {
    const tab = mesh(new THREE.BoxGeometry(2.6, 1.4, 0.9), M.hubSolid);
    tab.position.set(-2.9, -9.2, 0);
    reg(tab, 'tab'); hubG.add(tab);
  }

  // ---------- septum + actuador ----------
  let septum = null, actuator = null;
  const septY = nexiva ? -15.2 : -6.5;
  if (B.controlSangre) {
    septum = new THREE.Group();
    const sr = nexiva ? 1.95 : 1.74;
    const halves = [];
    for (const side of [1, -1]) {
      const piv = new THREE.Group(); piv.position.x = side * sr;
      const geo = new THREE.CylinderGeometry(sr, sr, 0.9, 32, 1, false, side > 0 ? 0 : Math.PI, Math.PI);
      const h = mesh(geo, M.silicone); h.position.x = -side * sr;
      piv.add(h); septum.add(piv); halves.push({ piv, side });
    }
    septum.userData.halves = halves;
    septum.position.y = septY;
    reg(septum, 'septum'); cath.add(septum); explode(septum, 0, 0, 10);
    if (!nexiva) {
      actuator = mesh(lathe([[0.62, -7.2], [0.88, -7.2], [0.88, -10.5], [0.62, -10.5], [0.62, -7.2]], 32), M.white);
      reg(actuator, 'actuator'); cath.add(actuator); explode(actuator, 0, 0, 16);
    }
  }

  // ---------- extensión integrada (Nexiva) ----------
  let extGroup = null, extCurve = null, nfcG = null, extBlood = null, extBloodTotal = 0, extVent = null;
  if (nexiva) {
    const extG = new THREE.Group();
    const port = mesh(new THREE.CylinderGeometry(0.9, 0.9, 3.5, 20).rotateX(Math.PI / 2), M.white);
    port.position.set(0, -7, 3.2); extG.add(port);
    extCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, -7, 4.6), new THREE.Vector3(0, -8.5, 8), new THREE.Vector3(0, -14, 11.5),
      new THREE.Vector3(0, -24, 12.5), new THREE.Vector3(0, -34, 11.5), new THREE.Vector3(0, -40, 10.5)]);
    extG.add(mesh(new THREE.TubeGeometry(extCurve, 80, 0.75, 14), M.tube));
    const clamp = mesh(new THREE.BoxGeometry(2.4, 3.2, 3.4), M.white);
    clamp.position.copy(extCurve.getPointAt(0.55)); extG.add(clamp);
    const end = extCurve.getPointAt(1);
    const y = mesh(new THREE.CylinderGeometry(1.4, 1.2, 4, 20), M.white); y.position.copy(end).add(new THREE.Vector3(0, -2, 0)); extG.add(y);
    // conector sin aguja: se coloca al conectar (reemplaza al tapón de venteo, con la pinza cerrada)
    nfcG = new THREE.Group();
    const nfc = mesh(lathe([[0.01, 0], [1.6, 0], [1.6, -5], [1.2, -6], [0.01, -6]], 28), M.clear);
    nfc.position.copy(end).add(new THREE.Vector3(0, -4, 0)); nfcG.add(nfc);
    const nfcCore = mesh(new THREE.CylinderGeometry(0.8, 0.8, 4, 16), M.silicone); nfcCore.position.copy(end).add(new THREE.Vector3(0, -7, 0)); nfcG.add(nfcCore);
    // línea de infusión conectada al conector sin aguja
    const lineIn = mesh(new THREE.CylinderGeometry(1.0, 1.0, 24, 16), M.tube); lineIn.position.copy(end).add(new THREE.Vector3(0, -22, 0)); nfcG.add(lineIn);
    nfcG.visible = false; extG.add(nfcG);
    // sangre que sube por la extensión (flash secundario de la Nexiva)
    extBlood = mesh(new THREE.TubeGeometry(extCurve, 80, 0.5, 10), M.blood);
    extBloodTotal = extBlood.geometry.index.count; extBlood.visible = false; extG.add(extBlood);
    const portBlood = mesh(new THREE.CylinderGeometry(0.55, 0.55, 3.4, 12).rotateX(Math.PI / 2), M.blood);
    portBlood.position.set(0, -7, 3.0); extBlood.userData.port = portBlood; portBlood.visible = false; extG.add(portBlood);
    reg(extG, 'extension'); cath.add(extG); explode(extG, 0, 0, 7);
    // tapón de venteo en el extremo de la extensión (deja salir aire, se sella con la sangre)
    extVent = mesh(lathe([[0.01, 0], [1.5, 0], [1.5, -3.2], [1.1, -3.8], [0.01, -3.8]], 24), M.vent);
    extVent.position.copy(end).add(new THREE.Vector3(0, -4, 0)); reg(extVent, 'vent'); extG.add(extVent);
    extGroup = extG;
  }

  // ---------- aguja ----------
  const yb = chamberFront, yt = L + tipExt;
  const ng = lathe([[nri, yb], [nro, yb], [nro, yt], [nri, yt], [nri, yb]], 32);
  const pos = ng.attributes.position, bevelLen = Math.min(2.2, nro * 4.2);
  for (let i = 0; i < pos.count; i++) {
    if (Math.abs(pos.getY(i) - yt) < 1e-4) {
      const x = pos.getX(i);
      pos.setY(i, yt - bevelLen * (nro - x) / (2 * nro)); // punta en +X local (abajo): bisel hacia arriba
    }
  }
  ng.computeVertexNormals();
  const needleG = new THREE.Group();
  const needle = mesh(ng, M.steel);
  needleG.add(needle);
  if (B.flash === 'groove') {
    const gr = mesh(new THREE.BoxGeometry(0.02, L + 8, nro * 0.5), M.dark);
    gr.position.set(-nro + 0.008, L / 2 - 2, 0); needleG.add(gr);
  } else {
    const notch = mesh(new THREE.BoxGeometry(0.03, 0.7, nro * 0.9), M.dark);
    notch.position.set(-nro + 0.012, L - 2.4, 0); needleG.add(notch);
  }
  reg(needleG, 'needle');
  const bevelMark = new THREE.Object3D(); bevelMark.position.set(0, yt - 0.6, 0); needleG.add(bevelMark);
  ndl.add(needleG);

  // ---------- carcasa / cámara de flashback ----------
  const housingG = new THREE.Group();
  if (nexiva) {
    const front = mesh(lathe([[0.8, -16.4], [1.6, -16.4], [1.6, -18.6], [2.6, -19.2], [2.6, -31], [1.5, -31], [1.5, -19.5], [0.8, -19], [0.8, -16.4]]), M.clear);
    const rear = mesh(lathe([[1.5, -31], [2.7, -31], [3.0, -36], [2.8, -44], [3.1, -50], [2.3, -51.5], [0.6, -51.5], [0.6, -31.5], [1.5, -31]]), M.white);
    housingG.add(front, rear);
    for (let y = -38; y > -50; y -= 1.6) { const r = mesh(new THREE.TorusGeometry(2.9, 0.13, 6, 36).rotateX(Math.PI / 2), M.white); r.position.y = y; housingG.add(r); }
  } else {
    const h = mesh(lathe(housingProfile(B.carcasa)), M.clear);
    housingG.add(h);
    const grip = mesh(lathe([[2.3, -27], [2.62, -27], [2.62, -38], [2.3, -38], [2.3, -27]]), M.white);
    if (B.carcasa !== 'curved') housingG.add(grip);
    if (B.carcasa === 'ribbed') {
      for (let y = -28; y > -38; y -= 1.4) { const r = mesh(new THREE.TorusGeometry(2.68, 0.16, 8, 40).rotateX(Math.PI / 2), M.white); r.position.y = y; housingG.add(r); }
    }
  }
  reg(housingG, 'housing'); ndl.add(housingG); explode(housingG, 0, -7, 0);

  const chamberLen = 11;
  const flashFill = mesh(new THREE.CylinderGeometry(nexiva ? 1.35 : 1.12, nexiva ? 1.35 : 1.12, 1, 24).translate(0, -0.5, 0), M.blood);
  flashFill.position.y = chamberFront; flashFill.scale.y = 0.001; flashFill.visible = false;
  housingG.add(flashFill);
  // la Nexiva no tiene cámara de flash ni venteo en la empuñadura: su venteo está al final de la extensión
  let vent = extVent;
  if (!nexiva) {
    vent = mesh(new THREE.CylinderGeometry(1.24, 1.24, 1.4, 24), M.vent);
    vent.position.y = chamberFront - chamberLen - 1.2; reg(vent, 'vent'); housingG.add(vent);
  }

  // sangre en el lumen de la aguja (flash primario) y entre aguja y catéter (secundario)
  const lumenBlood = mesh(new THREE.CylinderGeometry(nri * 0.96, nri * 0.96, 1, 12).translate(0, -0.5, 0), M.blood);
  lumenBlood.position.y = yt - bevelLen; lumenBlood.visible = false; ndl.add(lumenBlood);
  const ring = mesh(lathe([[nro + 0.004, 0], [ri - 0.004, 0], [ri - 0.004, 1], [nro + 0.004, 1], [nro + 0.004, 0]], 32).translate(0, -1, 0), M.blood);
  ring.position.y = L; ring.visible = false; cath.add(ring);
  // sangre dentro del catéter y hub tras retirar la aguja
  const cathBlood = mesh(new THREE.CylinderGeometry(ri * 0.97, ri * 0.97, L + 1.6, 16).translate(0, (L - 1.6) / 2, 0), M.blood);
  cathBlood.visible = false; cath.add(cathBlood);
  const hubBlood = mesh(lathe([[0.01, -1.8], [ro * 0.98, -1.8], [1.66, -5], [1.66, septY + 0.45], [0.01, septY + 0.45]], 28), M.blood);
  hubBlood.visible = false; cath.add(hubBlood);

  // ---------- seguridad ----------
  let safety = null, safetyRest = 0, sleeve = null;
  if (B.seguridad === 'shield' || B.seguridad === 'closed') {
    safety = new THREE.Group();
    safety.add(mesh(lathe([[nro + 0.03, 0], [0.82, 0], [0.82, 2.0], [nro + 0.03, 2.0], [nro + 0.03, 0]], 24), M.white));
    const flap = mesh(new THREE.BoxGeometry(0.08, 0.9, 1.3), M.steel); flap.position.set(0.3, 2.0, 0); flap.rotation.z = 0.5; safety.add(flap);
    safetyRest = nexiva ? -20 : -13.2;
  } else if (B.seguridad === 'clip') {
    safety = new THREE.Group();
    for (const s of [1, -1]) { const p = mesh(new THREE.BoxGeometry(0.1, 2.0, 1.5), M.steel); p.position.set(s * 0.45, 1.0, 0); p.rotation.z = s * 0.22; safety.add(p); }
    const back = mesh(new THREE.BoxGeometry(1.3, 0.1, 1.5), M.steel); safety.add(back);
    safetyRest = -11.3;
  } else if (B.seguridad === 'encapsulated') {
    sleeve = mesh(lathe([[nro + 0.08, 0], [nro + 0.32, 0], [nro + 0.32, 1], [nro + 0.08, 1], [nro + 0.08, 0]], 24), M.clear);
    sleeve.visible = false; reg(sleeve, 'safety'); root.add(sleeve);
  }
  const safetyOffset = new THREE.Vector3();
  if (safety) { safety.position.y = safetyRest; reg(safety, 'safety'); root.add(safety); }

  // ---------- capuchón ----------
  const cap = mesh(lathe([[ro + 0.25, -0.4], [ro + 0.6, -0.4], [ro + 0.6, L + 5], [0.01, L + 6], [0.01, L + 5.6], [ro + 0.25, L + 4.8], [ro + 0.25, -0.4]], 32), M.clear);
  cap.visible = false; reg(cap, 'cap'); cath.add(cap); explode(cap, 0, 12, 0);

  // ---------- conector Luer macho (para la conexión) ----------
  const luer = new THREE.Group();
  luer.add(mesh(lathe([[0.7, 0], [1.75, 0], [1.85, -2.5], [2.5, -2.8], [3.3, -3.2], [3.3, -11], [2.2, -12.5], [0.7, -12.5], [0.7, 0]]), M.white));
  const line = mesh(new THREE.CylinderGeometry(1.0, 1.0, 26, 16).translate(0, -25.5, 0), M.tube); luer.add(line);
  luer.visible = false; root.add(luer);

  // ---------- partículas de infusión ----------
  const infMat = new THREE.MeshStandardMaterial({ color: 0x5fb8ff, emissive: 0x0a3a66, roughness: 0.3 });
  const infN = 60;
  const inf = new THREE.InstancedMesh(new THREE.SphereGeometry(Math.max(0.12, ri * 0.55), 10, 8), infMat, infN);
  inf.visible = false; root.add(inf);
  // Nexiva: entra por el conector sin aguja, recorre la extensión y entra al hub por el puerto lateral
  const infPath = nexiva
    ? new THREE.CatmullRomCurve3([extCurve.getPointAt(1).clone().add(new THREE.Vector3(0, -30, 0)), extCurve.getPointAt(1).clone().add(new THREE.Vector3(0, -6, 0)), ...extCurve.points.slice().reverse(), new THREE.Vector3(0, -7, 2), new THREE.Vector3(0, -5, 0), new THREE.Vector3(0, L + 3, 0)])
    : new THREE.LineCurve3(new THREE.Vector3(0, -30, 0), new THREE.Vector3(0, L + 3, 0));
  const infU = Array.from({ length: infN }, (_, i) => i / infN);

  // ---------- gotas (catéter sin control de sangre) ----------
  const drops = new THREE.InstancedMesh(new THREE.SphereGeometry(0.45, 10, 8), M.blood, 14);
  drops.visible = false; root.add(drops);
  const dropT = Array.from({ length: 14 }, () => Math.random());

  const state = { explode: 0, withdraw: 0, luer: 0, infuse: 0, flash1: 0, flash2: 0, blood: 0, spill: 0, ndlOffset: null };
  const tmpM = new THREE.Matrix4(), tmpV = new THREE.Vector3(), Y_AXIS = new THREE.Vector3(0, 1, 0);
  // orientación de la extensión alrededor del eje del catéter: de costado (0) o en el plano del corte (-90°)
  function setExtRot(a) { if (extGroup) extGroup.rotation.y = a; }

  function apply(dt = 0, time = 0) {
    const e = state.explode;
    for (const it of ex) it.obj.position.copy(it.base).addScaledVector(it.v, e);
    cap.visible = e > 0.02;
    // retiro de aguja
    const wdDist = state.withdraw * (L + tipExt + 18 - hubRear * 0.2);
    ndl.position.y = state.ndlOffset ?? (-10 * e - wdDist);
    const tipY = ndl.position.y + yt;
    if (safety) {
      const y = Math.min(safetyRest, tipY + 0.5 - 2.0);
      safety.position.set(0, y, 0).add(safetyOffset);
      if (e > 0) safety.position.z += -9 * e;
    }
    if (sleeve) {
      const back = ndl.position.y - 11.3, front = Math.min(hubRear - 0.1, tipY + 0.6);
      const len = front - back;
      sleeve.visible = state.withdraw > 0.02 && len > 0.1;
      sleeve.position.y = back; sleeve.scale.y = Math.max(len, 0.01);
    }
    // flash
    flashFill.visible = !nexiva && state.flash1 > 0.01;
    flashFill.scale.y = Math.max(0.001, state.flash1 * chamberLen);
    lumenBlood.visible = state.flash1 > 0.01 && state.withdraw < 0.02;
    lumenBlood.scale.y = Math.max(0.001, Math.min(1, state.flash1 * 3) * (yt - bevelLen - chamberFront));
    // Nexiva (Instaflash): el flash se ve primero en el catéter y luego sube por la extensión
    const ringF = nexiva ? state.flash1 : state.flash2;
    ring.visible = ringF > 0.01 && state.withdraw < 0.02;
    ring.scale.y = Math.max(0.001, ringF * (L - 0.5));
    if (extBlood) {
      const on = state.flash2 > 0.01 && state.luer < 0.5; // se lava al conectar y purgar
      extBlood.visible = on; extBlood.userData.port.visible = on;
      extBlood.geometry.setDrawRange(0, Math.floor(Math.min(1, state.flash2) * extBloodTotal / 6) * 6);
      extVent.visible = state.luer < 0.5;
      nfcG.visible = state.luer >= 0.5;
    }
    cathBlood.visible = state.blood > 0.01 && state.withdraw > 0.3;
    hubBlood.visible = cathBlood.visible && (B.controlSangre || state.spill < 0.5);
    M.blood.opacity = 1;
    // luer
    luer.visible = !nexiva && state.luer > 0.01;
    luer.position.y = THREE.MathUtils.lerp(hubRear - 34, -8.9, state.luer);
    const push = actuator ? Math.max(0, luer.position.y - (-10.5)) * (luer.visible ? 1 : 0) : 0;
    if (actuator) actuator.position.y = push;
    if (septum) {
      const ang = nexiva ? 0 : THREE.MathUtils.smoothstep(push, 0.1, 1.2) * 1.15;
      for (const h of septum.userData.halves) h.piv.rotation.z = -h.side * ang;
    }
    // infusión
    inf.visible = state.infuse > 0.01;
    if (inf.visible) {
      for (let i = 0; i < infN; i++) {
        infU[i] = (infU[i] + dt * 0.12) % 1;
        infPath.getPointAt(infU[i], tmpV);
        if (extGroup) tmpV.applyAxisAngle(Y_AXIS, extGroup.rotation.y);
        const sc = infU[i] < 1 - state.infuse ? 0.0001 : 1;
        tmpM.makeScale(sc, sc, sc).setPosition(tmpV);
        inf.setMatrixAt(i, tmpM);
      }
      inf.instanceMatrix.needsUpdate = true;
    }
    // derrame (SurFlash sin control de sangre)
    drops.visible = state.spill > 0.5;
    if (drops.visible) {
      for (let i = 0; i < drops.count; i++) {
        dropT[i] = (dropT[i] + dt * 0.5) % 1;
        const t = dropT[i];
        // caen hacia abajo del mundo (= +X local)
        tmpM.makeTranslation(t * t * 30 + 1, hubRear - 0.5 - t * 3, (i % 3 - 1) * 0.6);
        drops.setMatrixAt(i, tmpM);
      }
      drops.instanceMatrix.needsUpdate = true;
    }
  }
  apply();

  function setClip(planes) {
    for (const m of Object.values(M)) { m.clippingPlanes = planes; m.needsUpdate = true; }
  }

  // anclas para etiquetas (coordenadas locales del root)
  const anchors = {
    cannula: [cannulaG, new THREE.Vector3(-ro, L * 0.45, 0)],
    tip: [tipMark, new THREE.Vector3(0, 0, 0)],
    bevel: [bevelMark, new THREE.Vector3(0, 0, 0)],
    hub: [hubG, new THREE.Vector3(-2.2, -5, 0)],
    housing: [housingG, new THREE.Vector3(-2.6, nexiva ? -24 : -20, 0)],
    vent: [vent, new THREE.Vector3(0, 0, 0)],
  };
  if (P.wings) anchors.wings = [P.wings[0], new THREE.Vector3(0.3, nexiva ? -8 : -6, nexiva ? -10 : -6.5)];
  if (septum) anchors.septum = [septum, new THREE.Vector3(0, 0, 0)];
  if (actuator) anchors.actuator = [actuator, new THREE.Vector3(0, -9, 0)];
  if (safety) anchors.safety = [safety, new THREE.Vector3(0, 1, 0)];
  if (P.extension) anchors.extension = [P.extension[0], extCurve.getPointAt(0.75)];
  if (P.tab) anchors.tab = [P.tab[0], new THREE.Vector3(-0.8, 0, 0)];

  return { outer, root, cath, ndl, P, M, L, ro, ri, nro, tipExt, yt, hubRear, brand: B, brandKey, gauge, state, apply, setClip, setExtRot, anchors };
}
