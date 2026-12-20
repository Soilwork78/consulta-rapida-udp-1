// Sonda Foley paramétrica por tipo (material), calibre (Fr) y número de vías.
// Unidades: 1 = 1 mm. Eje local Y = eje de la sonda (punta hacia +Y); `outer` la orienta hacia +X del mundo.
// El tubo está acortado (las sondas reales miden ~40 cm); el diámetro externo es el real (Fr/3 mm).
import * as THREE from 'three';
import { BRANDS, FR, frMM } from './data.js';

const D = THREE.DoubleSide;
export const Y_TIP = 72, Y_EYES = 63, Y_BAL = 44, Y_FUN = -78, Y_END = -116;

function lathe(pts, seg = 48) {
  return new THREE.LatheGeometry(pts.map(p => new THREE.Vector2(Math.max(p[0], 0.001), p[1])), seg);
}

// lúmenes en coordenadas de mundo (y = arriba, z = hacia la cámara) en múltiplos del radio
export function lumenLayout(base, vias) {
  if (vias === 3) return {
    drain: { y: 0.18, z: 0, r: base === 'silicona' ? 0.58 : 0.52 },
    infl: { y: 0.62, z: -0.6, r: 0.085 },
    irr: { y: -0.6, z: -0.3, r: 0.15 },
  };
  return { drain: { y: -0.12, z: 0, r: base === 'silicona' ? 0.62 : 0.5 }, infl: { y: 0.74, z: -0.05, r: 0.085 } };
}

// sección transversal (Shape) en el plano local XZ → la extrusión queda en el eje Y local
export function sectionShape(Rs, lay, keys) {
  const s = new THREE.Shape(); s.absarc(0, 0, Rs, 0, Math.PI * 2, false);
  for (const k of keys) {
    const l = lay[k]; if (!l) continue;
    const h = new THREE.Path();
    // mundo (y, z) → local (x = -y, z = z) → shape (sx = x, sy = -z) tras rotateX(-90°)
    h.absarc(-l.y * Rs, -l.z * Rs, l.r * Rs, 0, Math.PI * 2, true);
    s.holes.push(h);
  }
  return s;
}
function extrudeY(shape, y0, y1, curveSeg = 40) {
  const g = new THREE.ExtrudeGeometry(shape, { depth: y1 - y0, bevelEnabled: false, curveSegments: curveSeg, steps: 1 });
  g.rotateX(-Math.PI / 2); g.translate(0, y0, 0);
  return g;
}
const lp = (lay, k, Rs, y) => new THREE.Vector3(-lay[k].y * Rs, y, lay[k].z * Rs);

export function foleyMaterials(brand, fr) {
  const B = BRANDS[brand];
  const sil = B.base === 'silicona';
  return {
    body: sil
      ? new THREE.MeshPhysicalMaterial({ color: B.color, roughness: 0.18, transmission: 0.82, thickness: 1.2, ior: 1.42, side: D })
      : new THREE.MeshPhysicalMaterial({ color: B.color, roughness: 0.32, clearcoat: B.gloss, clearcoatRoughness: 0.15, transmission: 0.18, thickness: 1, side: D }),
    balloon: sil
      ? new THREE.MeshPhysicalMaterial({ color: 0xf6f9fc, roughness: 0.15, transmission: 0.9, thickness: 0.4, side: D, transparent: true, opacity: 0.92 })
      : new THREE.MeshPhysicalMaterial({ color: B.color, roughness: 0.3, clearcoat: B.gloss, transmission: 0.35, thickness: 0.4, side: D, transparent: true, opacity: 0.9 }),
    funnel: new THREE.MeshPhysicalMaterial({ color: new THREE.Color(FR[fr].color), roughness: 0.4, clearcoat: 0.4, side: D }),
    valve: new THREE.MeshPhysicalMaterial({ color: 0xf2f4f7, roughness: 0.4, clearcoat: 0.5, side: D }),
    valveCap: new THREE.MeshPhysicalMaterial({ color: new THREE.Color(FR[fr].color), roughness: 0.4, side: D }),
    eye: new THREE.MeshStandardMaterial({ color: 0x111318, roughness: 0.9, side: D }),
    water: new THREE.MeshPhysicalMaterial({ color: 0x8fd3ff, roughness: 0.1, transmission: 0.5, transparent: true, opacity: 0.75, side: D }),
    urine: new THREE.MeshStandardMaterial({ color: 0xf2c230, roughness: 0.25, emissive: 0x3a2a00, transparent: true, opacity: 0.85, side: D }),
    saline: new THREE.MeshStandardMaterial({ color: 0xbde8ff, roughness: 0.2, emissive: 0x0a2840, transparent: true, opacity: 0.8, side: D }),
    xray: new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.6 }),
  };
}

