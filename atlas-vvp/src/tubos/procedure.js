// Técnica de toma de sangre venosa con sistema al vacío, escena clínica 1:1 (centímetros) sobre un simulador de brazo.
// Pasos: recomendación conjunta EFLM-COLABIOCLI 2018 (doi 10.1515/cclm-2018-0602).
import * as THREE from 'three';
import { createHand, POSES } from '../shared/hands.js';
import { seg, mix, orientHand, placeBy } from '../shared/procedure.js';
import { makeBed, makeTray, makeGauze, makeSharps, makeBand } from '../shared/props.js';
import { MANNEQUIN_SKIN } from '../shared/mannequin.js';
import { createProtractor, createBadge } from '../shared/gauges.js';
import { makeTube, makeHolder } from './tubes.js';
import { TUBES } from './data.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const orbit = (tgt, dist, az, el) => { const a = az * Math.PI / 180, e = el * Math.PI / 180; return [[tgt[0] + dist * Math.sin(a) * Math.cos(e), tgt[1] + dist * Math.sin(e), tgt[2] + dist * Math.cos(a) * Math.cos(e)], tgt]; };
const capsule = (r, l, m) => { const g = new THREE.CapsuleGeometry(r, l, 12, 40); g.rotateZ(Math.PI / 2); const o = new THREE.Mesh(g, m); o.castShadow = o.receiveShadow = true; return o; };

// Tubos de esta extracción, ya en el orden EFLM: coagulación, bioquímica, hemograma, glucosa.
export const DRAW = ['citrato', 'gel', 'edta', 'fluoruro'];

