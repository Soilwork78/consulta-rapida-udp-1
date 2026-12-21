// Técnica de instalación de una sonda Foley, escena clínica 1:1 (centímetros), sobre un simulador
// pélvico esquemático (maniquí de entrenamiento). Pasos: RCN Catheter Care 2025 (Apéndice 3) y CDC/HICPAC 2009.
import * as THREE from 'three';
import { createHand, POSES } from '../shared/hands.js';
import { seg, mix, orientHand, placeBy } from '../shared/procedure.js';
import { makeBed, makeSyringe, makeTray, makeGauze, labelTexture } from '../shared/props.js';
import { MANNEQUIN_SKIN } from '../shared/mannequin.js';
import { createProtractor, createBadge } from '../shared/gauges.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const bySex = (v, sex) => (v && typeof v === 'object' ? v[sex] : v);

function flexTube(r, mat) {
  const mesh = new THREE.Mesh(new THREE.BufferGeometry(), mat); mesh.castShadow = true;
  let curve = null, key = '';
  return {
    mesh,
    set(pts) {
      const k = pts.map(p => p.x.toFixed(2) + p.y.toFixed(2) + p.z.toFixed(2)).join();
      if (k === key) return curve; key = k;
      curve = new THREE.CatmullRomCurve3(pts, false, 'centripetal');
      mesh.geometry.dispose();
      mesh.geometry = new THREE.TubeGeometry(curve, Math.max(30, pts.length * 16), r, 12, false);
      return curve;
    },
    get curve() { return curve; },
  };
}
const capsule = (r, l, mat, axis = 'x') => { const g = new THREE.CapsuleGeometry(r, l, 10, 28); if (axis === 'x') g.rotateZ(Math.PI / 2); if (axis === 'z') g.rotateX(Math.PI / 2); const m = new THREE.Mesh(g, mat); m.castShadow = true; m.receiveShadow = true; return m; };

