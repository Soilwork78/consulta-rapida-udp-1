// Técnica de administración SC, IM y EV en una escena clínica 1:1 (centímetros) sobre un simulador.
// Pasos: Open RN Nursing Skills cap. 18.5–18.6; Open RN Nursing Advanced Skills cap. 2; ISMP 2015; RNAO 2021.
import * as THREE from 'three';
import { createHand, POSES } from '../shared/hands.js';
import { seg, mix, orientHand, placeBy } from '../shared/procedure.js';
import { makeBed, makeSyringe, makeTray, makeGauze, makeSharps } from '../shared/props.js';
import { MANNEQUIN_SKIN } from '../shared/mannequin.js';
import { bodyShape, makeBody, makeCloth } from '../shared/body.js';
import { createProtractor, createBadge } from '../shared/gauges.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const orbit = (tgt, dist, az, el) => { const a = az * Math.PI / 180, e = el * Math.PI / 180; return [[tgt[0] + dist * Math.sin(a) * Math.cos(e), tgt[1] + dist * Math.sin(e), tgt[2] + dist * Math.cos(a) * Math.cos(e)], tgt]; };
const capsule = (r, l, m) => { const g = new THREE.CapsuleGeometry(r, l, 12, 32); g.rotateZ(Math.PI / 2); const o = new THREE.Mesh(g, m); o.castShadow = o.receiveShadow = true; return o; };

// Aguja montada en la jeringa (eje +X local de la jeringa).
function addNeedle(syr, cm, color) {
  const g = new THREE.Group();
  const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.32, 0.9, 16), new THREE.MeshPhysicalMaterial({ color, roughness: 0.35, clearcoat: 0.4 }));
  hub.rotation.z = -Math.PI / 2; hub.position.x = 0.45; g.add(hub);
  const sh = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, cm, 10), new THREE.MeshPhysicalMaterial({ color: 0xe6edf4, metalness: 1, roughness: 0.15 }));
  sh.rotation.z = -Math.PI / 2; sh.position.x = 0.9 + cm / 2; g.add(sh);
  g.position.x = syr.tip.x; syr.group.add(g);
  return { group: g, len: syr.tip.x + 0.9 + cm };
}
// Coloca la jeringa para que la punta de la aguja quede en `tip` apuntando en `dir`.
function aim(syr, nlen, tip, dir) {
  const q = new THREE.Quaternion().setFromUnitVectors(V(1, 0, 0), dir.clone().normalize());
  syr.group.quaternion.copy(q);
  syr.group.position.copy(tip).sub(V(nlen, 0, 0).applyQuaternion(q));
  syr.group.updateMatrixWorld(true);
}

