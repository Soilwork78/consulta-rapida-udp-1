// Técnica de instalación de un catéter venoso periférico, escena clínica 1:1 (centímetros).
// Pasos basados en INS Infusion Therapy Standards of Practice, 9.ª ed. (2024).
import * as THREE from 'three';
import { buildDevice } from './device.js';
import { createHand, POSES } from '../shared/hands.js';
import { seg, mix, orientHand, placeBy } from '../shared/procedure.js';
import { SKIN, makeBed, makeSharps, makeSyringe, makeApplicator, makeBand, labelTexture, makeTray, makeGauze } from '../shared/props.js';

// ---------------------------------------------------------------------------
// Antebrazo del paciente (pronado, sobre la sabanilla): eje X = muñeca (+) → codo (−)
// ---------------------------------------------------------------------------
const XW = 4, XE = -26;
const tOf = x => THREE.MathUtils.clamp((XW - x) / (XW - XE), 0, 1.4);
const RY = x => { const t = tOf(x); return 1.85 + 1.55 * Math.pow(Math.min(t, 1), 0.85) + 0.25 * Math.sin(Math.PI * Math.min(t, 1)) + (t > 1 ? (t - 1) * 1.2 : 0); };
const RZ = x => { const t = tOf(x); return 2.85 + 1.45 * Math.min(t, 1) + 0.2 * Math.sin(Math.PI * Math.min(t, 1)) + (t > 1 ? (t - 1) * 1.5 : 0); };
const CY = x => RY(x) + 0.3;
// punto de la superficie a la altura x y ángulo a (0 = arriba, +π/2 = lado hacia la cámara)
export const surf = (x, a, off = 0) => new THREE.Vector3(x, CY(x) + (RY(x) + off) * Math.cos(a), (RZ(x) + off) * Math.sin(a));
function surfNormal(x, a) {
  const e = 0.01;
  const p = surf(x, a), px = surf(x + e, a), pa = surf(x, a + e);
  return new THREE.Vector3().crossVectors(pa.sub(p), px.sub(p)).normalize().negate();
}

function armGeometry(x0 = -60, x1 = 4.6, nx = 120, na = 56) {
  const pos = [], uv = [], idx = [];
  for (let i = 0; i <= nx; i++) {
    const x = x0 + (x1 - x0) * i / nx;
    for (let j = 0; j <= na; j++) {
      const a = j / na * Math.PI * 2;
      const p = surf(x, a);
      pos.push(p.x, p.y, p.z); uv.push(i / nx, j / na);
    }
  }
  for (let i = 0; i < nx; i++) for (let j = 0; j < na; j++) {
    const a = i * (na + 1) + j, b = a + na + 1;
    idx.push(a, a + 1, b, b, a + 1, b + 1);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx); g.computeVertexNormals();
  return g;
}
// parche que sigue la superficie (antiséptico, apósito)
function patchGeometry(xa, xb, aa, ab, off, nx = 24, na = 18, round = true) {
  const pos = [], uv = [], idx = [];
  for (let i = 0; i <= nx; i++) for (let j = 0; j <= na; j++) {
    const u = i / nx, v = j / na;
    const p = surf(mix(xa, xb, u), mix(aa, ab, v), off);
    pos.push(p.x, p.y, p.z); uv.push(u, v);
  }
  for (let i = 0; i < nx; i++) for (let j = 0; j < na; j++) {
    const a = i * (na + 1) + j, b = a + na + 1;
    if (round) { const cu = (i + 0.5) / nx - 0.5, cv = (j + 0.5) / na - 0.5; if (cu * cu + cv * cv > 0.25) continue; }
    idx.push(a, b, a + 1, b, b + 1, a + 1);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx); g.computeVertexNormals();
  return g;
}

// vena superficial: tubo que se "llena" (radio variable) con la ligadura
function makeVein(pts, r0) {
  const curve = new THREE.CatmullRomCurve3(pts);
  const geo = new THREE.TubeGeometry(curve, 90, 1, 10, false);
  const base = geo.attributes.position.array.slice();
  const nrm = geo.attributes.normal.array.slice();
  // centro de cada vértice = posición − normal (radio 1)
  const mat = new THREE.MeshPhysicalMaterial({ color: 0x7088b4, roughness: 0.7, transparent: true, opacity: 0.55, depthWrite: false, sheen: 0.3 });
  const m = new THREE.Mesh(geo, mat);
  m.renderOrder = 2;
  function setR(r) {
    const a = geo.attributes.position.array;
    for (let i = 0; i < a.length; i += 3) {
      a[i] = base[i] - nrm[i] + nrm[i] * r; a[i + 1] = base[i + 1] - nrm[i + 1] + nrm[i + 1] * r; a[i + 2] = base[i + 2] - nrm[i + 2] + nrm[i + 2] * r;
    }
    geo.attributes.position.needsUpdate = true;
  }
  setR(r0);
  return { mesh: m, setR, curve, mat };
}

