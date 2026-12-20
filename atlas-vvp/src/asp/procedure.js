// Aspiración de secreciones por TET, sistema abierto, a cuatro manos: escena clínica 1:1 (cm).
// Operador A (guantes estériles) maneja solo la sonda; operador B (guantes de procedimiento) maneja
// el circuito, el ventilador, el vacío y el monitor. Pasos: AARC 2022 (doi:10.4187/respcare.09548).
import * as THREE from 'three';
import { createHand, POSES } from '../shared/hands.js';
import { seg, mix, orientHand, placeBy } from '../shared/procedure.js';
import { makeBed, makeTray, labelTexture } from '../shared/props.js';
import { buildMannequin } from '../shared/mannequin.js';
import { SUPPLIES, TECH, FUENTE } from './data.js';

export const V = (x, y, z) => new THREE.Vector3(x, y, z);
const STERILE = 0xeadcc2, NITRILE = 0x3f6fd1, BARE = 0xd9a07f;

export function flexTube(r, mat, radial = 10) {
  const mesh = new THREE.Mesh(new THREE.BufferGeometry(), mat); mesh.castShadow = true;
  let curve = null, key = '';
  return {
    mesh,
    set(pts) {
      const k = pts.map(p => p.x.toFixed(2) + p.y.toFixed(2) + p.z.toFixed(2)).join();
      if (k === key) return curve; key = k;
      curve = new THREE.CatmullRomCurve3(pts, false, 'centripetal');
      mesh.geometry.dispose();
      mesh.geometry = new THREE.TubeGeometry(curve, Math.max(40, pts.length * 16), r, radial, false);
      return curve;
    },
    get curve() { return curve; },
  };
}

function canvasTex(w, h) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  return { c, x: c.getContext('2d'), t };
}

// Pantalla de un equipo: dibuja con `draw(ctx, w, h, data, time)` cuando cambia `data`.
export function screen(w, h, pxW, pxH, draw) {
  const T = canvasTex(pxW, pxH);
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: T.t, toneMapped: false }));
  let last = '';
  return { mesh: m, update(data, time, live = false) { const k = JSON.stringify(data) + (live ? Math.floor(time * 12) : ''); if (k === last) return; last = k; draw(T.x, pxW, pxH, data, time); T.t.needsUpdate = true; } };
}

export function box(w, h, d, color, rough = 0.5, metal = 0.1) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), new THREE.MeshPhysicalMaterial({ color, roughness: rough, metalness: metal, clearcoat: 0.3 }));
  m.castShadow = true; m.receiveShadow = true; return m;
}
export function pack(w, d, lines, color = 0xf4f7fb) {
  const g = new THREE.Group();
  const b = box(w, 0.5, d, color, 0.6, 0); g.add(b);
  const lab = new THREE.Mesh(new THREE.PlaneGeometry(w * 0.86, d * 0.6), new THREE.MeshStandardMaterial({ map: labelTexture(lines), roughness: 0.7 }));
  lab.rotation.x = -Math.PI / 2; lab.position.y = 0.27; g.add(lab);
  return g;
}

// Monitor multiparámetro
export function drawMonitor(x, W, H, d, t) {
  x.fillStyle = '#05080f'; x.fillRect(0, 0, W, H);
  const wave = (y0, col, amp, f, kind) => {
    x.strokeStyle = col; x.lineWidth = 3; x.beginPath();
    for (let i = 0; i < W * 0.66; i += 2) {
      const ph = (i / (W * 0.66)) * 4 + t * 1.6;
      let v;
      if (kind === 'ecg') { const p = ph % 1; v = p < 0.04 ? -p * 25 : p < 0.08 ? (p - 0.04) * 60 - 1 : p < 0.12 ? 1.4 - (p - 0.08) * 40 : Math.sin(p * 6) * 0.05 + (p > 0.3 && p < 0.42 ? Math.sin((p - 0.3) / 0.12 * Math.PI) * 0.25 : 0); }
      else { const p = ph % 1; v = Math.sin(p * Math.PI) ** 2 * (p < 0.5 ? 1 : 0.8); }
      const y = y0 - v * amp;
      i ? x.lineTo(20 + i, y) : x.moveTo(20 + i, y);
    }
    x.stroke();
  };
  wave(H * 0.3, '#22c55e', 40, 1, 'ecg');
  wave(H * 0.72, '#38bdf8', 34, 1, 'pleth');
  x.textAlign = 'right';
  x.fillStyle = '#22c55e'; x.font = 'bold 26px system-ui'; x.fillText('FC', W - 20, 40);
  x.font = 'bold 84px system-ui'; x.fillText(String(Math.round(d.hr)), W - 20, 120);
  x.fillStyle = '#38bdf8'; x.font = 'bold 26px system-ui'; x.fillText('SpO₂ %', W - 20, H * 0.55);
  x.font = 'bold 84px system-ui'; x.fillStyle = d.spo2 < 92 ? '#f87171' : '#38bdf8'; x.fillText(String(Math.round(d.spo2)), W - 20, H * 0.55 + 82);
}
// Ventilador mecánico (esquemático)
function drawVent(x, W, H, d, t) {
  x.fillStyle = '#0b1220'; x.fillRect(0, 0, W, H);
  x.fillStyle = '#94a3b8'; x.font = 'bold 22px system-ui'; x.textAlign = 'left';
  x.fillText('VC-AC', 18, 32);
  x.fillStyle = d.off ? '#f87171' : '#22c55e'; x.fillText(d.off ? 'CIRCUITO ABIERTO' : 'Ventilando', 120, 32);
  // curva de flujo: en sierra si hay secreciones
  x.strokeStyle = '#facc15'; x.lineWidth = 3; x.beginPath();
  const y0 = H * 0.55;
  for (let i = 0; i < W * 0.62; i += 2) {
    const ph = ((i / (W * 0.62)) * 3 + t * 0.5) % 1;
    let v = d.off ? 0 : ph < 0.33 ? 1 : ph < 0.4 ? -1.6 + (ph - 0.33) * 6 : -1.2 * Math.exp(-(ph - 0.4) * 7);
    if (d.saw && !d.off && ph > 0.33) v += Math.sin(ph * 140) * 0.22;
    const y = y0 - v * 42;
    i ? x.lineTo(18 + i, y) : x.moveTo(18 + i, y);
  }
  x.stroke();
  x.fillStyle = '#64748b'; x.font = '18px system-ui'; x.fillText('Flujo', 18, H - 18);
  // FiO2
  x.textAlign = 'right';
  x.fillStyle = d.fio2 >= 100 ? '#fbbf24' : '#e2e8f0'; x.font = 'bold 24px system-ui'; x.fillText('FiO₂ %', W - 18, 74);
  x.font = 'bold 76px system-ui'; x.fillText(String(Math.round(d.fio2)), W - 18, 148);
  if (d.o2) { x.fillStyle = '#fbbf24'; x.font = 'bold 20px system-ui'; x.fillText('O₂ 100 % activo', W - 18, 182); }
  x.fillStyle = '#e2e8f0'; x.font = 'bold 22px system-ui'; x.fillText('PEEP 5', W - 18, H - 22);
}
// Manómetro del regulador de vacío: 0 a −300 mmHg, zona roja más allá de −200 (adulto, AARC 2022)
export function gaugeTexture(redFrom = -200, greenA = -80, greenB = -150) {
  const T = canvasTex(256, 256), x = T.x, W = 256, c = W / 2;
  x.fillStyle = '#f8fafc'; x.beginPath(); x.arc(c, c, 124, 0, Math.PI * 2); x.fill();
  x.lineWidth = 6; x.strokeStyle = '#334155'; x.stroke();
  const ang = v => Math.PI * 0.75 + (-v / 300) * Math.PI * 1.5;
  x.lineWidth = 14; x.strokeStyle = '#ef4444'; x.beginPath(); x.arc(c, c, 100, ang(redFrom), ang(-300)); x.stroke();
  x.strokeStyle = '#22c55e'; x.beginPath(); x.arc(c, c, 100, ang(greenA), ang(greenB)); x.stroke();
  x.fillStyle = '#0f172a'; x.font = 'bold 20px system-ui'; x.textAlign = 'center'; x.textBaseline = 'middle';
  for (let v = 0; v >= -300; v -= 50) {
    const a = ang(v); x.lineWidth = 3; x.strokeStyle = '#0f172a';
    x.beginPath(); x.moveTo(c + Math.cos(a) * 88, c + Math.sin(a) * 88); x.lineTo(c + Math.cos(a) * 112, c + Math.sin(a) * 112); x.stroke();
    x.fillText(String(v), c + Math.cos(a) * 68, c + Math.sin(a) * 68);
  }
  x.font = 'bold 18px system-ui'; x.fillText('mmHg', c, c + 62);
  T.t.needsUpdate = true;
  return { tex: T.t, ang };
}