export async function buildMedProcedure({ route = 'sc', steps: SRC }) {
  const group = new THREE.Group();
  const bed = makeBed({ w: 160, d: 90 }); group.add(bed);
  const skin = MANNEQUIN_SKIN();
  const RH = await createHand('right', { scale: 86 }), LH = await createHand('left', { scale: 86 });
  group.add(RH.root, LH.root);
  const GLOVE = 0x8fb6e8; RH.material.color.set(GLOVE); LH.material.color.set(GLOVE);
  const hide = h => { h.root.visible = false; };
  const PINCH = ['thumb-tip', 'index-finger-tip'];
  const protr = createProtractor(3.4); group.add(protr.group);
  const badge = createBadge(2.6); group.add(badge.sprite);
  const badge2 = createBadge(2.2); group.add(badge2.sprite);
  const tray = makeTray({ w: 30, d: 20 }); group.add(tray);
  const sharps = makeSharps(); group.add(sharps);
  const gauze = makeGauze(); group.add(gauze);
  const swab = makeGauze(); swab.scale.set(0.6, 1.2, 0.6); group.add(swab);
  const swabMat = swab.material.clone(); swabMat.color = new THREE.Color(0xfff1c9); swab.material = swabMat;

  let steps = [], reset = () => {}, focus = V(0, 0, 0);
  const gaugesOff = () => { protr.hide(); badge.hide(); badge2.hide(); };
  // transportador sobre la piel: base a lo largo de `t`, normal `n`, ángulo `th` hacia el lado de la jeringa
  function showAngle(site, t, n, th, sub) {
    const b = new THREE.Vector3().crossVectors(t, n).normalize();
    protr.group.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(t, n, b));
    protr.group.position.copy(site).addScaledVector(n, 0.15);
    protr.set(th, sub);
  }

  // -------------------------------------------------------------------------
  if (route === 'sc') {
    // torso en decúbito supino: cabeza hacia −X; abdomen hacia +Y; lado derecho del paciente hacia +Z
    // tronco continuo: tórax (−X) cubierto por la bata, abdomen descubierto, pelvis (+X) bajo la sábana
    const scShape = bodyShape([[-62, 9.4, 0, 9.6, 16.5], [-40, 9.4, 0, 9.8, 17], [-24, 9.1, 0, 8.8, 15.6], [-14, 9, 0, 8.25, 15], [14, 9, 0, 8.25, 15], [24, 9, 0, 8.7, 16.4], [40, 8.8, 0, 8.4, 16.8], [52, 8.6, 0, 7.6, 16]]);
    group.add(makeBody(scShape, skin));
    group.add(makeCloth(scShape, { x0: scShape.x0 - 1, x1: -13, color: 0x8fb8d4, wave1: 1.2 }));
    group.add(makeCloth(scShape, { x0: 13, x1: scShape.x1 + 1, color: 0xe9eef3, wave0: 1.0, pattern: 'lines' }));
    const surfY = z => 9 + 0.55 * Math.sqrt(Math.max(0, 225 - z * z));
    const umb = new THREE.Mesh(new THREE.SphereGeometry(0.55, 16, 10), new THREE.MeshStandardMaterial({ color: 0x8a5a48, roughness: 0.8 }));
    umb.scale.y = 0.4; umb.position.set(0, surfY(0) - 0.05, 0); group.add(umb);
    // zona a evitar: 5 cm alrededor del ombligo
    const ring = new THREE.Mesh(new THREE.TorusGeometry(5, 0.09, 6, 64), new THREE.MeshBasicMaterial({ color: 0xff7a6b, transparent: true, opacity: 0.9 }));
    ring.rotation.x = -Math.PI / 2; ring.position.set(0, surfY(0) + 0.05, 0); ring.scale.set(1, 1, 1); group.add(ring);
    const zS = 7.5, site = V(1, surfY(zS), zS);
    const n = V(0, (site.y - 9) / (8.25 * 8.25), zS / 225).normalize();
    const t = V(-1, 0, 0); // base del transportador hacia la cabeza
    const mark = new THREE.Mesh(new THREE.CircleGeometry(0.35, 20), new THREE.MeshBasicMaterial({ color: 0x2bd4a0 }));
    mark.position.copy(site).addScaledVector(n, 0.03); mark.quaternion.setFromUnitVectors(V(0, 0, 1), n); group.add(mark);
    // pliegue cutáneo
    const fold = new THREE.Mesh(new THREE.SphereGeometry(1, 24, 16), skin); fold.position.copy(site); fold.quaternion.setFromUnitVectors(V(0, 1, 0), n); group.add(fold);
    const syr = makeSyringe({ len: 5.2, r: 0.42, liquid: 0xd7f0ff, tipLen: 0.5, label: '1 mL' }); group.add(syr.group);
    const nd = addNeedle(syr, 1.3, 0xf08a24);
    const TR = V(-2, 0.1, 34); tray.position.copy(TR); sharps.position.set(26, 0, 34);
    const syrRest = TR.clone().add(V(-6, 1.2, 0)), gauzeRest = TR.clone().add(V(8, 0.5, 3));
    focus = site;
    const qDart = orientHand(RH, [-0.2, -0.95, -0.2], [0.9, 0, 0.3]);
    const qFold = orientHand(LH, [0.1, -0.6, -0.8], [0, -0.8, 0.5]);
    const dirAt = th => { const r = th * Math.PI / 180; return t.clone().multiplyScalar(Math.cos(r)).add(n.clone().multiplyScalar(Math.sin(r))).negate().normalize(); };
    const TH = 90;
    const pose = (din, fill) => { const d = dirAt(TH); aim(syr, nd.len, site.clone().addScaledVector(d, din - 0.0), d); syr.setFill(fill);
      placeBy(RH, qDart, POSES.pen, syr.group.localToWorld(V(syr.len * 0.62, 0, 0)), PINCH); };
    const pinch = k => { fold.scale.set(2.2, 0.3 + 1.3 * k, 1.6); fold.visible = k > 0.02; if (k > 0.02) placeBy(LH, qFold, POSES.pinch, site.clone().addScaledVector(n, 1.2 * k).add(V(0, 0, 0.2)), PINCH); else hide(LH); };
    reset = () => {
      hide(RH); hide(LH); RH.ghost(false); LH.ghost(false); gaugesOff(); fold.visible = false; swab.visible = false;
      syr.group.position.copy(syrRest); syr.group.rotation.set(0, 0.4, 0); syr.setFill(1); gauze.position.copy(gauzeRest); mark.visible = false;
    };
    const CAM_ROOM = orbit([4, 10, 14], 120, 30, 32), CAM_SITE = orbit([site.x + 1, site.y + 2, site.z + 1], 34, 55, 24), CAM_TRAY = orbit([TR.x, TR.y + 2, TR.z], 46, 40, 50);
    const CAM_ABD = orbit([0, 16, 3], 60, 25, 55);
    steps = [
      { cam: CAM_ROOM, dur: 4, play() {}, tags: () => [['Paciente en decúbito supino', V(-20, 20, 0)]] },
      { cam: CAM_TRAY, dur: 5, play() {}, tags: () => [['Jeringa 1 mL · aguja 25 G 13 mm', syrRest.clone().add(V(0, 2, 0))], ['Cortopunzantes al alcance', V(26, 16, 34)]] },
      { cam: CAM_ABD, dur: 6, play(u) { mark.visible = u > 0.5; }, tags: u => [['5 cm alrededor del ombligo: no', V(0, surfY(0) + 1, -5.5), 'warn'], u > 0.5 && ['Sitio: rotar entre dosis', site.clone().add(V(0, 1.5, 0))]] },
      { cam: CAM_SITE, dur: 6, play(u) { mark.visible = true; swab.visible = u < 0.85; const a = u * Math.PI * 8, r = 0.4 + u * 1.6; swab.position.copy(site).add(V(Math.cos(a) * r, 0.25, Math.sin(a) * r * 0.7)); placeBy(RH, qDart, POSES.pinch, swab.position.clone().add(V(0, 0.5, 0)), PINCH); RH.ghost(0.25); if (u > 0.85) hide(RH); },
        tags: u => [u > 0.2 && ['30 s · circular firme', site.clone().add(V(0, 3, 0))], u > 0.8 && ['Dejar secar', site.clone().add(V(-3, 2, 0))]] },
      { cam: CAM_SITE, dur: 5, inset: 4, insetLabel: 'Dentro: el pliegue aleja la grasa del músculo', play(u) { mark.visible = false; pinch(seg(u, 0.1, 0.6)); LH.ghost(0.3); }, tags: u => [u > 0.4 && ['Pliegue con la mano no dominante', site.clone().add(V(0, 4, 0))]] },
      { cam: CAM_SITE, dur: 7, inset: 5, insetBig: true, insetLabel: 'Dentro: la punta queda en la grasa subcutánea', play(u) { pinch(1); LH.ghost(0.3); const k = seg(u, 0.35, 0.55); pose(mix(-3.2, 1.3, k), 1); RH.ghost(0.3); showAngle(site, t, n, TH, 'adulto normal u obeso'); },
        tags: u => [u > 0.55 && ['Rápido, como un dardo', site.clone().add(V(-4, 6, 0))], ['45° si el paciente es delgado', site.clone().add(V(4, 1.5, 3))]] },
      { cam: CAM_SITE, dur: 8, inset: 6, insetBig: true, insetLabel: 'Dentro: el fármaco forma un depósito en la grasa', play(u) { pinch(1 - seg(u, 0.05, 0.2)); LH.ghost(0.3); pose(1.3, 1 - seg(u, 0.2, 0.9)); RH.ghost(0.3); badge.set(site.clone().add(V(-7, 6, 0)), Math.round(seg(u, 0.2, 0.9) * 10) + ' s', '10 s por mL', '#7dd3fc'); },
        tags: u => [u < 0.3 && ['Soltar el pliegue (heparina o lápiz: mantener)', site.clone().add(V(3, 4, 2))], u > 0.3 && ['Sin mover la jeringa', site.clone().add(V(3, 5, 0))]] },
      { cam: CAM_SITE, dur: 6, inset: 7, insetLabel: 'Dentro: el depósito queda; la aguja sale por el mismo trayecto', play(u) { hide(LH); const k = seg(u, 0.05, 0.3); pose(mix(1.3, -4, k), 0); RH.ghost(0.3); gauze.visible = u > 0.45; gauze.position.lerpVectors(gauzeRest, site.clone().addScaledVector(n, 0.25), seg(u, 0.4, 0.7)); },
        tags: u => [u > 0.2 && ['Mismo ángulo', site.clone().add(V(-4, 6, 0))], u > 0.65 && ['Presión suave · NO masajear', site.clone().add(V(3, 3, 3)), 'warn']] },
      { cam: orbit([14, 8, 26], 70, 40, 34), dur: 5, play(u) { gauze.position.copy(site).addScaledVector(n, 0.25); const k = seg(u, 0.1, 0.8); const p = site.clone().lerp(V(26, 16.5, 35.4), k).add(V(0, Math.sin(k * Math.PI) * 10, 0)); aim(syr, nd.len, p, V(0, -1, 0.15)); syr.setFill(0); placeBy(RH, qDart, POSES.pen, syr.group.localToWorld(V(syr.len * 0.62, 0, 0)), PINCH); },
        tags: u => [u > 0.3 && ['Sin reencapuchar', V(20, 24, 30), 'warn'], u > 0.7 && ['Cortopunzantes', V(26, 18, 34)]] },
      { cam: CAM_ROOM, dur: 4, play() { gauze.position.copy(site).addScaledVector(n, 0.25); syr.group.visible = false; }, tags: () => [['Registrar sitio, dosis y hora', V(-18, 22, 0)], ['Observar la respuesta', site.clone().add(V(0, 6, 0))]] },
    ];
  }

  // -------------------------------------------------------------------------
  if (route === 'im') {
    // paciente en decúbito lateral derecho: la cadera izquierda queda arriba (+Y); cabeza hacia −X; abdomen hacia +Z
    // cuerpo continuo tórax–cadera–muslo; la cadera sigue exactamente el elipsoide de `surf` (|x| ≤ 11)
    const hipSec = []; for (let x = -11; x <= 11; x += 2) { const k = Math.sqrt(1 - (x / 17) ** 2); hipSec.push([x, 13, 0, 15 * k, 14 * k]); }
    const imShape = bodyShape([[-66, 13.6, 0, 12.6, 9.4], [-46, 14, 0, 14, 10.6], [-30, 13.6, 0, 12.4, 10], [-19, 13.1, 0, 11.6, 10.2], ...hipSec, [16, 12.2, 1.4, 10.6, 9.6], [26, 11.3, 2.8, 9.2, 8.8], [40, 10.6, 3.8, 8.2, 7.9], [56, 10, 4.4, 7, 6.8]]);
    group.add(makeBody(imShape, skin));
    group.add(makeCloth(imShape, { x0: imShape.x0 - 1, x1: -17, color: 0x8fb8d4, wave1: 1.3 }));
    group.add(makeCloth(imShape, { x0: 15, x1: imShape.x1 + 1, color: 0xe9eef3, wave0: 1.1, pattern: 'lines' }));
    const surf = (x, z) => V(x, 13 + 15 * Math.sqrt(Math.max(0.02, 1 - (x / 17) ** 2 - (z / 14) ** 2)), z);
    const nrm = (x, z) => { const p = surf(x, z); return V(x / 289, (p.y - 13) / 225, z / 196).normalize(); };
    // reparos óseos
    const T = surf(8.5, -1), ASIS = surf(-5, 6.5), CREST = surf(-8.5, -3.5);
    const site = surf(-3.2, 1.4), n = nrm(-3.2, 1.4);
    const dot = c => { const m = new THREE.Mesh(new THREE.SphereGeometry(0.55, 16, 10), new THREE.MeshBasicMaterial({ color: c, depthTest: false })); m.renderOrder = 18; group.add(m); return m; };
    const dT = dot(0xffd166), dA = dot(0xffd166), dC = dot(0xffd166); dT.position.copy(T); dA.position.copy(ASIS); dC.position.copy(CREST);
    const lineM = new THREE.MeshBasicMaterial({ color: 0xffd166, depthTest: false, transparent: true, opacity: 0.9 });
    const lineTo = (a, b) => { const m = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 1, 8), lineM); m.renderOrder = 18; const d = b.clone().sub(a); m.position.copy(a).addScaledVector(d, 0.5); m.quaternion.setFromUnitVectors(V(0, 1, 0), d.clone().normalize()); m.scale.y = d.length(); group.add(m); return m; };
    const lI = lineTo(T, ASIS), lM = lineTo(T, CREST);
    const vTri = new THREE.Mesh(new THREE.BufferGeometry().setFromPoints([T.clone().add(V(0, 0.3, 0)), ASIS.clone().add(V(0, 0.3, 0)), CREST.clone().add(V(0, 0.3, 0))]), new THREE.MeshBasicMaterial({ color: 0x2bd4a0, transparent: true, opacity: 0.28, side: THREE.DoubleSide, depthTest: false }));
    vTri.renderOrder = 17; group.add(vTri);
    const landmarks = [dT, dA, dC, lI, lM, vTri];
    const mark = new THREE.Mesh(new THREE.CircleGeometry(0.4, 20), new THREE.MeshBasicMaterial({ color: 0x2bd4a0 })); mark.position.copy(site).addScaledVector(n, 0.04); mark.quaternion.setFromUnitVectors(V(0, 0, 1), n); group.add(mark);
    // piel desplazada (técnica en Z): un parche de piel que se corre 2,5 cm
    const patch = new THREE.Mesh(new THREE.CircleGeometry(3.2, 40), new THREE.MeshPhysicalMaterial({ color: 0xe9c1a5, roughness: 0.6, transparent: true, opacity: 0.85 }));
    patch.quaternion.setFromUnitVectors(V(0, 0, 1), n); group.add(patch);
    const arrow = new THREE.Mesh(new THREE.ConeGeometry(0.6, 1.4, 16), new THREE.MeshBasicMaterial({ color: 0xffd166, depthTest: false })); arrow.renderOrder = 19; group.add(arrow);
    const zdir = V(0, 0, 1).sub(n.clone().multiplyScalar(n.z)).normalize(); // hacia el abdomen, tangente a la piel
    const syr = makeSyringe({ len: 6.5, r: 0.6, liquid: 0xfff2c6, tipLen: 0.6, label: '3 mL' }); group.add(syr.group);
    const nd = addNeedle(syr, 3.8, 0x1f2430);
    const TR = V(-6, 0.1, 36); tray.position.copy(TR); sharps.position.set(24, 0, 36);
    const syrRest = TR.clone().add(V(-6, 1.3, 0)), gauzeRest = TR.clone().add(V(8, 0.5, 3));
    focus = site;
    const qPalm = orientHand(RH, ASIS.clone().add(CREST).multiplyScalar(0.5).sub(T).normalize().toArray(), n.clone().negate().toArray());
    const qDart = orientHand(RH, [0.15, -0.95, 0.2], [0.9, 0, -0.3]);
    const qFlat = orientHand(LH, [0.3, -0.3, -0.9], n.clone().negate().toArray());
    const d = n.clone().negate();
    const pose = (din, fill) => { aim(syr, nd.len, site.clone().addScaledVector(d, din), d); syr.setFill(fill); placeBy(RH, qDart, POSES.pen, syr.group.localToWorld(V(syr.len * 0.62, 0, 0)), PINCH); };
    const zShift = k => { patch.visible = true; patch.position.copy(site).addScaledVector(n, 0.06).addScaledVector(zdir, 2.5 * k);
      placeBy(LH, qFlat, POSES.flat, site.clone().addScaledVector(n, 0.6).addScaledVector(zdir, 2.5 * k + 4.5), ['index-finger-phalanx-proximal', 'middle-finger-phalanx-proximal']); };
    reset = () => {
      hide(RH); hide(LH); RH.ghost(false); LH.ghost(false); gaugesOff(); swab.visible = false; patch.visible = false; arrow.visible = false; mark.visible = false;
      landmarks.forEach(o => { o.visible = false; });
      syr.group.position.copy(syrRest); syr.group.rotation.set(0, 0.4, 0); syr.setFill(1); gauze.position.copy(gauzeRest); syr.group.visible = true;
    };
    const CAM_ROOM = orbit([-6, 16, 8], 125, 32, 30), CAM_HIP = orbit([site.x + 1, site.y, site.z + 1], 52, 28, 52), CAM_SITE = orbit([site.x, site.y + 2, site.z + 1], 32, 30, 30);
    steps = [
      { cam: CAM_ROOM, dur: 4, play() {}, tags: () => [['Verificar fármaco, dosis y volumen', V(-30, 34, 0)]] },
      { cam: orbit([TR.x, TR.y + 2, TR.z], 46, 40, 50), dur: 5, play() {}, tags: () => [['Jeringa 3 mL · aguja 22 G 38 mm', syrRest.clone().add(V(0, 2, 0))], ['Largo según el sitio y la grasa', syrRest.clone().add(V(4, 8, -2))]] },
      { cam: CAM_ROOM, dur: 4, play() {}, tags: () => [['Decúbito lateral · cadera expuesta', V(0, 32, 0)]] },
      { cam: CAM_HIP, dur: 9, play(u) {
          const k = seg(u, 0.05, 0.3); landmarks.forEach((o, i) => { o.visible = u > 0.3 + i * 0.07; });
          placeBy(RH, qPalm, POSES.flat, T.clone().lerp(site, 0.15).addScaledVector(n, 0.8 + (1 - k) * 8), ['middle-finger-metacarpal']); RH.ghost(0.35);
          mark.visible = u > 0.85;
        },
        tags: u => [u > 0.35 && ['Palma en el trocánter mayor', T.clone().add(V(2, 3, 0))], u > 0.45 && ['Índice: espina ilíaca anterosuperior', ASIS.clone().add(V(0, 3, 2))], u > 0.55 && ['Medio: hacia la cresta ilíaca', CREST.clone().add(V(-2, 3, -2))], u > 0.7 && ['Inyectar en la V', site.clone().add(V(0, 4, 0))]] },
      { cam: CAM_SITE, dur: 5, play(u) { mark.visible = true; swab.visible = u < 0.85; const a = u * Math.PI * 8, r = 0.4 + u * 1.6; swab.position.copy(site).addScaledVector(n, 0.25).add(V(Math.cos(a) * r, 0, Math.sin(a) * r)); placeBy(RH, qDart, POSES.pinch, swab.position.clone().addScaledVector(n, 0.5), PINCH); RH.ghost(0.25); if (u > 0.85) hide(RH); },
        tags: u => [u > 0.2 && ['Antiséptico y dejar secar', site.clone().add(V(0, 4, 0))]] },
      { cam: CAM_SITE, dur: 6, inset: 5, insetBig: true, insetLabel: 'Dentro: la piel y la grasa se corren ~2,5 cm sobre el músculo', play(u) { mark.visible = false; zShift(seg(u, 0.15, 0.7)); LH.ghost(0.3);
          arrow.visible = u > 0.15 && u < 0.8; arrow.position.copy(site).addScaledVector(n, 1.2).addScaledVector(zdir, 1.2); arrow.quaternion.setFromUnitVectors(V(0, 1, 0), zdir); },
        tags: u => [u > 0.3 && ['Desplazar ~2,5 cm y mantener', site.clone().add(V(0, 5, 0))]] },
      { cam: CAM_SITE, dur: 7, inset: 6, insetBig: true, insetLabel: 'Dentro: la aguja cruza la grasa y llega al músculo', play(u) { zShift(1); LH.ghost(0.3); pose(mix(-3.5, 3.6, seg(u, 0.35, 0.55)), 1); RH.ghost(0.3); showAngle(site, zdir.clone().negate(), n, 90, 'intramuscular'); },
        tags: u => [u > 0.55 && ['90°, como dardo', site.clone().add(V(-4, 7, 0))]] },
      { cam: CAM_SITE, dur: 5, inset: 7, insetLabel: 'Dentro: en el ventroglúteo no hay vasos grandes', play(u) { zShift(1); LH.ghost(0.3); pose(3.6, 1); RH.ghost(0.3); },
        tags: () => [['Aspirar solo si la política o el fabricante lo indican', site.clone().add(V(0, 7, 0))]] },
      { cam: CAM_SITE, dur: 8, inset: 8, insetBig: true, insetLabel: 'Dentro: el depósito queda en el músculo', play(u) { zShift(1); LH.ghost(0.3); pose(3.6, 1 - seg(u, 0.1, 0.9)); RH.ghost(0.3); badge.set(site.clone().add(V(-8, 7, 0)), Math.round(seg(u, 0.1, 0.9) * 20) + ' s', '≈ 10 s por mL · 2 mL', '#7dd3fc'); },
        tags: u => [u > 0.2 && ['Lento y constante', site.clone().add(V(3, 6, 2))]] },
      { cam: CAM_SITE, dur: 9, inset: 9, insetBig: true, insetLabel: 'Dentro: al soltar la piel, el trayecto queda en Z y sella el músculo', play(u) {
          const out = seg(u, 0.5, 0.65); pose(mix(3.6, -4, out), 0); RH.ghost(0.3);
          zShift(1 - seg(u, 0.7, 0.9)); LH.ghost(0.3);
          if (u < 0.5) badge.set(site.clone().add(V(-8, 7, 0)), Math.round(seg(u, 0, 0.45) * 10) + ' s', 'esperar con la aguja', '#ffd166');
        },
        tags: u => [u > 0.5 && u < 0.7 && ['Retirar en el mismo ángulo', site.clone().add(V(-3, 7, 0))], u > 0.72 && ['Luego soltar la piel', site.clone().add(V(3, 5, 2))]] },
      { cam: orbit([12, 12, 22], 78, 40, 34), dur: 6, play(u) { patch.visible = false; gauze.position.lerpVectors(gauzeRest, site.clone().addScaledVector(n, 0.25), seg(u, 0, 0.3)); const k = seg(u, 0.35, 0.9); const p = site.clone().lerp(V(24, 16.5, 37.4), k).add(V(0, Math.sin(k * Math.PI) * 10, 0)); aim(syr, nd.len, p, V(0, -1, 0.15)); syr.setFill(0); placeBy(RH, qDart, POSES.pen, syr.group.localToWorld(V(syr.len * 0.62, 0, 0)), PINCH); },
        tags: u => [u < 0.4 && ['Gasa con presión suave', site.clone().add(V(0, 5, 0))], u > 0.5 && ['Sin reencapuchar · cortopunzantes', V(24, 22, 36), 'warn'], u > 0.8 && ['Registrar sitio y hora', V(-20, 32, 0)]] },
    ];
    steps.slice(4).forEach(st => { const f = st.play; st.play = (u, dt, tt) => { landmarks.forEach(o => { o.visible = false; }); f(u, dt, tt); }; });
  }

  // -------------------------------------------------------------------------
  if (route === 'ev') {
    // antebrazo izquierdo sobre la cama, cara dorsal hacia +Y; mano hacia +X
    const arm = capsule(3.6, 26, skin); arm.scale.set(1, 0.85, 1.1); arm.position.set(0, 3.2, 0); group.add(arm);
    const hand = new THREE.Mesh(new THREE.SphereGeometry(1, 32, 20), skin); hand.scale.set(5, 1.8, 4.2); hand.position.set(19, 2.4, 0); hand.castShadow = true; group.add(hand);
    const top = 3.2 + 3.6 * 0.85;
    // catéter con apósito transparente, extensión corta y conector sin aguja
    const hubM = new THREE.MeshPhysicalMaterial({ color: 0xf2d33c, roughness: 0.35 });
    const hubP = V(2, top + 0.45, 0);
    const chub = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.32, 2.2, 18), hubM); chub.rotation.z = Math.PI / 2; chub.position.copy(hubP); group.add(chub);
    const dress = new THREE.Mesh(new THREE.BoxGeometry(6, 0.06, 5), new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: 0.1, transmission: 0.85, transparent: true, opacity: 0.35 })); dress.position.set(1, top + 0.12, 0); group.add(dress);
    const extC = new THREE.CatmullRomCurve3([hubP.clone().add(V(1.1, 0, 0)), V(5, top + 0.9, 1.2), V(8, top + 1.2, 2.8), V(10, top + 1.4, 3.2)]);
    const ext = new THREE.Mesh(new THREE.TubeGeometry(extC, 40, 0.22, 10), new THREE.MeshPhysicalMaterial({ color: 0xf4fbff, roughness: 0.15, transmission: 0.6, transparent: true, opacity: 0.85 })); group.add(ext);
    const C = V(10.9, top + 1.4, 3.2);
    const conn = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.55, 1.8, 20), new THREE.MeshPhysicalMaterial({ color: 0x9fd8ff, roughness: 0.25, transmission: 0.3, clearcoat: 0.6 }));
    conn.rotation.z = Math.PI / 2; conn.position.copy(C); group.add(conn);
    const port = V(11.9, top + 1.4, 3.2);
    const flush = makeSyringe({ len: 7, r: 0.8, liquid: 0xe8f4ff, tipLen: 0.6, label: 'SF 0,9 % 10 mL' }); group.add(flush.group);
    const flush2 = makeSyringe({ len: 7, r: 0.8, liquid: 0xe8f4ff, tipLen: 0.6, label: 'SF 0,9 % 10 mL' }); group.add(flush2.group);
    const med = makeSyringe({ len: 5.5, r: 0.6, liquid: 0xffe08a, tipLen: 0.5, label: 'Fármaco' }); group.add(med.group);
    const blood = new THREE.Mesh(new THREE.CylinderGeometry(0.7, 0.7, 1, 18), new THREE.MeshPhysicalMaterial({ color: 0xa3121f, roughness: 0.2 })); blood.rotation.z = Math.PI / 2; flush.group.add(blood);
    const TR = V(0, 0.1, 30); tray.position.copy(TR); sharps.position.set(26, 0, 32);
    const rest = [TR.clone().add(V(-7, 1.4, -3)), TR.clone().add(V(-7, 1.4, 3)), TR.clone().add(V(6, 1.2, -2))];
    focus = C;
    const dIn = V(-1, 0, 0); // las jeringas entran al conector hacia −X
    const connect = (syr, k) => { // k: 0 lejos, 1 conectada
      const p = port.clone().add(V(2.5 * (1 - k), 0, 0));
      syr.group.quaternion.setFromUnitVectors(V(1, 0, 0), dIn); syr.group.position.copy(p).sub(syr.tip.clone().applyQuaternion(syr.group.quaternion));
    };
    const qPush = orientHand(RH, [-1, -0.2, 0.1], [0, -0.3, 1]);
    const qHold = orientHand(LH, [0.6, -0.6, -0.5], [0, -1, 0]);
    const qSwab = orientHand(RH, [-0.5, -0.8, 0.2], [0.3, 0, 1]);
    const holdConn = () => { placeBy(LH, qHold, POSES.pinch, C.clone().add(V(-0.3, 0.3, 0)), PINCH); };
    const pushOn = syr => { syr.group.updateMatrixWorld(true); placeBy(RH, qPush, POSES.grip, syr.group.localToWorld(V(syr.len * 0.45, 0, 0)), ['thumb-tip', 'middle-finger-tip']); };
    const scrub = u => { swab.visible = true; const a = u * Math.PI * 14; swab.position.copy(C).add(V(0.4, Math.cos(a) * 0.9, Math.sin(a) * 0.9)); placeBy(RH, qSwab, POSES.pinch, swab.position.clone().add(V(0, 0.6, 0)), PINCH); };
    const park = (syr, i) => { syr.group.position.copy(rest[i]); syr.group.quaternion.setFromEuler(new THREE.Euler(0, 0.3, 0)); };
    reset = () => {
      hide(RH); hide(LH); RH.ghost(false); LH.ghost(false); gaugesOff(); swab.visible = false; blood.visible = false;
      park(flush, 0); park(flush2, 1); park(med, 2); flush.setFill(1); flush2.setFill(1); med.setFill(1); flush.group.visible = flush2.group.visible = med.group.visible = true;
      gauze.position.copy(TR.clone().add(V(9, 0.5, 4)));
    };
    const CAM_ROOM = orbit([6, 6, 10], 80, 30, 34), CAM_C = orbit([C.x - 1, C.y + 0.5, C.z], 34, 62, 34), CAM_CW = orbit([C.x - 2, C.y, C.z], 46, 52, 36);
    const clock = (u, a, b, secs, sub) => { const s = Math.round(seg(u, a, b) * secs); badge.set(C.clone().add(V(-7, 3.2, -3)), '⏱ ' + Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'), sub, '#ffd166'); };
    steps = [
      { cam: CAM_ROOM, dur: 5, play() {}, tags: () => [['Velocidad: guía de fármacos o fabricante', V(-6, 16, 0)], ['Compatibilidad y alergias', V(-12, 12, 6)]] },
      { cam: orbit([TR.x, TR.y + 2, TR.z], 44, 38, 50), dur: 6, play() {}, tags: () => [['Fármaco rotulado', rest[2].clone().add(V(0, 2.5, 0))], ['Suero en jeringa prellenada: nunca diluir ahí', rest[0].clone().add(V(0, 3, 0)), 'warn']] },
      { cam: orbit([2, top, 0], 30, 40, 50), dur: 6, inset: 2, insetLabel: 'Dentro: la cánula está en la vena', play(u) { badge2.set(V(2, top + 5, -3), '✓', 'sin dolor · rubor · edema', '#6ee7a8'); }, tags: () => [['Valorar el sitio (RNAO: revisión diaria)', V(2, top + 3, 3)]] },
      { cam: CAM_C, dur: 7, play(u) { holdConn(); LH.ghost(0.3); scrub(u); RH.ghost(0.3); clock(u, 0, 0.75, 5, 'fricción ≥ 5 s'); if (u > 0.8) { swab.visible = false; hide(RH); } },
        tags: u => [u > 0.8 && ['Dejar secar · no soplar', C.clone().add(V(0, 3, 2))]] },
      { cam: CAM_CW, dur: 8, inset: 4, insetBig: true, insetLabel: 'Dentro: aspirar → retorno de sangre; luego lavar sin forzar', play(u) {
          holdConn(); LH.ghost(0.3); connect(flush, seg(u, 0, 0.2)); const asp = seg(u, 0.25, 0.4) * (1 - seg(u, 0.5, 0.6));
          flush.setFill(Math.max(0.05, 1 - seg(u, 0.55, 0.95) * 0.95)); blood.visible = asp > 0.05; blood.scale.y = 0.2 + asp * 1.2; blood.position.x = flush.len - 0.5;
          pushOn(flush); RH.ghost(0.3);
        },
        tags: u => [u > 0.3 && u < 0.55 && ['Retorno de sangre', port.clone().add(V(4, 2.5, 0))], u > 0.6 && ['Lavar lento · nunca forzar', port.clone().add(V(4, 3, 0)), 'warn']] },
      { cam: CAM_C, dur: 6, play(u) { flush.group.visible = u < 0.15; if (u < 0.15) connect(flush, 1 - u / 0.15); holdConn(); LH.ghost(0.3); if (u > 0.15) { scrub((u - 0.15) / 0.85); RH.ghost(0.3); clock(u, 0.15, 0.85, 5, 'otra torunda ≥ 5 s'); } } },
      { cam: CAM_CW, dur: 9, inset: 6, insetBig: true, insetLabel: 'Dentro: el fármaco entra directo a la sangre', play(u) {
          flush.group.visible = false; holdConn(); LH.ghost(0.3); connect(med, seg(u, 0, 0.15)); med.setFill(1 - seg(u, 0.2, 0.95)); pushOn(med); RH.ghost(0.3);
          clock(u, 0.2, 0.95, 120, 'según el fármaco');
        },
        tags: u => [u > 0.25 && ['Mirar al paciente y el sitio', V(-6, top + 6, 0)]] },
      { cam: CAM_CW, dur: 9, inset: 7, insetBig: true, insetLabel: 'Dentro: el lavado arrastra el resto del fármaco a la misma velocidad', play(u) {
          med.group.visible = u < 0.1; holdConn(); LH.ghost(0.3);
          if (u >= 0.1 && u < 0.3) { scrub((u - 0.1) / 0.2); RH.ghost(0.3); } else if (u >= 0.3) { swab.visible = false; connect(flush2, seg(u, 0.3, 0.4)); flush2.setFill(1 - seg(u, 0.45, 0.95) * 0.9); pushOn(flush2); RH.ghost(0.3); }
          if (u >= 0.3) clock(u, 0.45, 0.95, 120, 'misma velocidad');
        },
        tags: u => [u > 0.1 && u < 0.3 && ['Desinfectar otra vez', C.clone().add(V(0, 3, 2))]] },
      { cam: CAM_ROOM, dur: 5, play() { flush.group.visible = med.group.visible = false; flush2.group.visible = false; }, tags: () => [['Observar respuesta y sitio', V(2, top + 4, 0)], ['Registrar dosis, velocidad y lavado', V(-14, 14, 6)]] },
    ];
  }

  // títulos y textos desde los datos
  steps.forEach((s, i) => { Object.assign(s, { t: SRC[i].t, d: SRC[i].d, porque: SRC[i].porque }); const f = s.play; s.play = (u, dt, t) => { gaugesOff(); f(u, dt, t); }; });
  reset();
  return { group, steps, reset, update() {}, focus };
}