export function buildFoley(brand, fr, vias = 2) {
  const B = BRANDS[brand];
  const Rs = frMM(fr) / 2;
  const M = foleyMaterials(brand, fr);
  const lay = lumenLayout(B.base, vias);
  const root = new THREE.Group();
  const outer = new THREE.Group(); outer.add(root); outer.rotation.z = -Math.PI / 2;
  const anchors = {};
  const tag = (mesh, part) => { mesh.userData.part = part; return mesh; };
  const ped = fr <= 10;
  const balVol = ped ? 3 : 10;
  const Rb = Math.cbrt(3 * balVol * 1000 / (4 * Math.PI)); // esfera equivalente al volumen (mm)

  // --- tubo: tramo proximal (todos los lúmenes) y distal (drenaje + irrigación)
  const yBalEnd = Y_BAL + 2;
  const prox = new THREE.Mesh(extrudeY(sectionShape(Rs, lay, ['drain', 'infl', 'irr']), Y_FUN, yBalEnd), M.body);
  const dist = new THREE.Mesh(extrudeY(sectionShape(Rs, lay, ['drain', 'irr']), yBalEnd, Y_TIP - Rs), M.body);
  root.add(tag(prox, 'shaft'), tag(dist, 'shaft'));
  // punta roma cerrada
  const tipPts = []; for (let i = 0; i <= 12; i++) { const a = (i / 12) * Math.PI / 2; tipPts.push([Rs * Math.cos(a), Y_TIP - Rs + Rs * Math.sin(a)]); }
  root.add(tag(new THREE.Mesh(lathe(tipPts), M.body), 'tip'));
  anchors.tip = [root, new THREE.Vector3(0, Y_TIP + 1, 0)];
  anchors.shaft = [root, new THREE.Vector3(-Rs, -20, 0)];
  anchors.drain = [root, lp(lay, 'drain', Rs, 10)];
  anchors.inflation = [root, lp(lay, 'infl', Rs, -30)];

  // --- ojos laterales (±z)
  for (const s of [1, -1]) {
    const e = new THREE.Mesh(new THREE.CircleGeometry(1, 24), M.eye);
    e.scale.set(Rs * 0.55, Math.max(2.2, Rs * 1.1), 1);
    e.position.set(0, Y_EYES, s * (Rs + 0.02)); if (s < 0) e.rotation.y = Math.PI;
    root.add(tag(e, 'eyes'));
  }
  anchors.eyes = [root, new THREE.Vector3(0, Y_EYES, Rs + 0.5)];

  // --- balón (morph: desinflado → inflado)
  const N = 40, defl = [], infl = [];
  const L0 = 14, Lh = Rb * 0.92;
  for (let i = 0; i <= N; i++) {
    const t = i / N;
    const yd = Y_BAL - L0 / 2 + L0 * t, rd = Rs + 0.18 * Math.sin(Math.PI * t) + 0.02;
    const yi = Y_BAL - Lh * Math.cos(Math.PI * t), ri = Rs + (Rb - Rs) * Math.sin(Math.PI * t) + 0.02;
    defl.push([rd, yd]); infl.push([ri, yi]);
  }
  const balGeo = lathe(defl, 56), balInf = lathe(infl, 56);
  balGeo.morphAttributes.position = [balInf.attributes.position];
  balGeo.morphAttributes.normal = [balInf.attributes.normal];
  const balloon = new THREE.Mesh(balGeo, M.balloon); balloon.morphTargetInfluences = [0];
  root.add(tag(balloon, 'balloon'));
  const waterIn = new THREE.Mesh(balGeo.clone(), M.water); waterIn.scale.setScalar(0.97); waterIn.morphTargetInfluences = [0];
  waterIn.renderOrder = -1; root.add(waterIn);
  anchors.balloon = [root, new THREE.Vector3(-Rs - 1, Y_BAL, 0)];

  // --- bifurcación: embudo de drenaje y brazos
  const fun = lathe([[Rs, Y_FUN + 2], [Rs * 1.15, Y_FUN - 6], [Rs * 1.25, Y_FUN - 18], [Rs * 1.35, Y_END + 12], [Rs * 1.95, Y_END + 3], [Rs * 2.05, Y_END], [Rs * 1.75, Y_END + 0.6], [Rs * 1.1, Y_END + 8], [Rs * 0.62, Y_FUN - 4]]);
  root.add(tag(new THREE.Mesh(fun, M.funnel), 'funnel'));
  anchors.funnel = [root, new THREE.Vector3(Rs * 2.1, Y_END + 4, 0)];

  function arm(side, part, len) {
    const g = new THREE.Group();
    const r = Math.max(1.3, Rs * 0.48);
    const a = new THREE.Mesh(new THREE.CylinderGeometry(r, r * 1.15, len, 24, 1, true), M.body);
    a.position.y = -len / 2;
    const cap = new THREE.Mesh(new THREE.CylinderGeometry(r * 1.6, r * 1.6, 7, 24), part === 'valve' ? M.valve : M.funnel);
    cap.position.y = -len - 3;
    const cap2 = new THREE.Mesh(new THREE.CylinderGeometry(r * 1.05, r * 1.25, 3, 20), part === 'valve' ? M.valveCap : M.funnel);
    cap2.position.y = -len - 8;
    g.add(tag(a, part === 'valve' ? 'inflation' : 'irrigation'), tag(cap, part), tag(cap2, part));
    g.position.set(side * Rs * 0.55, Y_FUN - 4, 0); g.rotation.z = side * 0.5;
    root.add(g);
    return { g, len, endLocal: new THREE.Vector3(0, -len - 9, 0) };
  }
  const valveArm = arm(-1, 'valve', 26); // local −x → mundo +y: brazo de inflado hacia arriba
  anchors.valve = [valveArm.g, new THREE.Vector3(0, -26 - 4, 3)];
  let irrArm = null;
  if (vias === 3) { irrArm = arm(1, 'irrigation', 24); anchors.irrigation = [irrArm.g, new THREE.Vector3(0, -24 - 4, 3)]; }

  // --- línea radiopaca (silicona)
  if (B.radiopaca) {
    const x = new THREE.Mesh(new THREE.BoxGeometry(0.35, Y_TIP - Rs - 2 - Y_FUN, 0.12), M.xray);
    x.position.set(-Rs * 0.25, (Y_TIP - Rs - 2 + Y_FUN) / 2, Rs * 0.97); root.add(tag(x, 'xray'));
    anchors.xray = [root, new THREE.Vector3(-Rs * 0.25, 10, Rs + 0.3)];
  }

  // --- fluidos (para el corte)
  const tmp = new THREE.Vector3();
  const armPoint = (armObj, local) => { armObj.g.updateMatrix(); return local.clone().applyMatrix4(armObj.g.matrix); };
  // agua de inflado: válvula → brazo → lumen de inflado → interior del balón
  const pInfl = new THREE.CatmullRomCurve3([
    armPoint(valveArm, valveArm.endLocal), armPoint(valveArm, new THREE.Vector3(0, -valveArm.len * 0.5, 0)), armPoint(valveArm, new THREE.Vector3(0, 0, 0)),
    lp(lay, 'infl', Rs, Y_FUN - 1), lp(lay, 'infl', Rs, Y_FUN + 6), lp(lay, 'infl', Rs, Y_BAL - 2), lp(lay, 'infl', Rs, Y_BAL + 0.5),
  ], false, 'catmullrom', 0.1);
  const inflGeo = new THREE.TubeGeometry(pInfl, 240, Math.max(0.16, lay.infl.r * Rs * 0.95), 8, false);
  const inflFluid = new THREE.Mesh(inflGeo, M.water); root.add(inflFluid);
  // orina: ojos → lumen de drenaje → embudo
  const dr = lay.drain;
  const pUr = new THREE.CatmullRomCurve3([lp(lay, 'drain', Rs, Y_TIP - Rs - 0.5), lp(lay, 'drain', Rs, Y_EYES), lp(lay, 'drain', Rs, 0), lp(lay, 'drain', Rs, Y_FUN), new THREE.Vector3(0, Y_END + 6, 0)], false, 'catmullrom', 0);
  const urGeo = new THREE.TubeGeometry(pUr, 200, dr.r * Rs * 0.9, 16, false);
  const urine = new THREE.Mesh(urGeo, M.urine); root.add(urine);
  let irrFluid = null, irrGeo = null;
  if (irrArm) {
    const pIrr = new THREE.CatmullRomCurve3([
      armPoint(irrArm, irrArm.endLocal), armPoint(irrArm, new THREE.Vector3(0, -irrArm.len * 0.5, 0)), armPoint(irrArm, new THREE.Vector3(0, 0, 0)),
      lp(lay, 'irr', Rs, Y_FUN - 1), lp(lay, 'irr', Rs, 0), lp(lay, 'irr', Rs, Y_TIP - Rs - 1), new THREE.Vector3(-lay.irr.y * Rs * 1.6, Y_TIP - Rs + 2, 0),
    ], false, 'catmullrom', 0.1);
    irrGeo = new THREE.TubeGeometry(pIrr, 220, lay.irr.r * Rs * 0.9, 8, false);
    irrFluid = new THREE.Mesh(irrGeo, M.saline); root.add(irrFluid);
  }
  // gotas de orina entrando por los ojos
  const drops = new THREE.InstancedMesh(new THREE.SphereGeometry(0.45, 10, 8), M.urine, 24);
  root.add(drops);

  // --- caras de corte (plano z = 0): solo visibles en la vista interior
  const cutG = new THREE.Group(); cutG.visible = false; root.add(cutG);
  const cutMat = new THREE.MeshStandardMaterial({ color: B.base === 'silicona' ? 0xb9c6d6 : new THREE.Color(B.color).multiplyScalar(0.72), roughness: 0.7, side: D });
  function solidIntervals(keys) {
    const holes = [];
    for (const k of keys) { const l = lay[k]; if (!l || Math.abs(l.z) >= l.r) continue; const h = Math.sqrt(l.r * l.r - l.z * l.z); holes.push([l.y - h, l.y + h]); }
    holes.sort((a, b) => a[0] - b[0]);
    const out = []; let cur = -1;
    for (const [a, b] of holes) { if (a > cur) out.push([cur, a]); cur = Math.max(cur, b); }
    if (cur < 1) out.push([cur, 1]);
    return out;
  }
  function cutStrips(y0, y1, keys) {
    for (const [a, b] of solidIntervals(keys)) {
      const m = new THREE.Mesh(new THREE.PlaneGeometry((b - a) * Rs, y1 - y0), cutMat);
      m.position.set(-((a + b) / 2) * Rs, (y0 + y1) / 2, 0); cutG.add(m);
    }
  }
  { // fondo oscuro dentro del lumen de drenaje: deja ver el corte como un canal hueco
    const l = lay.drain, w = 2 * Math.sqrt(1 - 0.35 * 0.35) * l.r * Rs;
    const bk = new THREE.Mesh(new THREE.PlaneGeometry(w, Y_TIP - Rs - Y_FUN), new THREE.MeshStandardMaterial({ color: 0x141b2b, roughness: 0.9 }));
    bk.position.set(-l.y * Rs, (Y_TIP - Rs + Y_FUN) / 2, -0.35 * l.r * Rs); cutG.add(bk);
  }
  cutStrips(Y_FUN, yBalEnd, ['drain', 'infl', 'irr']);
  cutStrips(yBalEnd, Y_TIP - Rs, ['drain', 'irr']);
  { // punta: semicírculo macizo
    const sh = new THREE.Shape(); sh.moveTo(-Rs, 0); sh.absarc(0, 0, Rs, Math.PI, 0, true); sh.lineTo(-Rs, 0);
    const m = new THREE.Mesh(new THREE.ShapeGeometry(sh, 16), cutMat); m.position.y = Y_TIP - Rs; cutG.add(m);
  }
  // agua dentro del balón, cortada: se rehace al cambiar el inflado
  const waterCutMat = new THREE.MeshStandardMaterial({ color: 0x7cc4f2, roughness: 0.3, transparent: true, opacity: 0.85, side: D });
  const balCutMat = new THREE.MeshStandardMaterial({ color: B.base === 'silicona' ? 0xdbe4ee : B.color, roughness: 0.5, side: D });
  let waterCut = null, lastInf = -1;
  function rebuildWaterCut(inf) {
    if (waterCut) { cutG.remove(waterCut); waterCut.traverse(o => o.geometry && o.geometry.dispose()); }
    waterCut = new THREE.Group(); cutG.add(waterCut);
    if (inf < 0.02) return;
    for (const sgn of [1, -1]) {
      const prof = defl.map((p, i) => [p[0] + (infl[i][0] - p[0]) * inf, p[1] + (infl[i][1] - p[1]) * inf]);
      const outer = new THREE.Shape(); const memb = new THREE.Shape();
      outer.moveTo(sgn * Rs, prof[0][1]);
      prof.forEach(([r, y]) => outer.lineTo(sgn * Math.max(Rs, r - 0.35), y));
      outer.lineTo(sgn * Rs, prof[prof.length - 1][1]); outer.lineTo(sgn * Rs, prof[0][1]);
      // membrana: franja delgada del elastómero
      memb.moveTo(sgn * Math.max(Rs, prof[0][0] - 0.35), prof[0][1]);
      prof.forEach(([r, y]) => memb.lineTo(sgn * r, y));
      for (let i = prof.length - 1; i >= 0; i--) memb.lineTo(sgn * Math.max(Rs, prof[i][0] - 0.35), prof[i][1]);
      const w = new THREE.Mesh(new THREE.ShapeGeometry(outer), waterCutMat); w.position.z = 0.01;
      const mb = new THREE.Mesh(new THREE.ShapeGeometry(memb), balCutMat); mb.position.z = 0.02;
      waterCut.add(w, mb);
    }
  }

  const state = { inflate: 0, water: 0, urine: 0, irrigate: 0, deflate: 0 };
  const allMats = Object.values(M);

  function apply(dt, t) {
    const inf = state.inflate;
    if (cutG.visible && Math.abs(inf - lastInf) > 0.01) { lastInf = inf; rebuildWaterCut(inf); }
    balloon.morphTargetInfluences[0] = inf; waterIn.morphTargetInfluences[0] = inf;
    waterIn.visible = inf > 0.02;
    const wi = inflGeo.index.count;
    inflGeo.setDrawRange(0, Math.floor(wi * Math.min(1, state.water)));
    inflFluid.visible = state.water > 0.005;
    const uc = urGeo.index.count;
    urGeo.setDrawRange(0, Math.floor(uc * Math.min(1, state.urine)));
    urine.visible = state.urine > 0.005;
    if (irrGeo) { irrGeo.setDrawRange(0, Math.floor(irrGeo.index.count * Math.min(1, state.irrigate))); irrFluid.visible = state.irrigate > 0.005; }
    const m4 = new THREE.Matrix4();
    drops.visible = state.urine > 0.02;
    for (let i = 0; i < 24; i++) {
      const side = i % 2 ? 1 : -1;
      const ph = ((t * 0.6 + i / 24) % 1);
      const y = Y_EYES + 4 - ph * 6, z = side * (Rs + 4 - ph * (4 + Rs * 0.6));
      tmp.set(Math.sin(i * 2.3) * Rs * 0.4, y, z);
      m4.makeScale(1, 1, 1).setPosition(tmp);
      drops.setMatrixAt(i, m4);
    }
    drops.instanceMatrix.needsUpdate = true;
  }
  function setClip(planes) {
    for (const m of allMats) { m.clippingPlanes = planes; m.clipShadows = true; m.needsUpdate = true; }
    cutG.visible = !!planes; lastInf = -1;
  }

  return { outer, root, anchors, state, apply, setClip, Rs, Rb, lay, vias, balVol };
}