// ---------------------------------------------------------------------------
export async function buildAspProcedure({ kind = 'tecnica', ett = 8.0, fr = 12 } = {}) {
  const group = new THREE.Group();
  // sala: piso, pared con red de gases
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(600, 600), new THREE.MeshStandardMaterial({ color: 0x8b98a6, roughness: 0.9 }));
  floor.rotation.x = -Math.PI / 2; floor.position.y = -62; floor.receiveShadow = true; group.add(floor);
  const wall = new THREE.Mesh(new THREE.PlaneGeometry(600, 300), new THREE.MeshStandardMaterial({ color: 0xc9d6e0, roughness: 0.95 }));
  wall.position.set(0, 80, -118); wall.receiveShadow = true; group.add(wall);
  const rail = box(220, 16, 4, 0xe2e8f0, 0.5, 0.2); rail.position.set(0, 72, -116); group.add(rail);

  // cama con respaldo a 30°
  const bed = makeBed({ w: 90, d: 200 }); group.add(bed);
  const frame = box(96, 50, 206, 0x9aa8b6, 0.6, 0.4); frame.position.set(0, -31, 0); group.add(frame);
  const back = box(80, 4, 84, 0xdfe6ec, 0.85, 0); back.rotation.x = Math.PI / 6; back.position.set(0, 16, -60); group.add(back);
  const pillow = new THREE.Mesh(new THREE.CapsuleGeometry(6, 28, 8, 24), new THREE.MeshStandardMaterial({ color: 0xf6f8fb, roughness: 0.95 }));
  pillow.rotation.z = Math.PI / 2; pillow.rotation.x = Math.PI / 6; pillow.scale.set(1, 1, 0.6); pillow.position.set(0, 30, -82); pillow.receiveShadow = true; group.add(pillow);
  const sheet = box(84, 3, 110, 0x9fc3dc, 0.95, 0); sheet.position.set(0, 4, 40); group.add(sheet);

  // paciente intubado, cabecera a 30° (rotación de −60° desde sentado)
  const M = buildMannequin({ mouthOpen: 0.7, gown: 0x8fb3c9 });
  M.root.position.set(0, 34, -66); M.root.rotation.x = -Math.PI / 3;
  group.add(M.root);
  group.updateMatrixWorld(true);
  const H = p => M.head.localToWorld(p.clone());
  const RT = p => M.root.localToWorld(p.clone());
  const mouth = H(M.P.mouth).add(V(0, 0.3, 0));
  const N = V(0, 0, 1).transformDirection(M.head.matrixWorld).normalize(); // hacia donde mira la cara
  const chest = RT(V(-5, -28, 9));

  // TET y conector
  const ettR = (ett + 2.7) / 20; // radio externo en cm
  const pvc = new THREE.MeshPhysicalMaterial({ color: 0xf4fbff, roughness: 0.08, transmission: 0.8, thickness: 0.4, transparent: true, opacity: 0.75 });
  const ettOut = new THREE.Mesh(new THREE.CylinderGeometry(ettR, ettR, 7, 24), pvc);
  ettOut.position.copy(mouth).addScaledVector(N, 2.5); ettOut.quaternion.setFromUnitVectors(V(0, 1, 0), N); ettOut.castShadow = true; group.add(ettOut);
  const rl = new THREE.Mesh(new THREE.BoxGeometry(0.12, 7, 0.12), new THREE.MeshStandardMaterial({ color: 0x2563eb })); rl.position.copy(ettOut.position).add(V(ettR, 0, 0)); rl.quaternion.copy(ettOut.quaternion); group.add(rl);
  const C0 = mouth.clone().addScaledVector(N, 6); // base del conector 15 mm
  const conn = new THREE.Mesh(new THREE.CylinderGeometry(0.75, 0.62, 2.4, 24), new THREE.MeshPhysicalMaterial({ color: 0xf8fafc, roughness: 0.3, clearcoat: 0.6 }));
  conn.position.copy(C0).addScaledVector(N, 1.2); conn.quaternion.copy(ettOut.quaternion); group.add(conn);
  const C = C0.clone().addScaledVector(N, 2.4); // boca del conector
  // fijación del tubo (cinta sobre el labio)
  const tie = new THREE.Mesh(new THREE.TorusGeometry(ettR + 0.15, 0.22, 8, 24), new THREE.MeshStandardMaterial({ color: 0xf4efe6, roughness: 0.9 }));
  tie.position.copy(mouth).addScaledVector(N, 1.4); tie.quaternion.setFromUnitVectors(V(0, 0, 1), N); group.add(tie);
  const tieBand = new THREE.Mesh(new THREE.BoxGeometry(15, 0.15, 1.1), tie.material); tieBand.position.copy(H(V(0, -4.4, 7.4))); tieBand.quaternion.copy(M.head.getWorldQuaternion(new THREE.Quaternion())); group.add(tieBand);
  // balón piloto
  const pilot = flexTube(0.08, new THREE.MeshStandardMaterial({ color: 0xf1f5f9 }));
  pilot.set([mouth.clone().addScaledVector(N, 1.2), mouth.clone().add(V(4, 1, 2)), mouth.clone().add(V(7, -2, 3)), mouth.clone().add(V(8, -4, 3.2))]);
  group.add(pilot.mesh);
  const pilotB = new THREE.Mesh(new THREE.SphereGeometry(0.8, 16, 12), pvc); pilotB.scale.set(1, 1.5, 0.6); pilotB.position.copy(mouth).add(V(8, -5, 3.2)); group.add(pilotB);

  // circuito del ventilador: pieza en Y + ramas inspiratoria y espiratoria
  const VENT = V(70, 40, -70);
  const vent = new THREE.Group(); vent.position.copy(VENT); vent.rotation.y = -0.55; group.add(vent);
  const vBody = box(30, 34, 22, 0xe8edf2, 0.45, 0.15); vent.add(vBody);
  const vScreen = screen(26, 17, 512, 336, drawVent); vScreen.mesh.position.set(0, 5, 11.05); vent.add(vScreen.mesh);
  const vBtn = box(5, 2.4, 1, 0xfbbf24, 0.4, 0); vBtn.position.set(8, -9.5, 11.2); vent.add(vBtn);
  const vBtnLab = new THREE.Mesh(new THREE.PlaneGeometry(7, 1.6), new THREE.MeshBasicMaterial({ map: labelTexture(['O₂ 100 %']), toneMapped: false })); vBtnLab.position.set(8, -12.3, 11.06); vent.add(vBtnLab);
  const vStand = box(4, 60, 4, 0x64748b, 0.4, 0.6); vStand.position.set(0, -47, 0); vent.add(vStand);
  const port = (dx) => vent.localToWorld(V(dx, -13, 11.5));
  group.updateMatrixWorld(true);
  const corr = new THREE.MeshPhysicalMaterial({ color: 0x9ec9ec, roughness: 0.25, transmission: 0.5, thickness: 0.5, transparent: true, opacity: 0.85 });
  const insp = flexTube(1.0, corr, 12), exp = flexTube(1.0, corr, 12);
  group.add(insp.mesh, exp.mesh);
  const yPiece = new THREE.Group();
  const yBody = new THREE.Mesh(new THREE.CylinderGeometry(0.85, 0.75, 3, 20), new THREE.MeshPhysicalMaterial({ color: 0xdbeafe, roughness: 0.3, clearcoat: 0.6 }));
  yBody.position.y = 1.5; yPiece.add(yBody);
  for (const s of [-1, 1]) { const arm = new THREE.Mesh(new THREE.CylinderGeometry(1.0, 1.0, 4, 20), yBody.material); arm.position.set(s * 1.6, 4, 0); arm.rotation.z = -s * 0.6; yPiece.add(arm); }
  group.add(yPiece);
  const yHome = C.clone();
  function placeY(p) {
    yPiece.position.copy(p); yPiece.quaternion.setFromUnitVectors(V(0, 1, 0), N);
    yPiece.updateMatrixWorld(true);
    const a = yPiece.localToWorld(V(-2.9, 5.6, 0)), b = yPiece.localToWorld(V(2.9, 5.6, 0));
    const up = p.clone().addScaledVector(N, 14);
    insp.set([a, a.clone().addScaledVector(N, 4).add(V(2, 2, 0)), up.clone().add(V(14, 6, -4)), port(-6).add(V(-10, 6, 4)), port(-6)]);
    exp.set([b, b.clone().addScaledVector(N, 4).add(V(4, 0, 2)), up.clone().add(V(18, 0, 4)), port(6).add(V(-8, -2, 8)), port(6)]);
  }

  // monitor sobre la cabecera
  const mon = new THREE.Group(); mon.position.set(-18, 98, -108); group.add(mon);
  const mBody = box(36, 25, 6, 0x1f2937, 0.4, 0.2); mon.add(mBody);
  const mScreen = screen(32, 21, 512, 336, drawMonitor); mScreen.mesh.position.z = 3.05; mon.add(mScreen.mesh);
  const mArm = box(3, 3, 8, 0x475569, 0.4, 0.5); mArm.position.set(0, 0, -6); mon.add(mArm);
  // sensor de oximetría (en un dedo no se ve: se indica en el pecho el cable de ECG)
  // red de vacío: regulador + manómetro + frasco
  const REG = V(-34, 76, -112);
  const reg = box(10, 12, 6, 0xe5e7eb, 0.4, 0.3); reg.position.copy(REG); group.add(reg);
  const g = gaugeTexture();
  const dial = new THREE.Mesh(new THREE.CircleGeometry(4.6, 48), new THREE.MeshBasicMaterial({ map: g.tex, toneMapped: false }));
  dial.position.copy(REG).add(V(0, 1, 3.05)); group.add(dial);
  const needle = new THREE.Mesh(new THREE.BoxGeometry(3.6, 0.22, 0.1), new THREE.MeshBasicMaterial({ color: 0x111827 }));
  needle.geometry.translate(1.8, 0, 0); needle.position.copy(dial.position).add(V(0, 0, 0.12)); group.add(needle);
  const knob = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 1.1, 1.4, 20), new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.5 }));
  knob.rotation.x = Math.PI / 2; knob.position.copy(REG).add(V(0, -4.4, 3.6)); group.add(knob);
  const setNeedle = v => { needle.rotation.z = -g.ang(v); };
  const CAN = V(-34, 50, -110);
  const canGlass = new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: 0.05, transmission: 0.9, thickness: 0.5, transparent: true, opacity: 0.45, depthWrite: false });
  const can = new THREE.Mesh(new THREE.CylinderGeometry(5.5, 5.5, 18, 32, 1, true), canGlass); can.position.copy(CAN); group.add(can);
  const canLid = new THREE.Mesh(new THREE.CylinderGeometry(5.9, 5.9, 1.6, 32), new THREE.MeshStandardMaterial({ color: 0x2563eb, roughness: 0.4 })); canLid.position.copy(CAN).add(V(0, 9.6, 0)); group.add(canLid);
  const canLiq = new THREE.Mesh(new THREE.CylinderGeometry(5.3, 5.3, 1, 32), new THREE.MeshPhysicalMaterial({ color: 0xd9c36a, roughness: 0.2, transmission: 0.3, thickness: 2 }));
  group.add(canLiq);
  const setLevel = h => { canLiq.scale.y = h; canLiq.position.copy(CAN).add(V(0, -9 + h / 2, 0)); };
  const regTube = flexTube(0.45, new THREE.MeshPhysicalMaterial({ color: 0xeef6ff, roughness: 0.2, transmission: 0.5, thickness: 0.4 }));
  regTube.set([REG.clone().add(V(0, -6, 1)), REG.clone().add(V(3, -12, 4)), CAN.clone().add(V(3, 13, 2)), CAN.clone().add(V(2, 10.4, 0))]);
  group.add(regTube.mesh);
  const suctTube = flexTube(0.42, regTube.mesh.material); group.add(suctTube.mesh);
  const LID_OUT = CAN.clone().add(V(-2, 10.4, 1));

  // mesa auxiliar al lado derecho del paciente (−X)
  const TBL = V(-66, 8, -34);
  const tbl = box(36, 2, 46, 0xd1d9e0, 0.5, 0.3); tbl.position.copy(TBL).add(V(0, -1, 0)); group.add(tbl);
  const tblLeg = box(3, 68, 3, 0x94a3b8, 0.4, 0.6); tblLeg.position.copy(TBL).add(V(0, -36, 0)); group.add(tblLeg);
  const tray = makeTray({ w: 30, d: 38 }); tray.position.copy(TBL); group.add(tray);
  const cathPack = pack(8, 26, ['Sonda aspiración', `${fr} Fr · estéril`]); cathPack.position.copy(TBL).add(V(-8, 0.6, -2)); group.add(cathPack);
  const glovePack = pack(12, 16, ['Guantes', 'estériles']); glovePack.position.copy(TBL).add(V(6, 0.6, -8)); glovePack.rotation.y = 0.1; group.add(glovePack);
  const water = new THREE.Group();
  const wBody = new THREE.Mesh(new THREE.CylinderGeometry(3, 3, 9, 28), new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: 0.1, transmission: 0.8, thickness: 1, transparent: true, opacity: 0.7 }));
  wBody.position.y = 4.5; water.add(wBody);
  const wLab = new THREE.Mesh(new THREE.CylinderGeometry(3.02, 3.02, 4, 28, 1, true), new THREE.MeshStandardMaterial({ map: labelTexture(['Agua', 'estéril']), roughness: 0.6 })); wLab.position.y = 4.5; water.add(wLab);
  water.position.copy(TBL).add(V(7, 0.3, 10)); group.add(water);
  const WATER_MOUTH = water.position.clone().add(V(0, 9.2, 0));
  // bolsa de reanimación con reservorio
  const bag = new THREE.Group();
  const bagB = new THREE.Mesh(new THREE.SphereGeometry(5, 24, 16), new THREE.MeshPhysicalMaterial({ color: 0x9fe3c7, roughness: 0.3, transmission: 0.4, thickness: 1 })); bagB.scale.set(1.9, 1, 1); bag.add(bagB);
  const resv = new THREE.Mesh(new THREE.SphereGeometry(4, 20, 14), new THREE.MeshPhysicalMaterial({ color: 0x86efac, roughness: 0.5, transparent: true, opacity: 0.8 })); resv.scale.set(1.6, 1, 1); resv.position.x = -14; bag.add(resv);
  bag.position.set(34, 22, -64); bag.rotation.set(0, 0.6, Math.PI / 6); group.add(bag);
  // fonendoscopio
  const steth = new THREE.Group();
  const chestPiece = new THREE.Mesh(new THREE.CylinderGeometry(2, 2, 0.8, 28), new THREE.MeshStandardMaterial({ color: 0xcbd5e1, metalness: 0.8, roughness: 0.25 })); steth.add(chestPiece);
  group.add(steth);
  const stethTube = flexTube(0.3, new THREE.MeshStandardMaterial({ color: 0x1f2937, roughness: 0.5 })); group.add(stethTube.mesh);
  const STETH_REST = V(-30, 6, 6);

  // sonda de aspiración: válvula + cuerpo
  const cr = fr / 60; // radio externo (cm)
  const cathMat = new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: 0.15, transmission: 0.55, thickness: 0.3, transparent: true, opacity: 0.92 });
  const cath = flexTube(Math.max(cr, 0.18), cathMat, 8); group.add(cath.mesh);
  const valve = new THREE.Group();
  const vb = new THREE.Mesh(new THREE.CylinderGeometry(0.75, 0.55, 3.4, 20), new THREE.MeshPhysicalMaterial({ color: 0x22c55e, roughness: 0.35, clearcoat: 0.5 }));
  valve.add(vb);
  const vHole = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 0.2, 16), new THREE.MeshBasicMaterial({ color: 0x0b1220 })); vHole.rotation.x = Math.PI / 2; vHole.position.set(0, 0.3, 0.72); valve.add(vHole);
  group.add(valve);
  const secr = new THREE.Mesh(new THREE.SphereGeometry(0.35, 10, 8), new THREE.MeshPhysicalMaterial({ color: 0xe6d27a, roughness: 0.25, clearcoat: 0.9 }));
  const secrs = Array.from({ length: 6 }, () => { const m = secr.clone(); group.add(m); return m; });

  // manos: A (estéril) y B (asistente)
  const AR = await createHand('right', { scale: 86 }), AL = await createHand('left', { scale: 86 });
  const BR = await createHand('right', { scale: 86 }), BL = await createHand('left', { scale: 86 });
  group.add(AR.root, AL.root, BR.root, BL.root);
  const gloveA = c => { AR.material.color.set(c); AL.material.color.set(c); };
  BR.material.color.set(NITRILE); BL.material.color.set(NITRILE);
  const hide = (...hs) => hs.forEach(h => { h.root.visible = false; });
  const PINCH = ['thumb-tip', 'index-finger-tip'];
  const MID = ['middle-finger-phalanx-proximal'];
  // orientaciones (lado de A = −X; lado de B = +X / cabecera)
  const qA_pinch = orientHand(AR, [0.35, -0.75, -0.25], [0.6, -0.3, 0.5]);
  const qA_hold = orientHand(AR, [0.6, -0.2, -0.4], [0.2, -1, 0.1]);
  const qA_valve = orientHand(AL, [0.7, -0.15, 0.3], [0, -1, 0.2]);
  const qA_steth = orientHand(AR, [0.5, -0.3, -0.6], [0, -1, 0]);
  const qB_y = orientHand(BL, [-0.6, -0.2, 0.4], [-0.2, -0.4, -1]);
  const qB_btn = orientHand(BR, [-0.4, -0.1, -0.9], [0, 0, -1]);
  const qB_knob = orientHand(BR, [-0.3, 0.1, -1], [0, -0.2, -1]);
  const qB_pack = orientHand(BR, [-0.7, -0.2, 0.3], [0, -1, 0]);
  const qB_packL = orientHand(BL, [-0.7, -0.2, -0.3], [0, -1, 0]);
  const qB_tube = orientHand(BL, [-0.8, -0.1, 0.2], [0, -1, 0]);
  const qHyR = orientHand(AR, [-0.6, 0.5, -0.6], [0.7, 0.2, -0.6]);
  const qHyL = orientHand(AL, [0.6, 0.5, -0.6], [-0.7, 0.2, -0.6]);

  // trayecto de la sonda. dIn: cm introducidos por el conector. P: punto donde la pinza A.
  const CLEN = 50;
  const VALVE_HOME = V(-38, 34, -26);
  function drawCatheter({ dIn = 0, P, valveAt = VALVE_HOME, tipFree = null }) {
    const pts = [];
    if (tipFree) { pts.push(tipFree.clone()); pts.push(tipFree.clone().lerp(P, 0.5).add(V(0, 0.5, 0))); pts.push(P.clone()); }
    else {
      pts.push(C.clone().addScaledVector(N, -1)); pts.push(C.clone().addScaledVector(N, 0.8)); pts.push(P.clone());
    }
    // resto de la sonda: comba entre la mano y la válvula, más corta cuanto más se introduce
    const rest = Math.max(6, CLEN - dIn - P.distanceTo(tipFree || C) - valveAt.distanceTo(P) * 0.6);
    const mid = P.clone().lerp(valveAt, 0.5).add(V(-2, -rest * 0.25, 4));
    pts.push(mid, valveAt.clone().add(V(0.2, 1.4, 0)));
    cath.set(pts); cath.mesh.visible = true;
    valve.position.copy(valveAt); valve.quaternion.setFromUnitVectors(V(0, 1, 0), V(0.3, -1, 0.2).normalize()); valve.visible = true;
    // tubería de vacío: de la válvula al frasco
    const vEnd = valve.localToWorld(V(0, -1.8, 0));
    suctTube.set([vEnd, vEnd.clone().add(V(-3, -8, 0)), vEnd.clone().lerp(LID_OUT, 0.5).add(V(0, -14, 6)), LID_OUT.clone().add(V(-1, 6, 2)), LID_OUT]);
    suctTube.mesh.visible = true;
  }
  function coiledInPack() { cath.mesh.visible = false; valve.visible = false; suctTube.set([LID_OUT, LID_OUT.clone().add(V(-6, -10, 8)), V(-52, 18, -40), V(-48, 9.5, -30)]); suctTube.mesh.visible = true; }

  // estados de los equipos
  const dev = { spo2: 95, hr: 88, fio2: 40, o2: false, saw: false, off: false, vac: 0, level: 3 };
  function reset() {
    hide(AR, AL, BR, BL); gloveA(BARE);
    Object.assign(dev, { spo2: 95, hr: 88, fio2: 40, o2: false, saw: true, off: false, vac: 0, level: 3 });
    placeY(yHome); coiledInPack(); cathPack.visible = true; glovePack.visible = true;
    steth.position.copy(STETH_REST); steth.rotation.set(0, 0, 0); stethTube.set([STETH_REST.clone().add(V(0, 0.4, 0)), STETH_REST.clone().add(V(4, 0.4, 6)), STETH_REST.clone().add(V(10, 0.4, 2))]);
    secrs.forEach(s => { s.visible = false; });
    for (const s of [AR, AL, BR, BL]) s.ghost(false);
  }
  function update(dt, t) {
    setNeedle(dev.vac); setLevel(dev.level);
    mScreen.update({ spo2: Math.round(dev.spo2), hr: Math.round(dev.hr) }, t, true);
    vScreen.update({ fio2: Math.round(dev.fio2), o2: dev.o2, saw: dev.saw, off: dev.off }, t, true);
  }
  const orbit = (tgt, dist, az, el) => { const a = az * Math.PI / 180, e = el * Math.PI / 180; return [[tgt[0] + dist * Math.sin(a) * Math.cos(e), tgt[1] + dist * Math.sin(e), tgt[2] + dist * Math.cos(a) * Math.cos(e)], tgt]; };
  const CT = C.toArray();
  const CAM_ALL = orbit([-2, 34, -50], 150, -58, 22);
  const CAM_TUBE = orbit([CT[0] + 2, CT[1] + 3, CT[2] + 6], 88, -24, 38);
  const CAM_TUBE_B = orbit([CT[0] + 2, CT[1], CT[2]], 70, -30, 30);
  const CAM_WALL = orbit([-20, 62, -104], 70, -14, 10);
  const CAM_VENT = orbit([46, 44, -70], 74, -22, 12);
  const CAM_TBL = orbit(TBL.clone().add(V(8, 4, -4)).toArray(), 105, -50, 38);
  const tagA = () => AR.root.visible ? AR.root.position.clone().add(V(-2, 9, 0)) : null;

  // --- coreografía reutilizable ---
  const hold = V(-14, 22, -40); // mano de A sosteniendo la sonda enrollada
  const valveA = V(-26, 26, -30); // mano izquierda de A en la válvula
  function aHoldsCatheter(P = hold, valveAt = valveA) {
    gloveA(STERILE);
    placeBy(AR, qA_hold, POSES.grip, P, MID);
    placeBy(AL, qA_valve, POSES.grip, valveAt.clone().add(V(0, 1, 0)), MID);
  }
  function bHoldsY(p) { placeBy(BL, qB_y, POSES.grip, p.clone().add(V(0.6, 1.6, 0)), MID); }
  // posición de la pieza en Y desconectada y protegida
  const yAway = C.clone().add(V(10, 6, -2));

  const insetFor = k => k;
  const tech = [
    { // 1 indicación
      cam: CAM_ALL, dur: 6, inset: 0, insetLabel: 'Secreciones en el tubo: el paciente ya no las tose',
      play(u) {
        gloveA(BARE);
        const p = chest.clone().lerp(chest.clone().add(V(10, 0, 6)), seg(u, 0.5, 0.9));
        steth.position.copy(p); steth.quaternion.setFromUnitVectors(V(0, 1, 0), N.clone().add(V(0, 0.5, 0)).normalize());
        placeBy(AR, qA_steth, POSES.flat, p.clone().add(V(0, 1.2, 0)), MID);
        stethTube.set([p.clone().add(V(0, 0.5, 0)), p.clone().add(V(-6, 8, -4)), V(-40, 40, -30), V(-44, 52, -26)]);
        dev.saw = true;
      },
      tags: u => [['Auscultación: ruidos de secreciones', chest.clone().add(V(0, 8, 0))], u > 0.3 && ['Curva en sierra', VENT.clone().add(V(-6, 16, 6))], ['Secreciones visibles en el tubo', C.clone().add(V(0, 4, 0))]],
    },
    { // 2 preparar y ajustar vacío
      cam: CAM_WALL, dur: 6,
      play(u) {
        const k = seg(u, 0.25, 0.85);
        dev.vac = mix(0, -150, k);
        placeBy(BR, qB_knob, POSES.pinch, knob.position.clone().add(V(0, 0, 1)), PINCH);
        const tp = LID_OUT.clone().add(V(-6, -10, 8));
        placeBy(BL, qB_tube, POSES.grip, tp.clone().add(V(0, 1, 0)), MID);
      },
      tags: u => [['Tubería ocluida al ajustar', LID_OUT.clone().add(V(-6, -6, 8))], [`Vacío: ${Math.round(dev.vac)} mmHg`, REG.clone().add(V(0, 9, 3))], u > 0.6 && ['Adulto: menos de −200 mmHg', REG.clone().add(V(12, 3, 3)), 'warn']],
    },
    { // 3 preoxigenar
      cam: CAM_VENT, dur: 6,
      play(u) {
        dev.vac = -150;
        const k = seg(u, 0.15, 0.35);
        dev.o2 = k > 0.5; dev.fio2 = mix(40, 100, seg(u, 0.3, 0.6)); dev.spo2 = mix(95, 99, seg(u, 0.4, 1));
        vent.updateMatrixWorld(true);
        placeBy(BR, qB_btn, POSES.point, vent.localToWorld(V(8, -9.5, 12.2 - k * 0.6)), ['index-finger-tip']);
      },
      tags: u => [u > 0.3 && ['FiO₂ 100 %: 30–60 s antes de abrir', VENT.clone().add(V(-4, 22, 6))], u > 0.5 && [`SpO₂ ${Math.round(dev.spo2)} %`, mon.position.clone().add(V(8, 15, 3))]],
    },
    { // 4 guantes estériles y apertura del envoltorio
      cam: CAM_TBL, dur: 6,
      play(u) {
        Object.assign(dev, { vac: -150, o2: true, fio2: 100, spo2: 99 });
        const kg = seg(u, 0.0, 0.35);
        glovePack.visible = kg < 0.5;
        gloveA(kg < 0.5 ? BARE : STERILE);
        // B abre el envoltorio por el extremo de la válvula
        const kp = seg(u, 0.35, 0.7);
        const pe = cathPack.position.clone().add(V(0, 1, 12));
        placeBy(BR, qB_pack, POSES.pinch, pe.clone().add(V(2 * kp, 2 * kp, 3 * kp)), PINCH);
        placeBy(BL, qB_packL, POSES.pinch, pe.clone().add(V(-2 - 2 * kp, 2 * kp, 2)), PINCH);
        // A extrae la sonda con la mano estéril
        const ka = seg(u, 0.65, 1);
        const vStart = pe.clone().add(V(0, 2, 2)), vEnd = valveA;
        const P = pe.clone().add(V(0, 6, -6)).lerp(hold, ka);
        if (ka > 0) { drawCatheter({ P, valveAt: vStart.clone().lerp(vEnd, ka), tipFree: P.clone().add(V(4, -1 - 3 * (1 - ka), 6)) }); cathPack.visible = true; }
        else coiledInPack();
        placeBy(AR, qA_hold, POSES.grip, (ka > 0 ? P : pe.clone().add(V(-6, 8, 0))), MID);
        AL.root.visible = false;
        if (kg < 1) { placeBy(AL, qHyL, POSES.flat, glovePack.position.clone().add(V(4, 10, 6)), MID); placeBy(AR, qHyR, POSES.flat, glovePack.position.clone().add(V(-2, 10, 6)), MID); }
      },
      tags: u => [u < 0.35 && ['A: guantes estériles', glovePack.position.clone().add(V(0, 12, 0))], u > 0.35 && ['B abre sin tocar la sonda', cathPack.position.clone().add(V(4, 8, 12))], u > 0.7 && ['La mano estéril solo toca la sonda', hold.clone().add(V(0, 8, 0))]],
    },
    { // 5 conectar y comprobar
      cam: orbit([-30, 26, -30], 70, -70, 30), dur: 5.5,
      play(u) {
        Object.assign(dev, { vac: -150, o2: true, fio2: 100, spo2: 99 });
        const k = seg(u, 0.1, 0.5);
        const kw = seg(u, 0.55, 0.85);
        const P = hold.clone().lerp(WATER_MOUTH.clone().add(V(0, 5, 0)), kw * (1 - seg(u, 0.88, 1)));
        drawCatheter({ P, valveAt: valveA, tipFree: P.clone().add(V(0, -4 - 4 * kw, 0)) });
        aHoldsCatheter(P, valveA);
        placeBy(BL, qB_tube, POSES.grip, valveA.clone().add(V(0, -3 + 2 * k, 0)).add(V(-1, 0, 0)), MID);
        dev.level = 3 + 0.4 * kw;
      },
      tags: u => [['B presenta la tubería; A conecta', valveA.clone().add(V(0, 6, 0))], u > 0.5 && ['Comprobar succión con agua estéril', WATER_MOUTH.clone().add(V(0, 8, 0))]],
    },
    { // 6 desconectar
      cam: CAM_TUBE_B, dur: 4.5,
      play(u) {
        Object.assign(dev, { vac: -150, o2: true, fio2: 100, spo2: 99 });
        const k = seg(u, 0.2, 0.8);
        const yp = yHome.clone().lerp(yAway, k);
        placeY(yp); bHoldsY(yp); dev.off = k > 0.1;
        const P = C.clone().addScaledVector(N, 16).add(V(-6, 0, 2));
        drawCatheter({ P, valveAt: valveA, tipFree: P.clone().add(V(2, -2, 3)) });
        aHoldsCatheter(P);
      },
      tags: u => [u > 0.5 && ['B sostiene la Y protegida', yAway.clone().add(V(0, 8, 0))], u > 0.5 && ['Conector libre', C.clone().add(V(-3, 3, 0))]],
    },
    { // 7 introducir sin aspirar
      cam: CAM_TUBE, dur: 6.5, inset: 6, insetLabel: 'Superficial: hasta la punta del TET',
      play(u) {
        Object.assign(dev, { vac: -150, o2: true, fio2: 100, off: true });
        placeY(yAway); bHoldsY(yAway);
        dev.spo2 = mix(99, 97, u);
        const dIn = 30 * seg(u, 0.05, 0.95);
        const stroke = (u * 4) % 1;
        const P = C.clone().addScaledVector(N, mix(9, 3, seg(stroke, 0.05, 0.8)));
        drawCatheter({ dIn, P, valveAt: valveA });
        placeBy(AR, qA_pinch, POSES.pen, P, PINCH);
        placeBy(AL, qA_valve, POSES.grip, valveA.clone().add(V(0, 1, 0)), MID);
      },
      tags: u => [['Válvula abierta: sin succión', valveA.clone().add(V(0, 5, 0))], [`Introducido: ${Math.round(30 * seg(u, 0.05, 0.95))} cm`, C.clone().addScaledVector(N, 12)]],
    },
    { // 8 aspirar al retirar ≤ 15 s
      cam: CAM_TUBE, dur: 7, inset: 7, insetLabel: 'Succión solo al retirar, girando la sonda',
      play(u) {
        Object.assign(dev, { vac: -150, o2: true, fio2: 100, off: true });
        placeY(yAway); bHoldsY(yAway);
        dev.spo2 = mix(97, 92, seg(u, 0.1, 1)); dev.hr = mix(88, 82, seg(u, 0.4, 1));
        const dIn = 30 * (1 - seg(u, 0.05, 0.95));
        const P = C.clone().addScaledVector(N, mix(3, 14, (u * 3) % 1));
        drawCatheter({ dIn, P, valveAt: valveA });
        placeBy(AR, qA_pinch, POSES.pen, P, PINCH);
        AR.root.rotateOnWorldAxis(N, Math.sin(u * 30) * 0.35);
        placeBy(AL, qA_valve, POSES.pinch, valveA.clone().add(V(0, 1, 0)), MID);
        vHole.material.color.set(0x22d3ee);
        dev.level = 3.4 + 1.2 * seg(u, 0.1, 0.9);
        // secreciones viajando por la sonda
        const c = cath.curve;
        secrs.forEach((s, i) => { const k = ((u * 3 + i / secrs.length) % 1); s.visible = !!c; if (c) s.position.copy(c.getPointAt(Math.min(0.99, 0.1 + k * 0.85))); });
      },
      tags: u => [['Pulgar ocluye la válvula', valveA.clone().add(V(0, 5, 0))], [`Succión: ${Math.min(15, Math.round(u * 12))} s · máx. 15 s`, C.clone().addScaledVector(N, 16), u > 0.9 ? 'warn' : ''], [`SpO₂ ${Math.round(dev.spo2)} %`, mon.position.clone().add(V(8, 15, 3)), dev.spo2 < 93 ? 'warn' : '']],
    },
    { // 9 reconectar y vigilar
      cam: CAM_ALL, dur: 6, inset: 8, insetLabel: 'Ventilación restituida: el alvéolo se reabre',
      play(u) {
        vHole.material.color.set(0x0b1220); secrs.forEach(s => { s.visible = false; });
        Object.assign(dev, { vac: -150, level: 4.6 });
        const k = seg(u, 0.05, 0.35);
        const yp = yAway.clone().lerp(yHome, k);
        placeY(yp); bHoldsY(yp); dev.off = k < 0.95;
        dev.spo2 = mix(92, 98, seg(u, 0.3, 0.8)); dev.hr = mix(82, 88, seg(u, 0.3, 0.8));
        const kb = seg(u, 0.8, 1);
        dev.fio2 = mix(100, 40, kb); dev.o2 = kb < 0.5;
        const P = C.clone().addScaledVector(N, 18).add(V(-6, 0, 2));
        drawCatheter({ P, valveAt: valveA, tipFree: P.clone().add(V(2, -2, 3)) });
        aHoldsCatheter(P);
      },
      tags: u => [['B reconecta de inmediato', C.clone().add(V(4, 8, 0))], [`SpO₂ ${Math.round(dev.spo2)} %`, mon.position.clone().add(V(8, 15, 3)), dev.spo2 < 93 ? 'warn' : ''], u > 0.8 && ['FiO₂ vuelve a la basal', VENT.clone().add(V(-4, 22, 6))]],
    },
    { // 10 lavar y decidir
      cam: orbit([-40, 22, -22], 72, -70, 30), dur: 5.5,
      play(u) {
        Object.assign(dev, { vac: -150, fio2: 40, o2: false, off: false, spo2: 96, hr: 88 });
        placeY(yHome);
        const k = seg(u, 0.1, 0.5);
        const P = hold.clone().lerp(WATER_MOUTH.clone().add(V(0, 5, 0)), k);
        drawCatheter({ P, valveAt: valveA, tipFree: P.clone().add(V(0, -4 - 5 * k, 0)) });
        aHoldsCatheter(P, valveA);
        AL.setPose(POSES.pinch);
        dev.level = 4.6 + 0.5 * seg(u, 0.5, 0.9);
      },
      tags: u => [u > 0.4 && ['Lavar la sonda: agua estéril', WATER_MOUTH.clone().add(V(0, 9, 0))], u > 0.7 && ['¿Otro pase? Solo si persisten y se recuperó', hold.clone().add(V(0, 12, 0))]],
    },
    { // 11 boca al final y desechar
      cam: CAM_TUBE, dur: 6,
      play(u) {
        Object.assign(dev, { vac: -150, fio2: 40, o2: false, off: false, spo2: 96 });
        placeY(yHome);
        const mc = mouth.clone().add(V(-2.2, 0.5, 0));
        const k = seg(u, 0.05, 0.4), kd = seg(u, 0.6, 0.9);
        const P = hold.clone().lerp(mc.clone().addScaledVector(N, 5).add(V(-2, 0, 0)), k * (1 - kd));
        if (kd < 0.95) { drawCatheter({ P, valveAt: valveA, tipFree: P.clone().lerp(mc, k * (1 - kd)) }); aHoldsCatheter(P, valveA); }
        else { cath.mesh.visible = false; valve.visible = false; hide(AR, AL); }
      },
      tags: u => [u < 0.6 && ['Boca y orofaringe: al final', mouth.clone().add(V(-3, 4, 0))], u > 0.6 && ['La sonda no vuelve al tubo: desechar', hold.clone().add(V(0, 10, 0)), 'warn']],
    },
    { // 12 evaluar y registrar
      cam: CAM_ALL, dur: 5,
      play(u) {
        Object.assign(dev, { vac: 0, fio2: 40, o2: false, off: false, spo2: 97, hr: 86, saw: false });
        placeY(yHome); cath.mesh.visible = false; valve.visible = false; coiledInPack(); cathPack.visible = false;
        gloveA(BARE);
        const p = chest.clone().add(V(10, 0, 6));
        steth.position.copy(p); steth.quaternion.setFromUnitVectors(V(0, 1, 0), N.clone().add(V(0, 0.5, 0)).normalize());
        placeBy(AR, qA_steth, POSES.flat, p.clone().add(V(0, 1.2, 0)), MID);
        stethTube.set([p.clone().add(V(0, 0.5, 0)), p.clone().add(V(-6, 8, -4)), V(-40, 40, -30), V(-44, 52, -26)]);
      },
      tags: () => [['Auscultar de nuevo', chest.clone().add(V(0, 8, 0))], ['Curva de flujo normal', VENT.clone().add(V(-6, 16, 6))], ['Registrar cantidad, color y tolerancia', CAN.clone().add(V(0, 14, 0))]],
    },
  ];

  // --- materiales: cada insumo con su cámara ---
  const glow = new Map();
  function focus(objs) { for (const [o, m] of glow) { m.emissive?.set(0x000000); } glow.clear(); for (const o of objs) o.traverse(x => { if (x.isMesh && x.material?.emissive) { glow.set(x, x.material); } }); }
  const SUP_CAM = {
    indicacion: CAM_ALL, sonda: orbit([-20, 28, -34], 62, -80, 34), regulador: orbit(REG.clone().add(V(4, -8, 0)).toArray(), 78, -18, 8),
    frasco: orbit(CAN.clone().add(V(0, 4, 0)).toArray(), 54, -18, 14), guantes: CAM_TBL, agua: orbit(water.position.clone().add(V(0, 4, 0)).toArray(), 40, -60, 24),
    oxigeno: CAM_VENT, monitor: orbit(mon.position.clone().toArray(), 60, -14, -6), fonendo: orbit(STETH_REST.toArray(), 46, -40, 40),
  };
  const SUP_TAG = {
    indicacion: () => [['Curva en sierra', VENT.clone().add(V(-6, 16, 6))], ['Secreciones en el tubo', C.clone().add(V(0, 4, 0))]],
    sonda: () => [[`Sonda ${fr} Fr`, hold.clone().add(V(-8, 4, 6))], ['Válvula de control', valveA.clone().add(V(0, 5, 0))]],
    regulador: () => [['−150 mmHg', REG.clone().add(V(0, 8, 3))], ['Rojo: más de −200 mmHg', REG.clone().add(V(9, 4, 3)), 'warn']],
    frasco: () => [['Frasco con filtro', CAN.clone().add(V(0, 13, 0))], ['Tubería a la sonda', LID_OUT.clone().add(V(-6, -6, 8))]],
    guantes: () => [['Guantes estériles (A)', glovePack.position.clone().add(V(0, 6, 0))], ['Sonda estéril', cathPack.position.clone().add(V(0, 5, 0))]],
    agua: () => [['Para lavar, no para instilar', WATER_MOUTH.clone().add(V(0, 4, 0))]],
    oxigeno: () => [['Botón O₂ 100 %', VENT.clone().add(V(-2, -4, 12))], ['Bolsa con reservorio', bag.position.clone().add(V(0, 8, 0))]],
    monitor: () => [['SpO₂ y FC a la vista de B', mon.position.clone().add(V(0, 16, 3))]],
    fonendo: () => [['Antes y después', STETH_REST.clone().add(V(0, 5, 0))]],
  };
  const supplies = SUPPLIES.map(s => ({
    t: s.t, d: s.d, porque: s.porque, fuente: FUENTE, cam: SUP_CAM[s.id], dur: 4,
    play(u) {
      Object.assign(dev, { vac: -150, o2: s.id === 'oxigeno', fio2: s.id === 'oxigeno' ? 100 : 40, saw: true, spo2: 95 });
      if (s.id === 'sonda') { drawCatheter({ P: hold, valveAt: valveA, tipFree: hold.clone().add(V(6, -2, 8)) }); }
      else coiledInPack();
      if (s.id === 'indicacion' && u > 0) dev.saw = true;
    },
    tags: SUP_TAG[s.id],
  }));

  function restSteth() { steth.position.copy(STETH_REST); steth.rotation.set(0, 0, 0); stethTube.set([STETH_REST.clone().add(V(0, 0.4, 0)), STETH_REST.clone().add(V(4, 0.4, 6)), STETH_REST.clone().add(V(10, 0.4, 2))]); }
  const techSteps = TECH.map((s, i) => {
    const st = tech[i], play = st.play;
    return { ...st, play: (u, dt, t) => { if (i !== 0 && i !== 11) restSteth(); play(u, dt, t); }, t: s.t, d: s.d, porque: s.porque, who: s.who, fuente: FUENTE };
  });
  const steps = kind === 'materiales' ? supplies : techSteps;
  reset();
  void insetFor; void focus; void RT; void H;
  return { group, steps, reset, update, dev, labelsA: tagA };
}