export async function buildTubosProcedure({ steps: SRC }) {
  const group = new THREE.Group();
  const bed = makeBed({ w: 150, d: 90 }); group.add(bed);
  const skin = MANNEQUIN_SKIN();
  // brazo izquierdo extendido, palma hacia arriba: hombro hacia −X, mano hacia +X; fosa antecubital en x ≈ 0
  const AY = 4, RY = 3.4, RZ = 4;
  const arm = capsule(RZ, 50, skin); arm.scale.set(1, RY / RZ, 1); arm.position.set(-2, AY, 0); group.add(arm);
  const hand = new THREE.Mesh(new THREE.SphereGeometry(1, 32, 20), skin); hand.scale.set(5.5, 1.8, 4.4); hand.position.set(29, 3, 0); hand.castShadow = true; group.add(hand);
  const top = z => AY + RY * Math.sqrt(Math.max(0, 1 - (z / RZ) ** 2));
  // venas superficiales de la fosa antecubital (esquema): cefálica (lateral, +Z), basílica (medial, −Z) y mediana cubital oblicua
  const veinM = new THREE.MeshPhysicalMaterial({ color: 0x5b6fa8, roughness: 0.5, transparent: true, opacity: 0.75 });
  const veinOn = new THREE.MeshPhysicalMaterial({ color: 0x3d6bff, roughness: 0.4, emissive: 0x1d3cff, emissiveIntensity: 0.25 });
  const veinTube = (pts, r, m) => { const c = new THREE.CatmullRomCurve3(pts.map(([x, z]) => V(x, top(z) - 0.12, z))); const o = new THREE.Mesh(new THREE.TubeGeometry(c, 60, r, 10), m); group.add(o); return o; };
  const ceph = veinTube([[-14, 2.6], [-4, 2.5], [4, 2.4], [14, 2.2]], 0.28, veinM);
  const basil = veinTube([[-14, -2.7], [-4, -2.6], [4, -2.5], [14, -2.2]], 0.28, veinM);
  const med = veinTube([[4.5, 2.4], [2, 1.2], [-0.5, -0.4], [-3, -2.5]], 0.32, veinM);
  const SITE = V(0.9, 0, 0.5); SITE.y = top(SITE.z) - 0.05;
  const d = V(-Math.cos(15 * Math.PI / 180), -Math.sin(15 * Math.PI / 180), -0.12).normalize(); // aguja hacia proximal, 15°
  // ligadura a ~7,5 cm proximal al sitio
  const band = makeBand({ ry: RY, rz: RZ, width: 2.5, color: 0x3d7be0 }); band.position.set(SITE.x - 7.5, AY, 0); group.add(band);
  const knot = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.5, 1.6), band.material); knot.position.set(SITE.x - 7.5, AY + RY + 0.3, 0.6); group.add(knot);

  // insumos: gradilla con los tubos, holder, gasa, alcohol, contenedor
  const RK = V(8, 0, 22);
  const rack = new THREE.Mesh(new THREE.BoxGeometry(24, 2.4, 5), new THREE.MeshStandardMaterial({ color: 0xe9eef3, roughness: 0.6 })); rack.position.copy(RK).add(V(0, 1.2, 0)); rack.castShadow = true; group.add(rack);
  const tubes = DRAW.map((id, i) => { const t = makeTube(TUBES.find(x => x.id === id)); group.add(t.group); return t; });
  const rackPos = i => RK.clone().add(V(-7.5 + i * 5, 1.4, 0));
  const tray = makeTray({ w: 22, d: 14 }); tray.position.set(-14, 0.1, 22); group.add(tray);
  const holder = makeHolder(); group.add(holder);
  const sharps = makeSharps(); sharps.position.set(30, 0, 24); group.add(sharps);
  const gauze = makeGauze(); group.add(gauze);
  const swab = makeGauze(); swab.scale.set(0.55, 1.2, 0.55); group.add(swab);
  swab.material = swab.material.clone(); swab.material.color = new THREE.Color(0xfff1c9);
  const patch = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.08, 1.4), new THREE.MeshStandardMaterial({ color: 0xe6c7a8, roughness: 0.8 })); patch.position.copy(SITE).add(V(0, 0.12, 0)); group.add(patch);

  const RH = await createHand('right', { scale: 86 }), LH = await createHand('left', { scale: 86 });
  group.add(RH.root, LH.root);
  const SKINH = 0xd9a07f, GLOVE = 0x8fb6e8;
  const gloves = c => { RH.material.color.set(c); LH.material.color.set(c); };
  const hide = h => { h.root.visible = false; };
  const PINCH = ['thumb-tip', 'index-finger-tip'];
  const qHold = orientHand(RH, [d.x, d.y + 0.2, d.z + 0.3], [0, -1, 0.15]);
  const qPush = orientHand(LH, [-d.x, 0.1, 0.4], [0, -0.4, -1]);
  const qTrac = orientHand(LH, [-0.2, -0.6, -0.75], [0, -1, 0]);
  const qPalp = orientHand(LH, [-0.6, -0.5, -0.6], [0, -1, 0]);
  const qSwab = orientHand(RH, [-0.4, -0.7, -0.6], [0, -1, 0.1]);
  const qPress = orientHand(LH, [-0.3, -0.6, -0.75], [0, -1, 0]);

  const protr = createProtractor(3.2); group.add(protr.group);
  const badge = createBadge(2.4); group.add(badge.sprite);
  const badge2 = createBadge(2.1); group.add(badge2.sprite);
  const gaugesOff = () => { protr.hide(); badge.hide(); badge2.hide(); };

  // estado compartido con la ventana "orden de llenado"
  const state = { fills: [0, 0, 0, 0], cur: -1, inv: [0, 0, 0, 0] };
  const qUp = new THREE.Quaternion();
  const qAlong = new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), d);
  function holderAt(depth) { // depth > 0: cm de aguja dentro de la piel
    holder.quaternion.setFromUnitVectors(V(1, 0, 0), d);
    const tip = SITE.clone().addScaledVector(d, depth);
    holder.position.copy(tip).addScaledVector(d, -5.4); holder.updateMatrixWorld(true);
  }
  const mouthW = () => holder.localToWorld(holder.userData.mouth.clone());
  function tubeIn(i, k) { // k 0: en la boca del holder; 1: tapón perforado
    const t = tubes[i]; t.group.quaternion.copy(qAlong);
    const capEnd = mouthW().addScaledVector(d, 0.2 + 4.3 * k);
    t.group.position.copy(capEnd).addScaledVector(d, -t.L);
  }
  function tubeRack(i) { const t = tubes[i]; t.group.quaternion.copy(qUp); t.group.position.copy(rackPos(i)); }
  function tubeLerp(i, k) { // de la gradilla a la boca del holder
    const t = tubes[i]; tubeIn(i, 0); const p1 = t.group.position.clone(), q1 = t.group.quaternion.clone();
    tubeRack(i); t.group.position.lerp(p1, k); t.group.quaternion.slerp(q1, k);
    if (k > 0.1 && k < 0.95) t.group.position.y += Math.sin(k * Math.PI) * 6;
  }
  function tubeInvert(i, k, at) { // una inversión completa en la mano: 0 → 180° → 0
    const t = tubes[i]; t.group.quaternion.setFromAxisAngle(V(0, 0, 1), Math.sin(k * Math.PI) * Math.PI);
    t.group.position.copy(at).add(V(0, -t.L / 2, 0).applyQuaternion(t.group.quaternion));
  }
  const pushTube = i => { tubes[i].group.updateMatrixWorld(true); placeBy(LH, qPush, POSES.pinch, tubes[i].group.localToWorld(V(0, 0.4, 0)), PINCH); };
  const holdHolder = () => { placeBy(RH, qHold, POSES.grip, holder.localToWorld(V(-3.2, -0.6, 0)), ['thumb-tip', 'index-finger-tip']); };
  const INV_AT = V(SITE.x + 14, SITE.y + 5, -6);

  let tqT = 0; // segundos de ligadura (para el reloj)
  const tq = (on, s, sub) => { band.visible = knot.visible = on; if (on) badge2.set(V(SITE.x - 7.5, AY + RY + 4.2, -4), '⏱ 0:' + String(Math.min(59, Math.round(s))).padStart(2, '0'), sub || 'ligadura ≤ 1 min', s > 50 ? '#ff9b7a' : '#ffd166'); };

  function reset() {
    hide(RH); hide(LH); RH.ghost(false); LH.ghost(false); gloves(GLOVE); gaugesOff();
    band.visible = knot.visible = false; swab.visible = false; patch.visible = false;
    for (const v of [ceph, basil]) v.material = veinM; med.material = veinM;
    tubes.forEach((t, i) => { tubeRack(i); t.setBlood(0); t.group.visible = true; });
    state.fills = [0, 0, 0, 0]; state.cur = -1; state.inv = [0, 0, 0, 0];
    holder.visible = true; holder.quaternion.identity(); holder.position.set(-14, 1.6, 20); holder.userData.shield.rotation.z = 0.9;
    gauze.position.set(-10, 0.6, 24); gauze.visible = true;
  }
  const filled = n => { for (let i = 0; i < 4; i++) { const f = i < n ? 1 : 0; tubes[i].setBlood(f); state.fills[i] = f; } };

  const CAM_ROOM = orbit([4, 6, 8], 92, 30, 36);
  const CAM_ARM = orbit([-2, AY + 2, 0], 44, 28, 46);
  const CAM_SIDE = orbit([SITE.x - 2, SITE.y + 1.5, 0], 30, 8, 14);
  const CAM_DRAW = orbit([SITE.x + 9, SITE.y + 3.5, 0], 34, 26, 24);
  const CAM_OUT = orbit([16, 8, 12], 66, 28, 30);
  const CAM_RACK = orbit([RK.x - 4, 6, RK.z - 2], 46, 20, 34);

  const steps = [
    { cam: CAM_ROOM, dur: 5, play() { gloves(SKINH); },
      tags: () => [['¿Cómo se llama? ¿Fecha de nacimiento?', V(-26, 14, 0)], ['Ayuno 12 h (rutina, 7–9 h)', V(-26, 9, 6)], ['¿Le teme a la punción?', V(-20, 4, 10)]] },
    { cam: CAM_RACK, dur: 6, play() { gloves(SKINH); },
      tags: () => [...tubes.map((t, i) => [(i + 1) + ' · ' + t.T.corto, rackPos(i).clone().add(V(0, t.L + 1.4, 0))]), ['Rotular frente al paciente', RK.clone().add(V(0, 0, 5)), 'ok']] },
    { cam: CAM_ROOM, dur: 5, play(u) {
        gloves(u < 0.55 ? SKINH : GLOVE);
        const w = Math.sin(u * Math.PI * 10) * 1.2;
        placeBy(RH, orientHand(RH, [-0.6, 0.5, -0.6], [0.7, 0.2, -0.6]), POSES.flat, V(4 + w, 20, 28), ['middle-finger-phalanx-proximal']);
        placeBy(LH, orientHand(LH, [0.6, 0.5, -0.6], [-0.7, 0.2, -0.6]), POSES.flat, V(2 - w, 20, 28.6), ['middle-finger-phalanx-proximal']);
      },
      tags: u => [u < 0.55 ? ['Higiene de manos', V(3, 25, 28)] : ['Guantes antes de la ligadura', V(3, 25, 28), 'ok']] },
    { cam: CAM_ARM, dur: 6, play(u) {
        tq(u > 0.35, seg(u, 0.35, 1) * 8);
        band.scale.setScalar(u < 0.35 ? 1.4 - seg(u, 0, 0.35) * 0.4 : 1);
        if (u < 0.4) { placeBy(LH, qPalp, POSES.pinch, V(SITE.x - 7.5, AY + RY + 0.4, 1.5), PINCH); LH.ghost(0.25); }
      },
      tags: u => [u > 0.4 && ['≈ 7,5 cm sobre el sitio', V(SITE.x - 4, AY + RY + 1.5, 3)], u > 0.55 && ['No abrir y cerrar el puño', hand.position.clone().add(V(-2, 3, 0)), 'warn']] },
    { cam: CAM_ARM, dur: 6, play(u) {
        tq(true, 8 + u * 6);
        med.material = u > 0.25 ? veinOn : veinM;
        placeBy(LH, qPalp, POSES.palpate, SITE.clone().add(V(Math.sin(u * 12) * 0.3, 0.15, 0)), ['index-finger-tip', 'middle-finger-tip']); LH.ghost(0.3);
      },
      tags: u => [['Cefálica', V(8, top(2.4) + 0.6, 3.6)], ['Basílica', V(8, top(-2.4) + 0.6, -3.8)], u > 0.25 && ['Mediana cubital: 1.ª elección', SITE.clone().add(V(1, 1.6, 1)), 'ok']] },
    { cam: CAM_ARM, dur: 6, play(u) {
        tq(true, 14 + u * 6); med.material = veinOn;
        swab.visible = u > 0.05 && u < 0.6;
        swab.position.copy(SITE).add(V(mix(2.5, -2.5, seg(u, 0.1, 0.5)), 0.3, 0));
        if (swab.visible) { placeBy(RH, qSwab, POSES.pinch, swab.position.clone().add(V(0, 0.4, 0)), PINCH); RH.ghost(0.3); }
      },
      tags: u => [u > 0.2 && ['Alcohol 70 %: una pasada', SITE.clone().add(V(0, 2, 2))], u > 0.65 && ['Dejar secar · no tocar', SITE.clone().add(V(0, 2.4, -2)), 'ok']] },
    { cam: CAM_SIDE, dur: 8, inset: 6, insetLabel: 'Orden de llenado de esta toma', play(u) {
        tq(true, 20 + u * 8); med.material = veinOn;
        const depth = mix(-4, 0.7, seg(u, 0.3, 0.7));
        holderAt(depth); holdHolder(); RH.ghost(0.3);
        placeBy(LH, qTrac, POSES.palpate, SITE.clone().add(V(4.2, 0.2, 0)), ['index-finger-tip', 'thumb-tip']); LH.ghost(0.25);
        protr.group.position.copy(SITE).add(V(0, 0.05, 0.1)); protr.group.rotation.set(0, 0, 0); protr.set(15, '5–30°');
      },
      tags: u => [u > 0.15 && ['Bisel hacia arriba', holder.localToWorld(V(5.2, 0.9, 0))], u > 0.2 && ['Traccionar la piel', SITE.clone().add(V(5, 2.2, 0))], u > 0.72 && ['≥ 0,5 cm dentro de la vena', SITE.clone().add(V(-3, 2.8, 0)), 'ok']] },
    { cam: CAM_DRAW, dur: 8, inset: 7, insetBig: true, insetLabel: 'Orden de llenado: 1 · citrato', play(u) {
        holderAt(0.7); holdHolder(); RH.ghost(0.3);
        const k = seg(u, 0, 0.3); tubeLerp(0, Math.min(1, k * 1.25)); if (k > 0.8) tubeIn(0, seg(u, 0.24, 0.32));
        pushTube(0); LH.ghost(0.3);
        const f = seg(u, 0.34, 0.8); tubes[0].setBlood(f); state.fills[0] = f; state.cur = 0;
        tq(u < 0.4, 28 + u * 6);
        if (u >= 0.4) badge2.set(V(SITE.x - 7.5, AY + RY + 4.2, -4), '✓', 'ligadura suelta al fluir', '#6ee7a8');
      },
      tags: u => [u > 0.34 && u < 0.5 && ['Fluye sangre: soltar la ligadura', V(SITE.x - 7.5, AY + RY + 1.5, 3), 'warn'], u > 0.5 && ['Llena hasta que el vacío se agota', mouthW().add(V(-3, 3, 0))]] },
    { cam: CAM_DRAW, dur: 18, inset: 8, insetBig: true, insetLabel: 'Cada tubo: llenar hasta la marca · 1 inversión al sacarlo', play(u) {
        holderAt(0.7); holdHolder(); RH.ghost(0.3); filled(1);
        // 4 fases: sacar e invertir el anterior, luego meter y llenar el siguiente
        const ph = Math.min(3, Math.floor(u * 4)), k = (u * 4) - ph;
        for (let i = 0; i < 4; i++) { if (i < ph) { tubeRack(i); tubes[i].setBlood(1); state.fills[i] = 1; state.inv[i] = 1; } }
        const prev = ph, next = ph + 1;
        if (k < 0.4) { // invertir el tubo recién llenado
          tubeInvert(prev, seg(k, 0.05, 0.35), INV_AT); tubes[prev].setBlood(1); state.inv[prev] = k > 0.35 ? 1 : 0;
          tubes[prev].group.updateMatrixWorld(true); placeBy(LH, qPush, POSES.grip, tubes[prev].group.localToWorld(V(0, tubes[prev].L * 0.5, 0)), PINCH); LH.ghost(0.25);
          badge.set(INV_AT.clone().add(V(-6, 2, 4)), '1×', 'inversión suave', '#7dd3fc');
          if (next < 4) tubeRack(next);
        } else if (next < 4) {
          if (k < 0.55) { tubeRack(prev); tubeLerp(next, seg(k, 0.4, 0.55)); }
          else { tubeRack(prev); tubeIn(next, seg(k, 0.55, 0.62)); }
          const f = seg(k, 0.62, 0.95); tubes[next].setBlood(f); state.fills[next] = f; state.cur = next;
          pushTube(next); LH.ghost(0.25);
        } else { tubeRack(prev); hide(LH); }
      },
      tags: u => { const ph = Math.min(3, Math.floor(u * 4)), k = u * 4 - ph; const nx = ph + 1; return [k >= 0.4 && nx < 4 && [(nx + 1) + ' · ' + tubes[nx].T.corto, mouthW().add(V(-4, 3.5, 0))], ['Misma mano en el holder', holder.localToWorld(V(-3, 2.5, 0)), 'ok']]; } },
    { cam: CAM_OUT, dur: 7, play(u) {
        filled(4); tubes.forEach((_, i) => tubeRack(i)); state.inv = [1, 1, 1, 1];
        const out = seg(u, 0.15, 0.4);
        holderAt(mix(0.7, -6, out)); holdHolder(); RH.ghost(0.3);
        gauze.position.copy(SITE).add(V(0, 0.35, 0)); placeBy(LH, qPress, POSES.flat, SITE.clone().add(V(0, 0.7, 0)), ['index-finger-tip', 'middle-finger-tip']); LH.ghost(0.25);
        holder.userData.shield.rotation.z = 0.9 * (1 - seg(u, 0.45, 0.6));
        if (u > 0.65) { const k = seg(u, 0.65, 0.95); holder.position.lerp(sharps.position.clone().add(V(0, 17, 1.4)), k); holder.updateMatrixWorld(true); holdHolder(); }
      },
      tags: u => [u < 0.15 && ['Primero sacar el último tubo', SITE.clone().add(V(-6, 4, 0))], u > 0.45 && u < 0.7 && ['Activar la seguridad', holder.localToWorld(V(2, 2, 0)), 'ok'], u > 0.7 && ['Contenedor al alcance de la mano', sharps.position.clone().add(V(0, 20, 0))]] },
    { cam: CAM_ARM, dur: 6, play(u) {
        filled(4); tubes.forEach((_, i) => tubeRack(i)); holder.visible = false; state.inv = [1, 1, 1, 1];
        gauze.position.copy(SITE).add(V(0, 0.35, 0)); gauze.visible = u < 0.75;
        if (u < 0.75) { placeBy(LH, qPress, POSES.flat, SITE.clone().add(V(0, 0.7, 0)), ['index-finger-tip', 'middle-finger-tip']); LH.ghost(0.25); }
        patch.visible = u > 0.8;
        badge.set(SITE.clone().add(V(-5, 5, -3)), '≈ 2 min', 'hasta 10 si anticoagulado', '#ffd166');
      },
      tags: u => [['Brazo extendido: no doblar', V(-14, AY + RY + 2, 0), 'warn'], u > 0.8 && ['Parche cuando ya no sangra', SITE.clone().add(V(0, 2, 2)), 'ok']] },
    { cam: CAM_RACK, dur: 8, inset: 11, insetLabel: 'Mezcla total: 5 inversiones (1 + 4)', play(u) {
        filled(4); holder.visible = false; patch.visible = true; gauze.visible = false;
        const n = Math.min(4, Math.floor(u * 5));
        for (let i = 0; i < 4; i++) {
          const k = (u * 5) % 1, a = n < 4 && u < 0.8 ? Math.sin(seg(k, 0.1, 0.9) * Math.PI) * Math.PI : 0;
          const t = tubes[i]; t.group.quaternion.setFromAxisAngle(V(0, 0, 1), a);
          const c = rackPos(i).add(V(0, t.L / 2 + 6 * seg(u, 0, 0.08) * (1 - seg(u, 0.85, 0.95)), 0));
          t.group.position.copy(c).add(V(0, -t.L / 2, 0).applyQuaternion(t.group.quaternion));
          state.inv[i] = 1 + n;
        }
        badge.set(RK.clone().add(V(-14, 12, 0)), (1 + n) + ' / 5', 'inversiones', n >= 4 ? '#6ee7a8' : '#7dd3fc');
        if (u > 0.9) { hide(RH); hide(LH); }
      },
      tags: u => [u > 0.85 && ['De pie hasta procesar · enviar', RK.clone().add(V(0, 0, 5)), 'ok'], ['Suave: agitar produce hemólisis', RK.clone().add(V(-4, 13, -6)), 'warn']] },
  ];
  steps.forEach((s, i) => { Object.assign(s, { t: SRC[i].t, d: SRC[i].d, porque: SRC[i].porque }); const f = s.play; s.play = (u, dt, t) => { gaugesOff(); if (!s.keepHands) { hide(RH); hide(LH); RH.ghost(false); LH.ghost(false); } f(u, dt, t); }; });
  reset();
  return { group, steps, reset, update() {}, state, tubes };
}