// Simulador pélvico en decúbito supino: cabeza hacia −X, pies hacia +X, cara anterior hacia +Y.
function buildPelvis(sex, skin) {
  const g = new THREE.Group();
  const trunk = capsule(16, 26, skin); trunk.scale.set(1, 0.55, 1); trunk.position.set(-26, 9, 0); g.add(trunk);
  const hips = new THREE.Mesh(new THREE.SphereGeometry(17, 40, 24), skin); hips.scale.set(0.85, 0.55, 1.05); if (sex === 'f') hips.position.set(-8, 8, 0); else hips.position.set(-4, 9, 0); hips.castShadow = true; g.add(hips);
  const legs = [];
  for (const sz of [-1, 1]) {
    const th = capsule(7.2, 30, skin); th.scale.set(1, 0.85, 1);
    if (sex === 'f') {
      // posición ginecológica: caderas flexionadas y en abducción; el muslo parte de la articulación de la cadera, lateral a la vulva
      const hip = V(1, 8.5, sz * 9.5), dir = V(0.5, 0.52, sz * 0.69).normalize();
      th.position.copy(hip).addScaledVector(dir, 17); th.quaternion.setFromUnitVectors(V(1, 0, 0), dir);
    }
    else { th.position.set(20, 8.5, sz * 9.5); th.rotation.y = -sz * 0.12; }
    g.add(th); legs.push(th);
  }
  const anchors = {};
  if (sex === 'm') {
    // pene sostenido a 90° del cuerpo (hacia +Y); el meato queda arriba
    const base = V(6, 14.5, 0);
    const shaft = capsule(1.55, 7, skin, 'y'); shaft.position.copy(base).add(V(0, 4.4, 0)); g.add(shaft);
    const glans = new THREE.Mesh(new THREE.SphereGeometry(1.75, 32, 20), skin); glans.scale.set(1, 1.15, 1); glans.position.copy(base).add(V(0, 9.2, 0)); glans.castShadow = true; g.add(glans);
    const prep = new THREE.Mesh(new THREE.TorusGeometry(1.62, 0.32, 10, 32), skin); prep.rotation.x = Math.PI / 2; prep.position.copy(base).add(V(0, 8.4, 0)); g.add(prep);
    const meatus = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.06, 0.55), new THREE.MeshStandardMaterial({ color: 0x5a2a2a })); meatus.position.copy(base).add(V(0, 11.18, 0)); g.add(meatus);
    anchors.meatus = base.clone().add(V(0, 11.2, 0)); anchors.inDir = V(0, -1, 0); anchors.shaft = base.clone().add(V(0, 4.5, 0)); anchors.prep = prep;
  } else {
    // vulva esquemática a escala (~1:1): de craneal (−X) a caudal (+X): clítoris → meato → introito.
    // Mucosa rosada distinta de la piel para que el meato se reconozca en el primer plano.
    const c = V(7.5, 13.2, 0);
    const pad = new THREE.Mesh(new THREE.SphereGeometry(6, 32, 20), skin); pad.scale.set(1.1, 0.35, 0.8); pad.position.copy(c).add(V(0, -2.35, 0)); g.add(pad);
    const mons = new THREE.Mesh(new THREE.SphereGeometry(4, 28, 16), skin); mons.scale.set(1, 0.45, 1.1); mons.position.copy(c).add(V(-6.2, -0.9, 0)); g.add(mons);
    const mucosa = new THREE.MeshPhysicalMaterial({ color: 0xd98f8c, roughness: 0.38, clearcoat: 0.35, clearcoatRoughness: 0.4 });
    const minora = new THREE.MeshPhysicalMaterial({ color: 0xc7726f, roughness: 0.42, clearcoat: 0.25 });
    const dark = new THREE.MeshStandardMaterial({ color: 0x3a1214, roughness: 0.8 });
    // vestíbulo: óvalo de mucosa entre los labios menores
    const vest = new THREE.Mesh(new THREE.SphereGeometry(1, 32, 20), mucosa); vest.scale.set(3.1, 0.32, 1.15); vest.position.copy(c).add(V(0.4, 0.05, 0)); vest.receiveShadow = true; g.add(vest);
    // labios mayores (piel) y menores (mucosa), separados como en la técnica
    const lab = [], labm = [];
    for (const sz of [-1, 1]) {
      const l = capsule(1.15, 5.4, skin); l.scale.set(1, 0.9, 0.85); l.position.copy(c).add(V(0.3, 0.15, sz * 2.75)); l.rotation.y = sz * 0.06; g.add(l); lab.push(l);
      const n = new THREE.Mesh(new THREE.SphereGeometry(1, 28, 16), minora); n.scale.set(2.8, 0.55, 0.32); n.position.copy(c).add(V(0.2, 0.35, sz * 1.42)); n.rotation.x = sz * 0.35; n.castShadow = true; g.add(n); labm.push(n);
    }
    // capuchón y clítoris (craneal)
    const hood = new THREE.Mesh(new THREE.SphereGeometry(0.75, 20, 12), minora); hood.scale.set(1.1, 0.6, 1); hood.position.copy(c).add(V(-2.75, 0.45, 0)); g.add(hood);
    const clit = new THREE.Mesh(new THREE.SphereGeometry(0.3, 16, 10), mucosa); clit.position.copy(c).add(V(-2.25, 0.62, 0)); g.add(clit);
    // meato uretral: papila levemente elevada con orificio en hendidura, ~2–2,5 cm caudal al clítoris
    const MP = c.clone().add(V(-0.55, 0.34, 0));
    const pap = new THREE.Mesh(new THREE.SphereGeometry(0.42, 20, 12), mucosa); pap.scale.set(1, 0.45, 1); pap.position.copy(MP); g.add(pap);
    const meatus = new THREE.Mesh(new THREE.SphereGeometry(0.2, 12, 8), dark); meatus.scale.set(0.55, 0.5, 1.25); meatus.position.copy(MP).add(V(0, 0.15, 0)); g.add(meatus);
    // introito vaginal (caudal), más grande y oscuro
    const intro = new THREE.Mesh(new THREE.SphereGeometry(1, 20, 12), dark); intro.scale.set(0.95, 0.2, 0.5); intro.position.copy(c).add(V(1.9, 0.12, 0)); g.add(intro);
    // anillo guía del meato (se enciende en el primer plano)
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.62, 0.06, 8, 40), new THREE.MeshBasicMaterial({ color: 0x5eead4, transparent: true, opacity: 0.9, depthTest: false }));
    ring.rotation.x = Math.PI / 2; ring.position.copy(MP).add(V(0, 0.32, 0)); ring.renderOrder = 5; ring.visible = false; g.add(ring);
    anchors.meatus = MP.clone().add(V(0, 0.22, 0)); anchors.inDir = V(-0.85, -0.5, 0).normalize(); anchors.labia = lab; anchors.minora = labm;
    anchors.introitus = intro.position.clone(); anchors.clit = clit.position.clone(); anchors.ring = ring;
  }
  return { group: g, legs, anchors };
}