// ---------------------------------------------------------------------------
export async function buildVvpProcedure({ gauge = 20, brand = 'generico' } = {}) {
  const group = new THREE.Group();
  const bed = makeBed(); group.add(bed);
  const skin = SKIN();

  const arm = new THREE.Mesh(armGeometry(), skin); arm.castShadow = true; arm.receiveShadow = true; group.add(arm);
  // mano del paciente (pronada, en reposo)
  const pHand = await createHand('left', { scale: 92, material: skin });
  pHand.setPose({ thumb: 0.3, index: 0.28, middle: 0.3, ring: 0.34, pinky: 0.38, thumbIn: 0.05 });
  pHand.root.quaternion.copy(orientHand(pHand, [1, -0.12, 0], [0, -1, 0]));
  pHand.root.position.set(XW + 0.2, CY(XW) - 0.1, 0);
  pHand.root.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
  group.add(pHand.root);

  // sitio de punción y venas
  const XS = -6, AZ = 0.12; // sitio: ~10 cm proximal a la muñeca, cara dorsal del antebrazo
  const veinPts = [];
  for (let x = 3; x >= -34; x -= 2.5) veinPts.push(surf(x, AZ + 0.09 * Math.sin(x * 0.18), -0.2));
  const vein = makeVein(veinPts, 0.2); group.add(vein.mesh);
  const branchPts = []; for (let k = 0; k <= 8; k++) { const x = -9 - k * 2.2; branchPts.push(surf(x, AZ + 0.06 + k * 0.07, -0.12)); }
  const vein2 = makeVein(branchPts, 0.15); group.add(vein2.mesh);
  const branch3 = []; for (let k = 0; k <= 7; k++) { const x = 1 - k * 2.4; branch3.push(surf(x, AZ - 0.35 - k * 0.03, -0.12)); }
  const vein3 = makeVein(branch3, 0.13); group.add(vein3.mesh);
  const site = surf(XS, AZ, 0);
  const siteN = surfNormal(XS, AZ);

  // ligadura (10–15 cm sobre el sitio)
  const XT = XS - 12;
  const tq = makeBand({ ry: RY(XT), rz: RZ(XT), width: 2.6, color: 0x3d7be0, gap: 0.08 });
  tq.position.set(XT, CY(XT), 0); group.add(tq);
  const buckle = new THREE.Mesh(new THREE.BoxGeometry(3, 0.9, 1.8), new THREE.MeshPhysicalMaterial({ color: 0x23272e, roughness: 0.4, clearcoat: 0.5 }));
  buckle.position.copy(surf(XT, 0.55, 0.45)); buckle.rotation.x = -0.55; buckle.castShadow = true; tq.add(buckle); buckle.position.sub(tq.position);

  // antiséptico (zona húmeda que se seca)
  const wetMat = new THREE.MeshPhysicalMaterial({ color: 0xe8b870, roughness: 0.08, clearcoat: 1, clearcoatRoughness: 0.05, transparent: true, opacity: 0, depthWrite: false });
  const wet = new THREE.Mesh(patchGeometry(XS - 4, XS + 4, AZ - 0.55, AZ + 0.55, 0.02), wetMat); wet.renderOrder = 3; group.add(wet);

  // apósito transparente semipermeable estéril + rótulo
  const dressMat = new THREE.MeshPhysicalMaterial({ color: 0xf4fbff, roughness: 0.15, clearcoat: 1, transparent: true, opacity: 0.32, depthWrite: false, side: THREE.DoubleSide });
  const dressing = new THREE.Group(); group.add(dressing);
  const film = new THREE.Mesh(patchGeometry(XS - 3.8, XS + 3.8, AZ - 0.62, AZ + 0.62, 0.32, 24, 18, false), dressMat); film.renderOrder = 4; dressing.add(film);
  const border = new THREE.Mesh(patchGeometry(XS + 2.8, XS + 3.8, AZ - 0.62, AZ + 0.62, 0.33, 4, 18, false), new THREE.MeshStandardMaterial({ color: 0xf8f8f4, roughness: 0.8, transparent: true, opacity: 0.85 }));
  dressing.add(border);
  const label = new THREE.Mesh(patchGeometry(XS - 4.4, XS - 2.4, AZ - 0.5, AZ + 0.5, 0.36, 6, 8, false), new THREE.MeshStandardMaterial({ map: labelTexture([`${gauge} G · VVP`, 'Fecha · hora · iniciales']), roughness: 0.7 }));
  dressing.add(label);

  // insumos en la bandeja
  const tray = makeTray(); tray.position.set(-8, 0.25, -19); group.add(tray);
  const sharps = makeSharps(); sharps.position.set(16, 0.25, -15); group.add(sharps);
  const app = makeApplicator(); group.add(app.group);
  const flush = makeSyringe({ label: 'SF 0,9 % 10 mL' }); group.add(flush.group);
  const gauze = makeGauze(); gauze.position.set(-18, 0.7, -22); group.add(gauze);

  // catéter (modelo del atlas, en mm → ×0,1); el grupo `cath` tiene su origen en la punta de la aguja
  const dev = buildDevice(brand, gauge);
  dev.outer.scale.setScalar(0.1); dev.outer.rotation.y = Math.PI;
  const tipX = (dev.L + dev.tipExt) * 0.1;
  dev.outer.position.x = tipX;
  dev.outer.traverse(o => { if (o.isMesh) o.castShadow = true; });
  const cath = new THREE.Group(); cath.add(dev.outer); group.add(cath);
  const fwd = new THREE.Vector3();
  const setCath = (pos, theta, roll = 0) => {
    cath.position.copy(pos);
    cath.rotation.set(roll, 0, theta * Math.PI / 180, 'XZY');
    fwd.set(-Math.cos(theta * Math.PI / 180), -Math.sin(theta * Math.PI / 180), 0);
  };

  // extensión (con conector sin aguja) que se conecta al hub
  const extMat = new THREE.MeshPhysicalMaterial({ color: 0xf6faff, roughness: 0.12, transmission: 0.85, thickness: 0.3, transparent: true, opacity: 0.9 });
  const ext = new THREE.Group(); group.add(ext);
  let extTube = null;
  const nfc = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.45, 1.8, 20), new THREE.MeshPhysicalMaterial({ color: 0xf2f4f8, roughness: 0.3, clearcoat: 0.6 }));
  nfc.rotation.z = Math.PI / 2; nfc.castShadow = true; ext.add(nfc);
  const clamp = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.8, 1.6), new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: 0.5 }));
  ext.add(clamp);

  // manos del profesional (guantes de nitrilo)
  const R = await createHand('right', { scale: 92 });
  const L = await createHand('left', { scale: 92 });
  R.root.traverse(o => { if (o.isMesh) o.castShadow = true; });
  L.root.traverse(o => { if (o.isMesh) o.castShadow = true; });
  group.add(R.root, L.root);
  const Q = (H, al, pa) => orientHand(H, al, pa);
  const qGrip = th => Q(R, [-Math.cos(th * Math.PI / 180) * 0.8, -0.55 - Math.sin(th * Math.PI / 180) * 0.4, 0.05], [0.15, -1, -0.35]);
  const qTrac = Q(L, [0.1, -0.5, -1], [0.05, -1, 0.35]);
  const qPalp = Q(L, [-0.35, -0.75, -0.6], [0, -1, 0.25]);
  const qApp = Q(R, [-0.5, -0.45, -0.75], [0.1, -1, -0.3]);
  const qSyr = Q(R, [-0.75, -0.35, -0.55], [0.1, -1, -0.4]);
  const qTq = Q(L, [0.05, -0.9, -0.4], [0.3, -0.6, 0.6]);
  const qFlat = Q(R, [-0.55, -0.35, -0.75], [0, -1, 0.1]);
  const qHyR = Q(R, [-0.6, 0.5, -0.6], [0.7, 0.2, -0.6]);
  const qHyL = Q(L, [0.6, 0.5, -0.6], [-0.7, 0.2, -0.6]);
  const hide = H => { H.root.visible = false; };
  const PINCH = ['thumb-tip', 'index-finger-tip'];

  // puntos clave
  const entry = site.clone();
  const depthVein = 0.45; // cm desde la piel al centro de la vena
  const theta0 = 20, theta1 = 8;
  const travel1 = depthVein / Math.sin(theta0 * Math.PI / 180) + 0.15; // hasta el flash
  const tmp = new THREE.Vector3();
  const tipAt = (s, theta) => { const r = theta * Math.PI / 180; return tmp.set(entry.x - Math.cos(r) * s, entry.y - Math.sin(r) * s, entry.z).clone(); };
  // punto de agarre: la carcasa del catéter, ~4,6 cm detrás de la punta
  const housing = (th, from = cath.position) => { const r = th * Math.PI / 180; return from.clone().add(new THREE.Vector3(Math.cos(r) * 4.6, Math.sin(r) * 4.6 + 0.35, 0)); };
  const tracPt = surf(XS + 3.8, AZ + 0.25, 0.05);
  const palpPt = surf(XS, AZ, 0.1);
  const compPt = surf(XS - 4, AZ, 0.12); // compresión sobre la punta del catéter
  const tqPt = surf(XT + 0.2, 0.75, 0.5);
  // bandeja al otro lado del brazo
  const TR = new THREE.Vector3(-8, 0.25, -19);
  const appRest = new THREE.Vector3(-16, 1.4, -16), flushRest = new THREE.Vector3(-10, 1.3, -21.5), cathRest = new THREE.Vector3(-2, 1.0, -17);

  // transportador: ángulo entre la piel y el catéter, siempre visible sobre las manos
  const protr = new THREE.Group(); protr.visible = false; group.add(protr);
  const yel = new THREE.MeshBasicMaterial({ color: 0xffd166, depthTest: false, transparent: true });
  const wht = new THREE.MeshBasicMaterial({ color: 0xffffff, depthTest: false, transparent: true, opacity: 0.85 });
  const R0 = 2.4, TB = 0.045;
  // línea de referencia de la piel (discontinua)
  for (let i = 0; i < 9; i++) { const d = new THREE.Mesh(new THREE.BoxGeometry(0.42, TB * 1.6, TB * 1.6), wht); d.position.set(-0.6 + i * 0.68, 0, 0); protr.add(d); }
  const ax = new THREE.Mesh(new THREE.CylinderGeometry(TB, TB, 1, 8), yel); protr.add(ax);
  let arc = null, arcTh = -1;
  const cv = document.createElement('canvas'); cv.width = 300; cv.height = 116;
  const ctex = new THREE.CanvasTexture(cv); ctex.colorSpace = THREE.SRGBColorSpace;
  const spr = new THREE.Sprite(new THREE.SpriteMaterial({ map: ctex, depthTest: false, transparent: true }));
  spr.scale.set(1.75, 0.68, 1); protr.add(spr);
  let protrTxt = '';
  function setProtr(th, sub) {
    protr.visible = true;
    protr.position.copy(entry); protr.position.z += 0.4;
    const r = th * Math.PI / 180;
    if (Math.abs(th - arcTh) > 0.2) {
      arcTh = th; if (arc) { protr.remove(arc); arc.geometry.dispose(); }
      arc = new THREE.Mesh(new THREE.TorusGeometry(R0, TB, 6, 40, r), yel); protr.add(arc);
    }
    ax.position.set(Math.cos(r) * 3.4, Math.sin(r) * 3.4, 0); ax.scale.set(1, 6.8, 1); ax.rotation.z = r - Math.PI / 2;
    spr.position.set(R0 + 1.3, Math.sin(r / 2) * (R0 + 0.4) + 0.55, 0);
    const txt = Math.round(th) + '|' + sub;
    if (txt !== protrTxt) {
      protrTxt = txt; const c = cv.getContext('2d');
      c.clearRect(0, 0, 300, 116); c.fillStyle = 'rgba(12,18,32,0.9)'; c.beginPath(); c.roundRect(3, 3, 294, 110, 20); c.fill();
      c.strokeStyle = '#ffd166'; c.lineWidth = 4; c.stroke();
      c.fillStyle = '#ffd166'; c.font = '700 54px Inter, system-ui, sans-serif'; c.textAlign = 'center'; c.fillText(Math.round(th) + '°', 150, 60);
      c.fillStyle = '#e8eef8'; c.font = '500 25px Inter, system-ui, sans-serif'; c.fillText(sub, 150, 96);
      ctex.needsUpdate = true;
    }
  }
  protr.traverse(o => { o.renderOrder = 20; });

  let ndlFree = null;
  function reset() {
    hide(R); hide(L);
    tq.visible = false; vein.setR(0.2); vein2.setR(0.15); vein3.setR(0.13); vein.mat.opacity = 0.5; vein2.mat.opacity = 0.42; vein3.mat.opacity = 0.38;
    wetMat.opacity = 0; dressing.visible = false; ext.visible = false; if (extTube) extTube.visible = false;
    app.group.visible = true; app.group.position.copy(appRest); app.group.rotation.set(0, 0.4, 0);
    flush.group.visible = true; flush.group.position.copy(flushRest); flush.group.rotation.set(0, 0.2, 0); flush.setFill(1);
    cath.visible = true; if (ndlFree) { dev.root.attach(dev.ndl); ndlFree = null; }
    dev.ndl.visible = true;
    cath.position.copy(cathRest); cath.rotation.set(0, -0.3, 0);
    Object.assign(dev.state, { withdraw: 0, luer: 0, infuse: 0, flash1: 0, flash2: 0, blood: 0, spill: 0, ndlOffset: null });
    dev.apply(0, 0);
    tq.position.set(XT, CY(XT), 0); tq.scale.set(1, 1, 1);
  }
  const veins = f => {
    vein.setR(mix(0.2, 0.29, f)); vein2.setR(mix(0.15, 0.22, f)); vein3.setR(mix(0.13, 0.19, f));
    vein.mat.opacity = mix(0.4, 0.62, f); vein2.mat.opacity = mix(0.34, 0.52, f); vein3.mat.opacity = mix(0.3, 0.48, f);
  };
  const tqOn = () => { tq.visible = true; tq.position.set(XT, CY(XT), 0); tq.scale.set(1, 1, 1); veins(1); };
  const traction = () => placeBy(L, qTrac, POSES.traction, tracPt, ['thumb-tip']);
  const gripAt = th => placeBy(R, qGrip(th), POSES.pinch, housing(th), PINCH);
  const orbit = (tgt, dist, az, el) => { const a = az * Math.PI / 180, e = el * Math.PI / 180; return [[tgt[0] + dist * Math.sin(a) * Math.cos(e), tgt[1] + dist * Math.sin(e), tgt[2] + dist * Math.cos(a) * Math.cos(e)], tgt]; };
  const CAM_SIDE = orbit([XS - 0.6, 4.6, 0], 30, -38, 34);
  // primer plano lateral, a la altura de la piel: se ve el ángulo y el catéter completo
  const CAM_PUNC = [[-3.4, 8.9, 15.6], [-4.6, 6.9, 0]];

  // ---------------------------------------------------------------------------
  // Pasos (verificados con INS 2024)
  // ---------------------------------------------------------------------------
  const tagSite = () => site.clone().addScaledVector(siteN, 0.6);
  const steps = [
    {
      t: 'Verificar, identificar y preparar',
      d: 'Confirmar la indicación, identificar al paciente con dos identificadores, explicar el procedimiento y preguntar por alergias (clorhexidina, adhesivos, látex). Reunir todo antes de empezar.',
      porque: 'El dispositivo correcto es el menos invasivo y el calibre más pequeño que permita la terapia indicada. Tener los insumos a mano evita interrumpir la técnica aséptica.',
      fuente: 'INS 2024, Std. 26 y 27 (selección del dispositivo)',
      cam: orbit([-4, 3, -5], 88, 8, 46), dur: 4,
      play(u) {},
      tags: () => [['Catéter ' + gauge + ' G', cathRest.clone().add(new THREE.Vector3(-1, 1.5, 0))], ['Clorhexidina alcohólica ≥ 2 %', appRest.clone().add(new THREE.Vector3(-4, 1.8, 0))], ['SF 0,9 % 10 mL', flushRest.clone().add(new THREE.Vector3(4, 1.6, 0))], ['Apósito y ligadura', TR.clone().add(new THREE.Vector3(-10, 1.5, -3))], ['Cortopunzantes', sharps.position.clone().add(new THREE.Vector3(0, 16.5, 0))]],
    },
    {
      t: 'Higiene de manos y guantes',
      d: 'Fricción con solución alcohólica (≥ 60 % etanol o 70 % isopropanol) y guantes limpios de un solo uso.',
      porque: 'La solución alcohólica es preferible al lavado salvo suciedad visible: actúa más rápido y se cumple más. Los guantes limpios bastan si, tras la antisepsia, no se vuelve a tocar el sitio (técnica sin contacto); si hay que volver a palpar, se usan guantes estériles.',
      fuente: 'INS 2024, Std. 17 (Level I) y Std. 33',
      cam: orbit([0, 12, 8], 62, 0, 22), dur: 3.5,
      play(u) {
        const w = Math.sin(u * Math.PI * 8) * 1.2;
        placeBy(R, qHyR, POSES.flat, new THREE.Vector3(1 + w, 14, 12), ['middle-finger-phalanx-proximal']);
        placeBy(L, qHyL, POSES.flat, new THREE.Vector3(-1 - w, 14, 12.6), ['middle-finger-phalanx-proximal']);
      },
    },
    {
      t: 'Ligadura y elección de la vena',
      d: 'Ligadura de un solo uso 10–15 cm sobre el sitio. Elegir el antebrazo, de distal a proximal, evitando flexuras y la cara radial de la muñeca.',
      porque: 'La ligadura ocluye el retorno venoso (no el arterial): la vena se llena y se hace visible y palpable. En la cara radial de la muñeca la vena cefálica corre junto al nervio radial superficial: puncionar ahí puede lesionarlo. Ante acceso difícil, guiar con ecografía.',
      fuente: 'INS 2024, Std. 34 (ligadura de un solo uso), Std. 45 (lesión nerviosa) y Std. 26',
      cam: orbit([-11, 3, 0], 62, -10, 40), dur: 4.5,
      play(u) {
        tq.visible = true;
        const k = seg(u, 0, 0.45);
        tq.position.set(mix(XT - 16, XT, k), CY(XT), 0);
        const sq = mix(1.22, 1, seg(u, 0.35, 0.5)); tq.scale.set(1, sq, sq);
        veins(seg(u, 0.45, 0.95));
        hide(L); hide(R);
      },
      tags: u => [u > 0.3 && ['Ligadura de un solo uso', tq.position.clone().add(new THREE.Vector3(0, RY(XT) + 1.6, 0))], u > 0.6 && ['Vena dilatada', surf(XS - 6, AZ, 0.4)], u > 0.6 && ['Evitar: cara radial de la muñeca', surf(XW - 1, 1.1, 0.4), 'warn']],
    },
    {
      t: 'Palpar la vena',
      d: 'Con la yema de los dedos: una buena vena es elástica, rebota al soltarla y sigue un trayecto recto. Si hay vello, cortarlo con tijera o maquinilla, no rasurar.',
      porque: 'Se palpa antes de la antisepsia, no después. Rasurar produce microabrasiones que favorecen la colonización bacteriana.',
      fuente: 'INS 2024, Std. 31 (retiro de vello, Level I)',
      cam: orbit([XS, 4, 0], 46, -30, 42), dur: 4,
      play(u) {
        tqOn(); hide(R);
        const press = Math.max(0, Math.sin(u * Math.PI * 4)) * seg(u, 0.1, 0.25) * (1 - seg(u, 0.85, 1));
        const p = palpPt.clone(); p.y += 0.25 - press * 0.35;
        placeBy(L, qPalp, POSES.palpate, p, ['index-finger-tip', 'middle-finger-tip']);
      },
      tags: u => [u > 0.3 && ['Rebote elástico', tagSite()]],
    },
    {
      t: 'Antisepsia de la piel',
      d: 'Clorhexidina alcohólica de al menos 2 %, con fricción, y dejar secar por completo sin soplar ni abanicar. No volver a tocar el sitio.',
      porque: 'El alcohol actúa en segundos y la clorhexidina se une a la queratina (efecto residual). Recién seca alcanza su acción completa: puncionar húmedo arrastra antiséptico y bacterias al trayecto.',
      fuente: 'INS 2024, Std. 31 (Level I)',
      cam: orbit([XS - 1, 3, 0], 50, -28, 44), dur: 6,
      play(u) {
        tqOn(); hide(L);
        app.group.visible = u < 0.99;
        const k = seg(u, 0, 0.14);
        const scrub = u > 0.14 && u < 0.62 ? 1 : 0;
        const sx = XS + Math.sin(u * Math.PI * 14) * 2.4 * scrub;
        const sa = AZ + Math.cos(u * Math.PI * 9) * 0.22 * scrub;
        const target = surf(sx, sa, 1.35);
        target.y += seg(u, 0.62, 0.74) * 6;
        app.group.position.lerpVectors(appRest, target, k);
        app.group.rotation.set(0, mix(0.4, -0.5, k), mix(0, 0.28, k));
        app.group.updateMatrixWorld(true);
        placeBy(R, qApp, POSES.grip, app.group.localToWorld(new THREE.Vector3(-6.2, 0.4, 0)), PINCH);
        wetMat.opacity = seg(u, 0.16, 0.4) * 0.75 * (1 - seg(u, 0.7, 1) * 0.92);
        wetMat.clearcoat = 1 - seg(u, 0.7, 1);
        if (u > 0.9) hide(R);
      },
      tags: u => [u < 0.62 && u > 0.15 && ['Fricción', tagSite()], u > 0.74 && ['Secado completo (no soplar)', tagSite()]],
    },
    {
      t: 'Fijar la piel y tomar el catéter',
      d: 'Con el pulgar de la mano no dominante, traccionar la piel por debajo del sitio. Tomar el catéter con el bisel hacia arriba, en el eje de la vena.',
      porque: 'La tracción fija la vena para que no "ruede" y tensa la piel: la punción duele menos. Bisel arriba: la punta corta primero la pared anterior.',
      fuente: 'INS 2024, Std. 33 (inserción de catéter periférico)',
      cam: CAM_PUNC, dur: 5,
      play(u) {
        tqOn(); app.group.visible = false; wetMat.opacity = 0.06;
        traction();
        const k = seg(u, 0.15, 0.9);
        const hover = tipAt(-1.0, theta0);
        cath.position.lerpVectors(cathRest, hover, k);
        cath.rotation.set(0, mix(-0.3, 0, k), mix(0, theta0 * Math.PI / 180, k));
        placeBy(R, qGrip(theta0), POSES.pinch, housing(mix(0, theta0, k)), PINCH);
      },
      tags: u => [u > 0.3 && ['Tracción de la piel', tracPt.clone().add(new THREE.Vector3(0, 0.4, 0))], u > 0.85 && ['Bisel hacia arriba', tipAt(-1.0, theta0).add(new THREE.Vector3(0, 0.6, 0))]],
    },
    {
      t: 'Punción en ángulo de 15–30°',
      d: 'Insertar con un movimiento firme y continuo, en el eje de la vena, hasta ver el retorno de sangre en la cámara.',
      porque: 'El ángulo depende de la profundidad: más superficial, más bajo. Si se pierde la vena, no se redirige a ciegas: se retira y se usa un catéter nuevo. Máximo 2 intentos por profesional y 4 en total.',
      fuente: 'INS 2024, Std. 33',
      cam: CAM_PUNC, dur: 8, insetBig: true,
      inset: 3, insetLabel: 'Dentro: la punta cruza piel y pared venosa → sangre en la cámara',
      play(u) {
        tqOn(); traction();
        const s = mix(-1.0, travel1, seg(u, 0.05, 0.62));
        setCath(tipAt(s, theta0), theta0);
        setProtr(theta0, 'ángulo de punción');
        dev.state.flash1 = seg(u, 0.64, 0.8) * 0.6; dev.apply(0, 0);
        gripAt(theta0);
      },
      tags: u => [u > 0.66 && ['Retorno de sangre: STOP', housing(theta0).add(new THREE.Vector3(-1.2, 1.2, 0.6)), 'warn']],
    },
    {
      t: 'Bajar el ángulo y avanzar 1–2 mm',
      d: 'Al ver el retorno, bajar el conjunto casi paralelo a la piel y avanzar 1–2 mm más.',
      porque: 'La aguja sobresale 1–2 mm del catéter: con el primer retorno solo la aguja está dentro. Si se desliza el catéter en ese momento, su punta queda fuera de la vena o rasga la pared.',
      fuente: 'INS 2024, Std. 33',
      cam: CAM_PUNC, dur: 7, insetBig: true,
      inset: 4, insetLabel: 'Dentro: ahora también la punta del catéter está en la vena',
      play(u) {
        tqOn(); traction();
        const th = mix(theta0, theta1, seg(u, 0.08, 0.5));
        setProtr(th, u < 0.5 ? 'bajar el ángulo' : 'casi paralelo');
        const pivot = tipAt(travel1, theta0);
        const adv = seg(u, 0.5, 0.95) * 0.2;
        const r = th * Math.PI / 180;
        setCath(new THREE.Vector3(pivot.x - Math.cos(r) * adv, pivot.y - Math.sin(r) * adv, pivot.z), th);
        dev.state.flash1 = mix(0.6, 1, u); dev.apply(0, 0);
        gripAt(th);
      },
    },
    {
      t: 'Deslizar el catéter dentro de la vena',
      d: 'Con la aguja quieta, empujar el catéter con el índice (pestaña de empuje) hasta el hub. Nunca reintroducir la aguja.',
      porque: 'El catéter blando sigue el eje de la vena; la aguja rígida no. La aguja afilada puede cortar el catéter si se reintroduce: riesgo de embolia por fragmento.',
      fuente: 'INS 2024, Std. 33 y 45',
      cam: CAM_PUNC, dur: 7, insetBig: true,
      inset: 5, insetLabel: 'Dentro: el catéter blando avanza; la aguja queda quieta',
      play(u) {
        tqOn(); traction();
        const r = theta1 * Math.PI / 180;
        const pivot = tipAt(travel1, theta0);
        const base = new THREE.Vector3(pivot.x - Math.cos(r) * 0.2, pivot.y - Math.sin(r) * 0.2, pivot.z);
        const d = seg(u, 0.1, 0.85) * (dev.L * 0.1 - 0.4);
        setCath(new THREE.Vector3(base.x - Math.cos(r) * d, base.y - Math.sin(r) * d, base.z), theta1);
        dev.state.ndlOffset = -d * 10; dev.state.flash1 = 1; dev.apply(0, 0);
        placeBy(R, qGrip(theta1), POSES.pinch, housing(theta1, base), PINCH);
      },
    },
    {
      t: 'Soltar la ligadura',
      d: 'Soltar la ligadura antes de retirar la aguja. Comprimir la vena sobre la punta del catéter si no tiene control de sangre.',
      porque: 'Con la ligadura puesta la presión venosa es alta: al retirar la aguja saldría sangre. El control de sangre del catéter evita el reflujo.',
      fuente: 'Guías de los fabricantes; INS 2024, Std. 33',
      cam: orbit([XS - 7, 3, 0], 54, -20, 38), dur: 3.5,
      inset: 6, insetLabel: 'Baja la presión venosa',
      play(u) {
        const r = theta1 * Math.PI / 180;
        const pivot = tipAt(travel1, theta0);
        const base = new THREE.Vector3(pivot.x - Math.cos(r) * 0.2, pivot.y - Math.sin(r) * 0.2, pivot.z);
        placeBy(R, qGrip(theta1), POSES.pinch, housing(theta1, base), PINCH);
        const k = seg(u, 0.25, 0.7);
        tq.visible = u < 0.9;
        tq.scale.set(1, mix(1, 1.35, k), mix(1, 1.35, k)); tq.position.set(XT, CY(XT) + k * 2.5, 0);
        veins(1 - seg(u, 0.45, 0.95));
        if (u < 0.6) hide(L); else placeBy(L, qPalp, POSES.palpate, compPt, ['index-finger-tip', 'middle-finger-tip']);
      },
    },
    {
      t: 'Retirar la aguja y descartarla',
      d: 'Retirar la aguja en línea recta: el protector de seguridad cubre la punta solo. Descartar de inmediato en el contenedor de cortopunzantes.',
      porque: 'La protección pasiva evita pinchazos (exposición a VIH, hepatitis B y C). La aguja nunca se recapsula ni se deja sobre la cama.',
      fuente: 'INS 2024, Std. 13 (seguridad del profesional)',
      cam: orbit([2, 5, -6], 92, 20, 46), dur: 6,
      inset: 6, insetLabel: 'Queda solo el catéter blando en la vena',
      play(u) {
        tq.visible = false; veins(0);
        placeBy(L, qPalp, POSES.palpate, compPt, ['index-finger-tip', 'middle-finger-tip']);
        dev.state.ndlOffset = null;
        dev.state.withdraw = seg(u, 0, 0.42); dev.state.flash1 = 1; dev.state.blood = seg(u, 0.1, 0.4); dev.apply(0, 0);
        if (u > 0.42 && !ndlFree) { group.attach(dev.ndl); ndlFree = dev.ndl.position.clone(); }
        if (u <= 0.42 && ndlFree) { dev.root.attach(dev.ndl); ndlFree = null; dev.apply(0, 0); }
        dev.ndl.visible = u < 0.94;
        if (ndlFree) {
          const k = seg(u, 0.46, 0.9);
          const mouth = sharps.position.clone().add(sharps.userData.mouth).add(new THREE.Vector3(0, 4 * (1 - k) + 0.5, 0));
          const mid = ndlFree.clone().lerp(mouth, 0.5); mid.y += 8;
          const a = ndlFree.clone().lerp(mid, k), b = mid.clone().lerp(mouth, k);
          dev.ndl.position.copy(a.lerp(b, k));
          dev.ndl.rotation.z = mix(0, -1.2, k);
        }
        dev.ndl.updateMatrixWorld(true);
        const hp = new THREE.Vector3(); dev.ndl.getWorldPosition(hp);
        const r = theta1 * Math.PI / 180;
        const g = ndlFree ? dev.ndl.localToWorld(new THREE.Vector3(0, -40, 0)) : housing(theta1).add(new THREE.Vector3(Math.cos(r), Math.sin(r), 0).multiplyScalar(dev.state.withdraw * 4));
        placeBy(R, qGrip(theta1), POSES.pinch, g, PINCH);
        if (u > 0.94) hide(R);
      },
      tags: u => [u > 0.5 && ['Directo al contenedor', sharps.position.clone().add(new THREE.Vector3(0, 18, 0))]],
    },
    {
      t: 'Conectar, comprobar y lavar',
      d: 'Conectar la extensión purgada, aspirar para ver retorno y lavar con SF 0,9 % (técnica pulsátil). Preguntar por dolor y observar el sitio.',
      porque: 'El retorno y un lavado sin resistencia, sin dolor ni aumento de volumen confirman que la punta está en la vena. El lavado pulsátil genera turbulencia que limpia el lumen.',
      fuente: 'INS 2024, Std. 41 (lavado y bloqueo)',
      cam: [[8, 38, 50], [0, 4, 2]], dur: 7,
      inset: 7, insetLabel: 'El suero se diluye en la sangre que pasa',
      play(u) {
        tq.visible = false; veins(0);
        dev.ndl.visible = false; dev.state.withdraw = 1; dev.state.blood = 1 - seg(u, 0.5, 0.9); dev.state.luer = seg(u, 0.05, 0.3); dev.state.infuse = seg(u, 0.5, 0.7); dev.apply(0, 0);
        ext.visible = true;
        const r = theta1 * Math.PI / 180;
        const hubRear = cath.position.clone().add(new THREE.Vector3(Math.cos(r), Math.sin(r), 0).multiplyScalar(dev.L * 0.1 + 2.6));
        if (!extTube) {
          const c = new THREE.CatmullRomCurve3([hubRear.clone(), hubRear.clone().add(new THREE.Vector3(2.5, 0.1, 0.4)), hubRear.clone().add(new THREE.Vector3(5.5, -0.2, 1.4)), hubRear.clone().add(new THREE.Vector3(8.5, -0.3, 1.2)), hubRear.clone().add(new THREE.Vector3(11, -0.4, 0.2))]);
          extTube = new THREE.Mesh(new THREE.TubeGeometry(c, 60, 0.18, 10), extMat); extTube.castShadow = true; group.add(extTube);
          extTube.userData.end = c.getPointAt(1); extTube.userData.mid = c.getPointAt(0.4); extTube.userData.dir = c.getTangentAt(1);
        }
        extTube.visible = u > 0.12;
        nfc.position.copy(extTube.userData.end); nfc.lookAt(extTube.userData.end.clone().add(extTube.userData.dir)); nfc.rotateX(Math.PI / 2);
        clamp.position.copy(extTube.userData.mid);
        flush.group.visible = true;
        const d = extTube.userData.dir.clone().normalize();
        const sp = extTube.userData.end.clone().addScaledVector(d, 0.9 + flush.len + 1); // la jeringa apunta al conector
        const k = seg(u, 0.15, 0.38);
        flush.group.position.lerpVectors(flushRest, sp, k);
        const yaw = Math.atan2(-d.z, d.x) + Math.PI; // eje +X de la jeringa hacia el conector
        flush.group.rotation.set(0, mix(0.2, yaw, k), 0);
        const asp = seg(u, 0.4, 0.47) * (1 - seg(u, 0.5, 0.55));
        const f = seg(u, 0.56, 0.96); const pulse = (Math.floor(f * 5) + Math.min(1, (f * 5 % 1) * 3)) / 5;
        flush.setFill(Math.min(1, 1 + asp * 0.05) - pulse * 0.85);
        flush.group.updateMatrixWorld(true);
        placeBy(R, qSyr, POSES.grip, flush.group.localToWorld(new THREE.Vector3(2.5, 0, 0)), PINCH);
        placeBy(L, qPalp, POSES.palpate, surf(XS + 1.5, AZ + 0.5, 0.1), ['index-finger-tip', 'middle-finger-tip']);
        if (u < 0.12) hide(L);
      },
      tags: u => [u > 0.4 && u < 0.55 && ['Aspirar: retorno', extTube?.userData.end.clone().add(new THREE.Vector3(0, 1.5, 0))], u > 0.56 && ['Lavado pulsátil', extTube?.userData.end.clone().add(new THREE.Vector3(0, 1.5, 0))], u > 0.6 && ['¿Dolor? ¿Edema?', tagSite()]],
    },
    {
      t: 'Fijar, rotular y registrar',
      d: 'Apósito transparente semipermeable estéril sobre el sitio, fijación de la extensión con un asa, rótulo y registro. Valorar el sitio en cada turno y antes de cada uso.',
      porque: 'El apósito transparente permite ver el sitio sin retirarlo. Fijar reduce el movimiento del catéter, el dolor y los recambios. Se retira cuando lo indica la clínica, no por un plazo fijo.',
      fuente: 'INS 2024, Std. 36 (estabilización, Level I), Std. 39 y 44',
      cam: orbit([XS, 3, 1], 42, -12, 55), dur: 5,
      play(u) {
        tq.visible = false; veins(0); hide(L);
        dev.ndl.visible = false; dev.state.withdraw = 1; dev.state.blood = 0; dev.state.luer = 1; dev.state.infuse = 0; dev.apply(0, 0);
        ext.visible = true; if (extTube) extTube.visible = true;
        flush.group.visible = false;
        dressing.visible = true;
        const k = seg(u, 0.1, 0.55);
        dressing.position.set(0, (1 - k) * 4, 0);
        dressMat.opacity = 0.42 * seg(u, 0.05, 0.3);
        const p = surf(XS, AZ, 0.6); p.y += (1 - k) * 4;
        if (u < 0.8) placeBy(R, qFlat, POSES.flat, p, ['index-finger-phalanx-distal', 'middle-finger-phalanx-distal', 'ring-finger-phalanx-distal']); else hide(R);
      },
      tags: u => [u > 0.55 && ['Apósito transparente estéril', tagSite().add(new THREE.Vector3(0, 0.6, 0))], u > 0.7 && ['Rótulo: calibre, fecha, hora', surf(XS - 3.4, AZ - 0.9, 0.9)]],
    },
  ];

  // en los primeros planos de la punción, la mano que sujeta el catéter se dibuja translúcida
  [5, 6, 7, 8].forEach(i => { const f = steps[i].play; steps[i].play = (u, dt, t) => { R.ghost(0.14); L.ghost(0.14); protr.visible = false; f(u, dt, t); }; });
  [9].forEach(i => { const f = steps[i].play; steps[i].play = (u, dt, t) => { R.ghost(true); L.ghost(true); protr.visible = false; f(u, dt, t); }; });
  [11].forEach(i => { const f = steps[i].play; steps[i].play = (u, dt, t) => { R.ghost(false); L.ghost(0.28); protr.visible = false; f(u, dt, t); }; });
  [0, 1, 2, 3, 4, 10, 12].forEach(i => { const f = steps[i].play; steps[i].play = (u, dt, t) => { R.ghost(false); L.ghost(false); protr.visible = false; f(u, dt, t); }; });
  reset();
  return { group, steps, reset, update(dt, t) { if (dev.state.infuse > 0.01 || dev.state.flash1 > 0) dev.apply(dt, t); } };
}