// Embudo bifurcado: drenaje (color del calibre) y válvula del balón.
function makeFunnel(frColor) {
  const g = new THREE.Group();
  const mat = new THREE.MeshPhysicalMaterial({ color: frColor, roughness: 0.35, clearcoat: 0.5 });
  const body = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.42, 3.2, 20), mat); body.position.y = 1.6; g.add(body);
  const drain = new THREE.Mesh(new THREE.CylinderGeometry(0.75, 0.55, 2.6, 20), mat); drain.position.y = 4.3; g.add(drain);
  const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 3, 16), mat); arm.position.set(0.9, 3.4, 0); arm.rotation.z = -0.5; g.add(arm);
  const valve = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.45, 1.2, 16), new THREE.MeshPhysicalMaterial({ color: 0xf2f2f2, roughness: 0.3 })); valve.position.set(1.65, 4.7, 0); valve.rotation.z = -0.5; g.add(valve);
  g.traverse(o => { if (o.isMesh) o.castShadow = true; });
  g.userData.valve = V(1.95, 5.3, 0); g.userData.valveDir = V(Math.sin(0.5), Math.cos(0.5), 0);
  g.userData.drain = V(0, 5.6, 0);
  return g;
}
function makeBag() {
  const g = new THREE.Group();
  const film = new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: 0.1, transmission: 0.85, thickness: 0.3, transparent: true, opacity: 0.55, side: THREE.DoubleSide });
  const b = new THREE.Mesh(new THREE.BoxGeometry(18, 26, 1.6), film); b.position.y = -13; g.add(b);
  const urine = new THREE.Mesh(new THREE.BoxGeometry(17, 5, 1.2), new THREE.MeshPhysicalMaterial({ color: 0xf2d260, roughness: 0.1, transmission: 0.4, transparent: true, opacity: 0.85 }));
  urine.position.y = -23.4; g.add(urine);
  const lab = new THREE.Mesh(new THREE.PlaneGeometry(8, 3), new THREE.MeshStandardMaterial({ map: labelTexture(['Sistema cerrado', 'mL ─ ─ ─']), roughness: 0.7 })); lab.position.set(0, -6, 0.85); g.add(lab);
  const hook = new THREE.Mesh(new THREE.TorusGeometry(1.6, 0.25, 8, 20, Math.PI), new THREE.MeshStandardMaterial({ color: 0x9aa7b8, metalness: 0.5, roughness: 0.4 })); hook.position.set(0, 1.4, 0); g.add(hook);
  g.traverse(o => { if (o.isMesh) o.castShadow = true; });
  g.userData.inlet = V(0, 0, 0); g.userData.urine = urine;
  return g;
}

// ---------------------------------------------------------------------------
export async function buildFoleyProcedure({ sex = 'm', fr = 16, B, steps: SRC_STEPS }) {
  const group = new THREE.Group();
  const bed = makeBed({ w: 170, d: 90 }); group.add(bed);
  const skin = MANNEQUIN_SKIN();
  const P = buildPelvis(sex, skin); group.add(P.group);
  const A = P.anchors;
  const m = sex === 'm';

  // campo estéril fenestrado
  const drapeMat = new THREE.MeshStandardMaterial({ color: 0x3a8bb8, roughness: 0.9, side: THREE.DoubleSide, transparent: true, opacity: 0 });
  const shape = new THREE.Shape(); shape.moveTo(-26, -22); shape.lineTo(26, -22); shape.lineTo(26, 22); shape.lineTo(-26, 22); shape.lineTo(-26, -22);
  const hole = new THREE.Path(); hole.absellipse(0, 0, m ? 3.2 : 5, m ? 3.2 : 4.2, 0, Math.PI * 2, true); shape.holes.push(hole);
  const drape = new THREE.Mesh(new THREE.ShapeGeometry(shape, 32), drapeMat); drape.rotation.x = -Math.PI / 2;
  drape.position.set(m ? 6 : 7.5, m ? 14.6 : 13.6, 0); drape.receiveShadow = true; group.add(drape);
  const drapeLow = new THREE.Mesh(new THREE.PlaneGeometry(60, 50), drapeMat); drapeLow.rotation.x = -Math.PI / 2; drapeLow.position.set(m ? 40 : 46, m ? 17.2 : 12.2, 0); group.add(drapeLow);

  // sonda
  const frC = new THREE.Color(FRCOL(fr));
  const cathMat = new THREE.MeshPhysicalMaterial({ color: B.color, roughness: 0.2, clearcoat: B.gloss, transmission: B.base === 'silicona' ? 0.45 : 0, thickness: 0.5, transparent: B.base === 'silicona', opacity: B.base === 'silicona' ? 0.92 : 1 });
  const R = (fr / 3) / 20;
  const cath = flexTube(R, cathMat); group.add(cath.mesh);
  const urineMat = new THREE.MeshPhysicalMaterial({ color: 0xf0cc4a, roughness: 0.15, transparent: true, opacity: 0.9 });
  const urine = flexTube(R * 0.62, urineMat); group.add(urine.mesh);
  const funnel = makeFunnel(frC); group.add(funnel);
  const tipBall = new THREE.Mesh(new THREE.SphereGeometry(R, 16, 10), cathMat); group.add(tipBall);
  const drain = flexTube(0.45, new THREE.MeshPhysicalMaterial({ color: 0xf4f8fb, roughness: 0.15, transmission: 0.6, thickness: 0.3, transparent: true, opacity: 0.85 })); group.add(drain.mesh);
  const bag = makeBag(); group.add(bag);
  const strap = new THREE.Mesh(new THREE.CylinderGeometry(7.45, 7.45, 3, 40, 1, true), new THREE.MeshStandardMaterial({ color: 0xf1f3f6, roughness: 0.9, side: THREE.DoubleSide }));
  group.add(strap);

  // indicadores didácticos: ángulo del pene (hombre), cm introducidos y mL en el balón
  const protr = createProtractor(4.6); group.add(protr.group);
  const depth = createBadge(2.1); group.add(depth.sprite);
  const vol = createBadge(2.1); group.add(vol.sprite);

  // insumos estériles
  const TR = m ? V(30, 17.4, 0) : V(38, 12.4, 0);
  const tray = makeTray({ w: 30, d: 22 }); tray.position.copy(TR); group.add(tray);
  const water = makeSyringe({ len: 7, r: 0.9, liquid: 0xe8f4ff, label: 'Agua estéril 10 mL' }); group.add(water.group);
  const gel = makeSyringe({ len: 8, r: 0.95, liquid: 0xf4f6f8, tipLen: 2.2, label: 'Gel lidocaína' }); group.add(gel.group);
  const gauze = makeGauze(); group.add(gauze);
  const swab = makeGauze(); swab.scale.set(0.55, 1.2, 0.55); group.add(swab);
  const waterRest = TR.clone().add(V(-8, 1.6, 6)), gelRest = TR.clone().add(V(-8, 1.6, -6)), gauzeRest = TR.clone().add(V(7, 0.6, 6));

  // manos: piel para la higiene, guante estéril para el resto
  const RH = await createHand('right', { scale: 86 }), LH = await createHand('left', { scale: 86 });
  group.add(RH.root, LH.root);
  const SKIN_HAND = 0xd9a07f, STERILE = 0xeadcc2;
  const gloves = c => { RH.material.color.set(c); LH.material.color.set(c); };
  const hide = h => { h.root.visible = false; };
  const PINCH = ['thumb-tip', 'index-finger-tip'];
  // el profesional está al lado derecho del paciente (+Z)
  const qPinchV = orientHand(RH, [-0.25, -0.35, -1], [-0.9, -0.1, 0.2]);   // toma la sonda vertical (hombre)
  const qPinchF = orientHand(RH, [-0.6, -0.45, -0.7], [0, -1, 0.1]);        // toma la sonda (mujer)
  const qHold = orientHand(LH, [0.1, -0.2, -1], [0.2, 0, -1]);             // sostiene el pene
  const qSpreadF = orientHand(LH, [0.85, -0.5, 0], [0, -1, 0.1]);        // pulgar e índice separan los labios desde craneal
  const qSyr = orientHand(RH, [-0.4, -0.5, -0.75], [0.1, -1, -0.2]);
  const qHyR = orientHand(RH, [-0.6, 0.5, -0.6], [0.7, 0.2, -0.6]), qHyL = orientHand(LH, [0.6, 0.5, -0.6], [-0.7, 0.2, -0.6]);

  // trayecto externo de la sonda según los cm introducidos
  const OUT = A.inDir.clone().negate();
  const LUR = m ? 20 : 4; // uretra (cm): ~18–20 en el hombre, ~4 en la mujer (RCN 2025)
  const LTOT = 41;        // largo estándar (40–45 cm) ; mujer: también se usa el estándar en esta escena
  function pathFor(din, G, tail) {
    const ext = Math.max(2, LTOT - Math.max(0, din));
    const p0 = din >= 0 ? A.meatus.clone() : A.meatus.clone().addScaledVector(OUT, -din);
    const pts = [p0, p0.clone().addScaledVector(OUT, 1.2), G.clone()];
    // el resto de la sonda (y el embudo) se aleja hacia la bandeja: largo externo ≈ largo total − introducido
    const left = Math.max(4, ext - p0.distanceTo(G));
    const dir = (m ? V(0.75, 0.25, 0.6) : V(0.9, 0.1, 0.42)).normalize();
    const end = tail || G.clone().addScaledVector(dir, left * 0.82).add(V(0, m ? -left * 0.25 : -1, 0));
    pts.push(G.clone().addScaledVector(dir, left * 0.4).add(V(0, m ? 1.5 : 1, 0)), end);
    return { pts, ext };
  }
  function draw(din, G, opt = {}) {
    const { pts } = pathFor(din, G, opt.tail);
    const c = cath.set(pts); cath.mesh.visible = true;
    tipBall.visible = din < 0; tipBall.position.copy(pts[0]);
    const end = c.getPointAt(1), tg = c.getTangentAt(1);
    funnel.position.copy(end); funnel.quaternion.setFromUnitVectors(V(0, 1, 0), tg); funnel.visible = true;
    urine.mesh.visible = (opt.urine || 0) > 0.01;
    if (urine.mesh.visible) { const n = 12, k = opt.urine; const up = []; for (let i = 0; i <= n; i++) up.push(c.getPointAt(Math.min(1, i / n * k))); urine.set(up); }
    return c;
  }
  const orbit = (tgt, dist, az, el) => { const a = az * Math.PI / 180, e = el * Math.PI / 180; return [[tgt[0] + dist * Math.sin(a) * Math.cos(e), tgt[1] + dist * Math.sin(e), tgt[2] + dist * Math.cos(a) * Math.cos(e)], tgt]; };
  const MT = A.meatus.toArray();
  const CAM_OVER = orbit([12, 12, 4], 150, 24, 38);
  const CAM_CLOSE = m ? orbit([MT[0] + 2, MT[1] + 1, MT[2] + 2], 80, 34, 30) : orbit([MT[0] + 0.6, MT[1], MT[2]], 27, 96, 52);
  const CAM_MID = orbit([MT[0] + 6, MT[1], MT[2] + 3], 70, 28, 30);
  // primer plano a la altura del meato: la sonda entrando ocupa la escena
  // mujer: desde los pies de la cama, entre los muslos, mirando el vestíbulo (clítoris arriba, introito abajo)
  const CAM_ZOOM = m ? orbit([MT[0] + 1, MT[1] + 2, MT[2] + 1], 46, 38, 10) : orbit([MT[0] + 0.9, MT[1] + 0.4, MT[2] + 0.8], 23, 102, 42);
  const CAM_BAL = m ? orbit([MT[0] + 5, MT[1] + 1, MT[2] + 3], 46, 32, 22) : orbit([MT[0] + 6, MT[1] + 1, MT[2] + 2], 46, 52, 30);

  const legR = P.legs[1];
  function reset() {
    hide(RH); hide(LH); RH.ghost(false); LH.ghost(false); gloves(STERILE); protr.hide(); depth.hide(); vol.hide(); tray.visible = true; for (const o of [water.group, gel.group, gauze]) o.visible = true;
    drapeMat.opacity = 0; drape.visible = false; drapeLow.visible = false;
    water.group.position.copy(waterRest); water.group.rotation.set(0, 0.3, 0); water.setFill(1);
    gel.group.position.copy(gelRest); gel.group.rotation.set(0, -0.3, 0); gel.setFill(1);
    gauze.position.copy(gauzeRest); swab.visible = false;
    strap.visible = false; drain.mesh.visible = false; bag.visible = false; urine.mesh.visible = false;
    if (A.prep) { A.prep.position.y = 14.5 + 8.4; }
    // sonda en el envase, sobre la bandeja
    const pts = []; const c0 = TR.clone().add(V(2, 0.9, -1));
    for (let i = 0; i <= 30; i++) { const a = i / 30 * Math.PI * 3; const r = 7 - i * 0.08; pts.push(c0.clone().add(V(Math.cos(a) * r, 0.2 + i * 0.01, Math.sin(a) * r * 0.75))); }
    cath.set(pts); cath.mesh.visible = true; tipBall.visible = false;
    funnel.position.copy(pts[pts.length - 1]); funnel.quaternion.setFromUnitVectors(V(0, 1, 0), V(1, 0, 0)); funnel.visible = true;
  }

  const meatTag = () => A.meatus.clone().add(V(0, m ? 2.2 : 1.6, 0));
  const warnPos = () => m ? A.meatus.clone().add(V(4, -4, 6)) : A.meatus.clone().add(V(3.2, 0.6, -2.6));
  const ring = on => { if (A.ring) A.ring.visible = !!on; };
  const anat = () => m ? [] : [['Clítoris', A.clit.clone().add(V(-0.4, 1.1, -1.2)), 'anat'], ['Meato uretral', A.meatus.clone().add(V(0, 1.3, 0)), 'anat ok'], ['Introito vaginal', A.introitus.clone().add(V(0.4, 0.9, -1.4)), 'anat']];
  const G0 = m ? A.meatus.clone().add(V(0, 5.5, 0.6)) : A.meatus.clone().add(V(2.4, 3.2, 3.4)); // toma de la sonda
  const qPinch = m ? qPinchV : qPinchF;
  // posición de la mano que sostiene el pene o separa los labios
  const support = () => {
    if (m) placeBy(LH, qHold, POSES.pinch, A.shaft.clone().add(V(0, 0, 0.2)), PINCH);
    else placeBy(LH, qSpreadF, { thumb: 0.05, index: 0.06, middle: 0.75, ring: 0.9, pinky: 0.95, thumbIn: -0.35 }, A.clit.clone().add(V(-0.6, 0.9, 0)), ['thumb-tip', 'index-finger-tip']);
  };
  const DIN_FLOW = m ? LUR : 6;                  // cm cuando aparece orina (mujer: 5–6 cm, RCN 2025)
  const DIN_ADV = DIN_FLOW + (m ? 5 : 3);        // + 2–5 cm (RCN 2025); en el hombre, hasta cerca de la bifurcación
  const S = (i, k) => bySex(SRC_STEPS[i][k], sex);
  const depthPos = () => m ? A.meatus.clone().add(V(-5.5, 3.2, 3)) : A.meatus.clone().add(V(-1.5, 2.4, -4.8));
  const showDepth = (din, sub, col) => depth.set(depthPos(), Math.max(0, Math.round(din)) + ' cm', sub || 'introducidos', col);
  // transportador del pene (plano XY: línea del cuerpo hacia los pies, eje del pene hacia +Y)
  const showAngle = () => { if (!m) return; protr.group.position.copy(A.shaft).add(V(0, -4.4, 2.6)); protr.group.rotation.set(0, 0, 0); protr.set(90, 'pene a 90°'); };

  const steps = [
    { // 0 indicación
      cam: CAM_OVER, dur: 4,
      play() {},
      tags: () => [['Simulador pélvico', A.meatus.clone().add(V(-18, 10, 0))], ['Sonda ' + fr + ' Fr', TR.clone().add(V(2, 3, -1))]],
    },
    { // 1 explicar y consentir
      cam: CAM_OVER, dur: 3.5,
      play() {},
      tags: () => [['Privacidad · acompañante · consentimiento', A.meatus.clone().add(V(-22, 14, 0))]],
    },
    { // 2 preparar material
      cam: orbit(TR.toArray().map((v, i) => v + [0, 0, 2][i]), 62, 30, 46), dur: 4,
      play() {},
      tags: () => [['Sonda ' + fr + ' Fr · largo estándar', TR.clone().add(V(2, 3, -1))], ['Agua estéril 10 mL', waterRest.clone().add(V(4, 2, 0))], ['Gel con lidocaína', gelRest.clone().add(V(4, 2, 0))], ['Gasas y suero 0,9 %', gauzeRest.clone().add(V(0, 2, 0))]],
    },
    { // 3 higiene y campo estéril
      cam: CAM_MID, dur: 6,
      play(u) {
        gloves(u < 0.45 ? SKIN_HAND : STERILE);
        if (u < 0.45) {
          const w = Math.sin(u * Math.PI * 10) * 1.2;
          placeBy(RH, qHyR, POSES.flat, A.meatus.clone().add(V(14 + w, 22, 22)), ['middle-finger-phalanx-proximal']);
          placeBy(LH, qHyL, POSES.flat, A.meatus.clone().add(V(12 - w, 22, 22.6)), ['middle-finger-phalanx-proximal']);
        } else { hide(RH); hide(LH); }
        drape.visible = drapeLow.visible = u > 0.5; drapeMat.opacity = seg(u, 0.5, 0.8) * 0.97;
        drape.position.y = (m ? 14.6 : 13.6) + (1 - seg(u, 0.5, 0.8)) * 5;
      },
      tags: u => [u < 0.45 && ['Higiene de manos', A.meatus.clone().add(V(13, 27, 22))], u > 0.6 && ['Guantes y campo estériles', A.meatus.clone().add(V(-8, 4, -10))]],
    },
    { // 4 limpiar el meato
      cam: CAM_CLOSE, dur: 6, inset: 4, insetLabel: 'El meato: puerta de la vía extraluminal',
      play(u) {
        drape.visible = drapeLow.visible = true; drapeMat.opacity = 0.97;
        if (A.prep) A.prep.position.y = 14.5 + 8.4 - seg(u, 0.05, 0.2) * 1.4;
        support();
        swab.visible = u > 0.15 && u < 0.92;
        let p;
        if (m) { const a = u * Math.PI * 6; p = A.meatus.clone().add(V(Math.cos(a) * 0.9, 0.35, Math.sin(a) * 0.9)); }
        else { const st = (u * 3) % 1, lane = Math.floor(u * 3); p = A.meatus.clone().add(V(mix(-2.6, 3.2, st), 0.4, [-1.8, 1.8, 0][lane] ?? 0)); }
        swab.position.copy(p).add(V(0, 0.35, 0));
        placeBy(RH, qSyr, POSES.pinch, swab.position.clone().add(V(0, 0.4, 0)), PINCH);
        RH.ghost(m ? false : 0.3); LH.ghost(m ? false : 0.14);
      },
      tags: u => m ? [u > 0.3 && ['Retraer el prepucio · suero 0,9 %', meatTag()]] : [...anat(), u > 0.3 && ['Trazos únicos de arriba hacia abajo', A.introitus.clone().add(V(1.8, 0.8, 2.6))]],
    },
    { // 5 gel anestésico
      cam: CAM_CLOSE, dur: 6.5, inset: 5, insetLabel: 'El gel lubrica toda la uretra',
      play(u) {
        support(); swab.visible = false; hide(RH);
        const k = seg(u, 0.05, 0.3);
        const tipP = A.meatus.clone().addScaledVector(OUT, 0.3);
        const dir = A.inDir.clone();
        const pos = tipP.clone().addScaledVector(dir, -(gel.len + 2.2));
        gel.group.position.lerpVectors(gelRest, pos, k);
        const q = new THREE.Quaternion().setFromUnitVectors(V(1, 0, 0), dir);
        gel.group.quaternion.copy(new THREE.Quaternion().setFromEuler(new THREE.Euler(0, -0.3, 0))).slerp(q, k);
        gel.setFill(1 - seg(u, 0.35, 0.7) * 0.95);
        gel.group.visible = u < 0.85;
        gel.group.updateMatrixWorld(true);
        if (u < 0.85) placeBy(RH, qSyr, POSES.grip, gel.group.localToWorld(V(2.5, 0, 0)), PINCH);
        RH.ghost(m ? false : 0.3); LH.ghost(m ? false : 0.14);
      },
      tags: u => [u > 0.3 && ['Instilar lento', meatTag()], u > 0.72 && ['Esperar 3–5 min · cambiar guantes', A.meatus.clone().add(V(0, m ? 9 : 6, -6))]],
    },
    { // 6 avanzar la sonda
      cam: CAM_ZOOM, dur: 9, inset: 6, insetBig: true, insetLabel: m ? 'Dentro: pene a 90° → la uretra queda con una sola curva; la punta avanza hacia la próstata' : 'Dentro: la uretra femenina mide ~4 cm; avanzar hasta ver orina (5–6 cm)',
      play(u) {
        gel.group.visible = false; support(); showAngle();
        const n = 3, f = u * n, cyc = f % 1, it = Math.floor(f);
        const din = mix(-3, DIN_FLOW - 1, Math.min(1, (it + seg(cyc, 0.1, 0.7)) / n));
        const G = G0.clone().addScaledVector(OUT, (cyc < 0.7 ? -seg(cyc, 0.1, 0.7) * 2.4 : -2.4 + seg(cyc, 0.75, 1) * 2.4) * (u < 0.98 ? 1 : 0));
        draw(din, G);
        placeBy(RH, qPinch, POSES.pinch, G, PINCH);
        RH.ghost(m ? 0.22 : 0.14); LH.ghost(m ? 0.22 : 0.08);
        showDepth(din, m && din > 14 ? 'esfínter: no forzar' : 'introducidos', m && din > 14 ? '#ff9b7a' : undefined);
      },
      tags: u => [!m && u < 0.35 && ['Meato: bajo el clítoris, sobre el introito', A.meatus.clone().add(V(0, 1.3, 0)), 'anat ok'], u > (m ? 0.12 : 0.35) && ['Tomar la sonda lejos de la punta: no tocar lo que entra', m ? meatTag() : G0.clone().add(V(0, 1.5, 0))], !m && u > 0.55 && ['¿Entró a la vagina? Dejarla ahí y usar una sonda nueva', warnPos(), 'warn'], m && u > 0.62 && ['Resistencia: pedir toser o pujar suave · nunca forzar', warnPos(), 'warn']],
    },
    { // 7 orina: avanzar 2–5 cm más
      cam: CAM_ZOOM, dur: 8, inset: 7, insetBig: true, insetLabel: m ? 'Dentro: los ojos de la sonda ya están en la vejiga, pero el balón sigue en la uretra prostática' : 'Dentro: los ojos ya drenan; el balón aún está en la uretra',
      play(u) {
        support();
        const din = mix(DIN_FLOW - 1, DIN_ADV, seg(u, 0.45, 0.9));
        const G = G0.clone().addScaledVector(OUT, -seg(u, 0.45, 0.9) * 2);
        draw(din, G, { urine: seg(u, 0.05, 0.4) });
        placeBy(RH, qPinch, POSES.pinch, G, PINCH);
        RH.ghost(m ? 0.22 : 0.14); LH.ghost(m ? 0.22 : 0.08);
        showDepth(din, u < 0.45 ? 'orina: aún no inflar' : 'balón ya en vejiga', u < 0.45 ? '#ff9b7a' : '#6ee7a8');
      },
      tags: u => [u > 0.2 && ['Sale orina', funnel.position.clone().add(V(0, 3, 0))], u > 0.25 && u < 0.5 && ['Aún NO inflar: el balón está en la uretra', warnPos(), 'warn'], u > 0.55 && ['Avanzar 2–5 cm más', meatTag()]],
    },
    { // 8 inflar el balón
      cam: CAM_BAL, dur: 8.5, inset: 8, insetBig: true, insetLabel: 'Dentro: el balón se infla en la vejiga, por encima del cuello vesical',
      play(u) {
        const G = G0.clone().addScaledVector(OUT, -2);
        const c = draw(DIN_ADV, G, { urine: 1 });
        hide(LH);
        funnel.updateMatrixWorld(true);
        const vp = funnel.localToWorld(funnel.userData.valve.clone());
        const vd = funnel.userData.valveDir.clone().transformDirection(funnel.matrixWorld);
        const k = seg(u, 0.05, 0.3);
        const pos = vp.clone().addScaledVector(vd, water.len + 1.2);
        water.group.position.lerpVectors(waterRest, pos, k);
        const q = new THREE.Quaternion().setFromUnitVectors(V(1, 0, 0), vd.clone().negate());
        water.group.quaternion.copy(new THREE.Quaternion().setFromEuler(new THREE.Euler(0, 0.3, 0))).slerp(q, k);
        water.setFill(1 - seg(u, 0.35, 0.85));
        water.group.updateMatrixWorld(true);
        placeBy(RH, qSyr, POSES.grip, water.group.localToWorld(V(1.5, 0, 0)), PINCH);
        RH.ghost(0.3);
        if (u > 0.3) vol.set(A.meatus.clone().add(V(m ? 9 : 10, m ? 6 : 9, 6)), Math.round(seg(u, 0.35, 0.85) * 10) + ' mL', 'agua estéril', '#7dd3fc');
      },
      tags: u => [u > 0.3 && ['Lento: mirar la cara del paciente', A.meatus.clone().add(V(-14, 8, 0))], u > 0.5 && ['¿Dolor? Detener, desinflar y avanzar', A.meatus.clone().add(V(-16, 3, 4)), 'warn']],
    },
    { // 9 retraer con suavidad
      cam: CAM_ZOOM, dur: 6.5, inset: 9, insetBig: true, insetLabel: 'Dentro: retraer hasta que el balón apoye en el cuello vesical',
      play(u) {
        water.group.position.copy(waterRest); water.group.rotation.set(0, 0.3, 0); water.setFill(0);
        const back = seg(u, 0.15, 0.7) * (DIN_ADV - LUR - 1.5);
        const G = G0.clone().addScaledVector(OUT, -2 + back);
        draw(DIN_ADV - back, G, { urine: 1 });
        placeBy(RH, qPinch, POSES.pinch, G, PINCH); hide(LH); RH.ghost(0.22);
        if (u > 0.7) showDepth(DIN_ADV - back, 'tope: cuello vesical', '#6ee7a8');
      },
      tags: u => [u > 0.5 && ['Retraer suave hasta sentir el tope', meatTag()]],
    },
    { // 10 reponer prepucio / dejar limpio
      cam: CAM_CLOSE, dur: 4, inset: 10, insetLabel: 'Sonda en posición',
      play(u) {
        const G = G0.clone().addScaledVector(OUT, -2 + (DIN_ADV - LUR - 1.5));
        draw(LUR + 1.5, G, { urine: 1 });
        if (A.prep) A.prep.position.y = 14.5 + 8.4 - 1.4 + seg(u, 0.2, 0.7) * 1.4;
        hide(RH); support();
      },
      tags: u => [u > 0.5 && [m ? 'Prepucio en su lugar' : 'Zona limpia y seca', meatTag()]],
    },
    { // 11 fijar y sistema cerrado
      cam: orbit([32, -6, 24], 150, 34, 22), dur: 6,
      play(u) {
        hide(RH); hide(LH); drape.visible = drapeLow.visible = false; tray.visible = false;
        for (const o of [water.group, gel.group, gauze]) o.visible = false;
        legR.updateMatrixWorld(true);
        const sp = legR.localToWorld(V(m ? 4 : 2, 0, 0));
        strap.visible = u > 0.2; strap.position.copy(sp); strap.quaternion.copy(legR.getWorldQuaternion(new THREE.Quaternion())); strap.rotateZ(Math.PI / 2); strap.scale.set(1, 1, 0.86);
        const onLeg = sp.clone().add(V(0, 6.4, 0));
        const tail = onLeg.clone().add(V(6, 0.5, 1));
        const G = m ? A.meatus.clone().add(V(4, 2, 4)) : A.meatus.clone().add(V(5, 1.5, 3));
        const c = cath.set([A.meatus.clone(), A.meatus.clone().addScaledVector(m ? V(0.3, 1, 0.2).normalize() : OUT, 1.5), G, onLeg, tail]);
        cath.mesh.visible = true; tipBall.visible = false;
        const end = c.getPointAt(1), tg = c.getTangentAt(1);
        funnel.position.copy(end); funnel.quaternion.setFromUnitVectors(V(0, 1, 0), tg);
        urine.mesh.visible = true; { const up = []; for (let i = 0; i <= 12; i++) up.push(c.getPointAt(i / 12)); urine.set(up); }
        funnel.updateMatrixWorld(true);
        const d0 = funnel.localToWorld(funnel.userData.drain.clone());
        const bagP = V(m ? 52 : 50, -8, 47);
        drain.set([d0, d0.clone().add(V(5, 1, 4)), V(48, 1, 38), V(50, -2, 45), bagP.clone().add(V(0, 0.5, 0))]); drain.mesh.visible = true;
        bag.visible = true; bag.position.copy(bagP); bag.rotation.y = 0.2;
        bag.userData.urine.scale.y = 0.4 + seg(u, 0.4, 1) * 0.6;
      },
      tags: u => [u > 0.3 && ['Fijación al muslo, sin tensión', strap.position.clone().add(V(0, 9, 0))], u > 0.5 && ['Bolsa bajo la vejiga, sin tocar el suelo', V(m ? 52 : 50, 0, 47)]],
    },
    { // 12 observar y registrar
      cam: orbit([32, -6, 24], 155, 30, 24), dur: 4,
      play() {},
      tags: () => [['Color y volumen de orina', V(m ? 52 : 50, -12, 49)], ['Registrar: Fr, volumen del balón, fecha', A.meatus.clone().add(V(-20, 12, 0))]],
    },
  ];
  steps.forEach((st, i) => { const f = st.play; st.play = (u, dt, t) => { protr.hide(); depth.hide(); vol.hide(); ring(i >= 4 && i <= 6 && !(i === 6 && u > 0.5)); f(u, dt, t); }; });
  steps.forEach((s, i) => { s.t = S(i, 't'); s.d = S(i, 'd'); s.porque = S(i, 'porque'); s.fuente = SRC_STEPS[i].fuente || (i === 0 ? 'CDC/HICPAC 2009; RCN 2025' : 'RCN Catheter Care 2025 (Apéndice 3)'); s.src = i; });
  reset();
  return { group, steps, reset, update() {} };
}

const FRCOL = fr => ({ 8: '#7dd3fc', 10: '#1f2937', 12: '#f8fafc', 14: '#22c55e', 16: '#f97316', 18: '#ef4444', 20: '#facc15', 22: '#8b5cf6', 24: '#2563eb' }[fr] || '#f97316');
