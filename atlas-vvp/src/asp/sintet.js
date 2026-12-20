// Aspiración de secreciones sin vía aérea artificial: oral con cánula Yankauer y, si no basta,
// nasofaríngea con sonda estéril. Un operador. Escena clínica 1:1 (cm).
// Fuentes: AARC 2004, aspiración nasotraqueal (Respir Care 2004;49(9):1080-4) y Open RN Nursing Skills,
// cap. 22 (NCBI Bookshelf NBK593189).
import * as THREE from 'three';
import { createHand, POSES } from '../shared/hands.js';
import { seg, mix, orientHand, placeBy } from '../shared/procedure.js';
import { makeBed, makeTray, labelTexture } from '../shared/props.js';
import { buildMannequin } from '../shared/mannequin.js';
import { V, flexTube, screen, box, pack, drawMonitor, gaugeTexture } from './procedure.js';
import { SINTET, FUENTE_NTS, FUENTE_ORN } from './data.js';

const STERILE = 0xeadcc2, NITRILE = 0x3f6fd1;
const VAC = -120; // ejemplo dentro del rango adulto 100–150 mmHg

export async function buildSinTetProcedure({ fr = 12 } = {}) {
  const group = new THREE.Group();
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(600, 600), new THREE.MeshStandardMaterial({ color: 0x8b98a6, roughness: 0.9 }));
  floor.rotation.x = -Math.PI / 2; floor.position.y = -62; floor.receiveShadow = true; group.add(floor);
  const wall = new THREE.Mesh(new THREE.PlaneGeometry(600, 300), new THREE.MeshStandardMaterial({ color: 0xc9d6e0, roughness: 0.95 }));
  wall.position.set(0, 80, -118); group.add(wall);
  const rail = box(220, 16, 4, 0xe2e8f0, 0.5, 0.2); rail.position.set(0, 72, -116); group.add(rail);

  // cama en semi-Fowler (45°)
  const bed = makeBed({ w: 90, d: 200 }); group.add(bed);
  const frame = box(96, 50, 206, 0x9aa8b6, 0.6, 0.4); frame.position.set(0, -31, 0); group.add(frame);
  const back = box(80, 4, 84, 0xdfe6ec, 0.85, 0); back.rotation.x = Math.PI / 4; back.position.set(0, 26, -62); group.add(back);
  const sheet = box(84, 3, 110, 0x9fc3dc, 0.95, 0); sheet.position.set(0, 4, 40); group.add(sheet);

  const M = buildMannequin({ mouthOpen: 0.45, gown: 0x8fb3c9 });
  M.root.position.set(0, 40, -62); M.root.rotation.x = -Math.PI / 4;
  group.add(M.root);
  group.updateMatrixWorld(true);
  const H = p => M.head.localToWorld(p.clone());
  const RT = p => M.root.localToWorld(p.clone());
  const N = V(0, 0, 1).transformDirection(M.head.matrixWorld).normalize(); // hacia donde mira la cara
  const UPH = V(0, 1, 0).transformDirection(M.head.matrixWorld).normalize(); // hacia la coronilla
  const mouth = H(M.P.mouth);
  const mouthSide = H(M.P.mouth.clone().add(V(-1.6, 0, -0.3))); // comisura del lado del operador (−X)
  const nostril = H(M.P.nostrilL); // narina del lado del operador
  const noseTip = H(M.P.noseTip);
  const chest = RT(V(-5, -28, 9));

  // toalla sobre el pecho
  const towel = box(30, 0.6, 18, 0xf8fafc, 0.95, 0); towel.position.copy(RT(V(0, -18, 10))); towel.quaternion.copy(M.root.getWorldQuaternion(new THREE.Quaternion())); towel.rotateX(Math.PI / 2); group.add(towel);

  // mascarilla de oxígeno
  const maskMat = new THREE.MeshPhysicalMaterial({ color: 0xe8f7ff, roughness: 0.1, transmission: 0.7, thickness: 0.3, transparent: true, opacity: 0.6, side: THREE.DoubleSide, depthWrite: false });
  const mask = new THREE.Mesh(new THREE.SphereGeometry(4.2, 28, 16, 0, Math.PI * 2, 0, Math.PI / 2), maskMat);
  mask.scale.set(1, 1, 1.4);
  const maskOn = H(V(0, -2.6, 9.2));
  const maskOff = RT(V(4, -17, 12)); // bajo el mentón, sobre el pecho
  const qMaskOn = new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), N);
  const qMaskOff = new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), UPH.clone().add(N).normalize());
  group.add(mask);
  const o2Tube = flexTube(0.35, new THREE.MeshPhysicalMaterial({ color: 0xa5e9c8, roughness: 0.3, transmission: 0.4 }));
  group.add(o2Tube.mesh);
  const FLOW = V(22, 74, -114);
  const flow = new THREE.Mesh(new THREE.CylinderGeometry(1.6, 1.6, 10, 20), new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: 0.05, transmission: 0.8, thickness: 0.5 }));
  flow.position.copy(FLOW); group.add(flow);
  const ball = new THREE.Mesh(new THREE.SphereGeometry(0.8, 16, 12), new THREE.MeshStandardMaterial({ color: 0x16a34a })); group.add(ball);
  const flowLab = new THREE.Mesh(new THREE.PlaneGeometry(7, 2), new THREE.MeshBasicMaterial({ map: labelTexture(['O₂']), toneMapped: false })); flowLab.position.copy(FLOW).add(V(0, 7, 1.7)); group.add(flowLab);
  function placeMask(k) { // k: 1 puesta, 0 retirada
    mask.position.lerpVectors(maskOff, maskOn, k); mask.quaternion.copy(qMaskOff).slerp(qMaskOn, k);
    const a = mask.position.clone().addScaledVector(N, 5.5);
    o2Tube.set([a, a.clone().add(V(6, -6, 6)), V(24, 20, -40), FLOW.clone().add(V(0, -14, 4)), FLOW.clone().add(V(0, -5, 0))]);
  }

  // monitor
  const mon = new THREE.Group(); mon.position.set(-18, 98, -108); group.add(mon);
  mon.add(box(36, 25, 6, 0x1f2937, 0.4, 0.2));
  const mScreen = screen(32, 21, 512, 336, drawMonitor); mScreen.mesh.position.z = 3.05; mon.add(mScreen.mesh);
  // vacío: regulador con zona roja más allá de −150 mmHg (AARC 2004)
  const REG = V(-34, 76, -112);
  const reg = box(10, 12, 6, 0xe5e7eb, 0.4, 0.3); reg.position.copy(REG); group.add(reg);
  const g = gaugeTexture(-150, -100, -150);
  const dial = new THREE.Mesh(new THREE.CircleGeometry(4.6, 48), new THREE.MeshBasicMaterial({ map: g.tex, toneMapped: false }));
  dial.position.copy(REG).add(V(0, 1, 3.05)); group.add(dial);
  const needle = new THREE.Mesh(new THREE.BoxGeometry(3.6, 0.22, 0.1), new THREE.MeshBasicMaterial({ color: 0x111827 }));
  needle.geometry.translate(1.8, 0, 0); needle.position.copy(dial.position).add(V(0, 0, 0.12)); group.add(needle);
  const knob = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 1.1, 1.4, 20), new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.5 }));
  knob.rotation.x = Math.PI / 2; knob.position.copy(REG).add(V(0, -4.4, 3.6)); group.add(knob);
  const CAN = V(-34, 50, -110);
  const can = new THREE.Mesh(new THREE.CylinderGeometry(5.5, 5.5, 18, 32, 1, true), new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: 0.05, transmission: 0.9, thickness: 0.5, transparent: true, opacity: 0.45, depthWrite: false }));
  can.position.copy(CAN); group.add(can);
  const canLid = new THREE.Mesh(new THREE.CylinderGeometry(5.9, 5.9, 1.6, 32), new THREE.MeshStandardMaterial({ color: 0x2563eb, roughness: 0.4 })); canLid.position.copy(CAN).add(V(0, 9.6, 0)); group.add(canLid);
  const canLiq = new THREE.Mesh(new THREE.CylinderGeometry(5.3, 5.3, 1, 32), new THREE.MeshPhysicalMaterial({ color: 0xd9c36a, roughness: 0.2, transmission: 0.3, thickness: 2 })); group.add(canLiq);
  const tubeMat = new THREE.MeshPhysicalMaterial({ color: 0xeef6ff, roughness: 0.2, transmission: 0.5, thickness: 0.4 });
  const regTube = flexTube(0.45, tubeMat);
  regTube.set([REG.clone().add(V(0, -6, 1)), REG.clone().add(V(3, -12, 4)), CAN.clone().add(V(3, 13, 2)), CAN.clone().add(V(2, 10.4, 0))]);
  group.add(regTube.mesh);
  const suctTube = flexTube(0.42, tubeMat); group.add(suctTube.mesh);
  const LID_OUT = CAN.clone().add(V(-2, 10.4, 1));

  // mesa auxiliar
  const TBL = V(-66, 8, -34);
  const tbl = box(36, 2, 46, 0xd1d9e0, 0.5, 0.3); tbl.position.copy(TBL).add(V(0, -1, 0)); group.add(tbl);
  const tblLeg = box(3, 68, 3, 0x94a3b8, 0.4, 0.6); tblLeg.position.copy(TBL).add(V(0, -36, 0)); group.add(tblLeg);
  const tray = makeTray({ w: 30, d: 38 }); tray.position.copy(TBL); group.add(tray);
  const cathPack = pack(8, 26, ['Sonda aspiración', `${fr} Fr · estéril`]); cathPack.position.copy(TBL).add(V(-8, 0.6, -2)); group.add(cathPack);
  const glovePack = pack(12, 16, ['Guantes', 'estériles']); glovePack.position.copy(TBL).add(V(6, 0.6, -8)); group.add(glovePack);
  const cup = new THREE.Mesh(new THREE.CylinderGeometry(3, 2.6, 5, 28, 1, true), new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: 0.1, transmission: 0.8, thickness: 0.4, transparent: true, opacity: 0.6, side: THREE.DoubleSide }));
  cup.position.copy(TBL).add(V(7, 2.8, 10)); group.add(cup);
  const cupW = new THREE.Mesh(new THREE.CircleGeometry(2.8, 24), new THREE.MeshPhysicalMaterial({ color: 0xbfe6ff, roughness: 0.05, transmission: 0.5 })); cupW.rotation.x = -Math.PI / 2; cupW.position.copy(cup.position).add(V(0, 1.4, 0)); group.add(cupW);
  const CUP = cup.position.clone().add(V(0, 1.2, 0));
  const lube = pack(5, 7, ['Lubricante', 'hidrosoluble'], 0xdbeafe); lube.position.copy(TBL).add(V(-6, 0.6, 14)); group.add(lube);
  const gel = new THREE.Mesh(new THREE.SphereGeometry(1, 16, 10), new THREE.MeshPhysicalMaterial({ color: 0xe0f2fe, roughness: 0.05, transmission: 0.6, clearcoat: 1 })); gel.scale.set(1.4, 0.4, 1.4); gel.position.copy(TBL).add(V(-2, 1.2, 8)); group.add(gel);

  // fonendoscopio
  const steth = new THREE.Mesh(new THREE.CylinderGeometry(2, 2, 0.8, 28), new THREE.MeshStandardMaterial({ color: 0xcbd5e1, metalness: 0.8, roughness: 0.25 })); group.add(steth);
  const stethTube = flexTube(0.3, new THREE.MeshStandardMaterial({ color: 0x1f2937, roughness: 0.5 })); group.add(stethTube.mesh);
  const STETH_REST = V(-30, 6, 6);
  function restSteth() { steth.position.copy(STETH_REST); steth.rotation.set(0, 0, 0); stethTube.set([STETH_REST.clone().add(V(0, 0.4, 0)), STETH_REST.clone().add(V(4, 0.4, 6)), STETH_REST.clone().add(V(10, 0.4, 2))]); }

  // cánula Yankauer: mango recto, punta angulada con bulbo de varios orificios
  const yMat = new THREE.MeshPhysicalMaterial({ color: 0xf2fbff, roughness: 0.08, transmission: 0.7, thickness: 0.5, transparent: true, opacity: 0.85 });
  const yank = flexTube(0.55, yMat, 14); group.add(yank.mesh);
  const yBulb = new THREE.Mesh(new THREE.SphereGeometry(0.62, 18, 12), yMat); yBulb.scale.set(1, 1.5, 1); group.add(yBulb);
  const YANK_REST = TBL.clone().add(V(10, 1.2, 4));
  // tip: punta; dir: hacia donde avanza la punta; returns el punto del mango donde se toma
  function placeYank(tip, dir) {
    const d = dir.clone().normalize();
    const side = V(0, 1, 0).cross(d).normalize();
    const bend = tip.clone().addScaledVector(d, -5);
    const handleDir = d.clone().multiplyScalar(-1).add(V(-0.9, -0.3, 0)).normalize(); void side;
    const h0 = bend.clone().addScaledVector(handleDir, 2), h1 = bend.clone().addScaledVector(handleDir, 22);
    yank.set([tip.clone().addScaledVector(d, -0.4), tip.clone().addScaledVector(d, -2.5), bend, h0, bend.clone().addScaledVector(handleDir, 12), h1]);
    yank.mesh.visible = yBulb.visible = true;
    yBulb.position.copy(tip); yBulb.quaternion.setFromUnitVectors(V(0, 1, 0), d);
    suctTube.set([h1, h1.clone().addScaledVector(handleDir, 6).add(V(0, -4, 0)), h1.clone().lerp(LID_OUT, 0.5).add(V(0, -16, 8)), LID_OUT.clone().add(V(-1, 6, 2)), LID_OUT]);
    return bend.clone().addScaledVector(handleDir, 13);
  }
  function restYank() { placeYank(YANK_REST, V(1, 0, 0.6)); }

  // sonda de aspiración nasal
  const cr = Math.max(fr / 60, 0.18);
  const cathMat = new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: 0.15, transmission: 0.55, thickness: 0.3, transparent: true, opacity: 0.92 });
  const cath = flexTube(cr, cathMat, 8); group.add(cath.mesh);
  const valve = new THREE.Group();
  valve.add(new THREE.Mesh(new THREE.CylinderGeometry(0.75, 0.55, 3.4, 20), new THREE.MeshPhysicalMaterial({ color: 0x22c55e, roughness: 0.35, clearcoat: 0.5 })));
  const vHole = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 0.2, 16), new THREE.MeshBasicMaterial({ color: 0x0b1220 })); vHole.rotation.x = Math.PI / 2; vHole.position.set(0, 0.3, 0.72); valve.add(vHole);
  group.add(valve);
  const lubeSheen = new THREE.Mesh(new THREE.CylinderGeometry(cr * 1.5, cr * 1.5, 7, 12, 1, true), new THREE.MeshPhysicalMaterial({ color: 0xe0f2fe, roughness: 0, transmission: 0.5, clearcoat: 1, transparent: true, opacity: 0.55 }));
  group.add(lubeSheen);
  // dirección de entrada: piso de la fosa nasal, paralelo al paladar (hacia la nuca, sin subir)
  const NASAL = N.clone().multiplyScalar(-1).addScaledVector(UPH, -0.08).normalize();
  const VALVE_AT = V(-36, 24, -22);
  function drawCath({ dIn = 0, P, tipFree = null }) {
    const pts = [];
    if (tipFree) pts.push(tipFree.clone(), tipFree.clone().lerp(P, 0.5).add(V(0, 0.4, 0)), P.clone());
    else {
      // dentro: hasta 3 cm visibles por la narina (el resto queda oculto por la cara)
      pts.push(nostril.clone().addScaledVector(NASAL, Math.min(dIn, 3)), nostril.clone().addScaledVector(N, 0.6), P.clone());
    }
    const mid = P.clone().lerp(VALVE_AT, 0.5).add(V(-2, -6, 4));
    pts.push(mid, VALVE_AT.clone().add(V(0.2, 1.4, 0)));
    cath.set(pts); cath.mesh.visible = true;
    valve.position.copy(VALVE_AT); valve.quaternion.setFromUnitVectors(V(0, 1, 0), V(0.3, -1, 0.2).normalize()); valve.visible = true;
    const vEnd = valve.localToWorld(V(0, -1.8, 0));
    suctTube.set([vEnd, vEnd.clone().add(V(-3, -8, 0)), vEnd.clone().lerp(LID_OUT, 0.5).add(V(0, -14, 6)), LID_OUT.clone().add(V(-1, 6, 2)), LID_OUT]);
    return cath.curve;
  }
  function hideCath() { cath.mesh.visible = false; valve.visible = false; lubeSheen.visible = false; }
  const secr = new THREE.Mesh(new THREE.SphereGeometry(0.35, 10, 8), new THREE.MeshPhysicalMaterial({ color: 0xe6d27a, roughness: 0.25, clearcoat: 0.9 }));
  const secrs = Array.from({ length: 6 }, () => { const m = secr.clone(); group.add(m); return m; });

  // manos
  const R = await createHand('right', { scale: 86 }), L = await createHand('left', { scale: 86 });
  group.add(R.root, L.root);
  const glove = c => { R.material.color.set(c); L.material.color.set(c); };
  const PINCH = ['thumb-tip', 'index-finger-tip'], MID = ['middle-finger-phalanx-proximal'];
  const qPinch = orientHand(R, [0.35, -0.75, -0.25], [0.6, -0.3, 0.5]);
  const qGrip = orientHand(R, [0.6, -0.2, -0.4], [0.2, -1, 0.1]);
  const qYank = orientHand(R, [0.58, 0, 0.74], [0, -1, 0]);
  const qValve = orientHand(L, [0.7, -0.15, 0.3], [0, -1, 0.2]);
  const qSteth = orientHand(R, [0.5, -0.3, -0.6], [0, -1, 0]);
  const qKnob = orientHand(R, [-0.3, 0.1, -1], [0, -0.2, -1]);
  const qTubeL = orientHand(L, [-0.8, -0.1, 0.2], [0, -1, 0]);
  const qMaskL = orientHand(L, [0.6, 0.3, -0.7], [0.3, -0.2, -1]);
  const qGloveR = orientHand(R, [-0.6, 0.5, -0.6], [0.7, 0.2, -0.6]);
  const qGloveL = orientHand(L, [0.6, 0.5, -0.6], [-0.7, 0.2, -0.6]);

  const dev = { spo2: 93, hr: 96, vac: 0, level: 2, mask: 1 };
  function reset() {
    R.root.visible = L.root.visible = false; glove(NITRILE);
    Object.assign(dev, { spo2: 93, hr: 96, vac: 0, level: 2, mask: 1 });
    restSteth(); restYank(); hideCath(); cathPack.visible = glovePack.visible = true; towel.visible = false;
    vHole.material.color.set(0x0b1220); secrs.forEach(s => { s.visible = false; });
    R.ghost(false); L.ghost(false);
  }
  function update(dt, t) {
    needle.rotation.z = -g.ang(dev.vac);
    canLiq.scale.y = dev.level; canLiq.position.copy(CAN).add(V(0, -9 + dev.level / 2, 0));
    placeMask(dev.mask);
    ball.position.copy(FLOW).add(V(0, -3 + (dev.o2 ? 4 : 1.5), 0));
    mScreen.update({ spo2: Math.round(dev.spo2), hr: Math.round(dev.hr) }, t, true);
  }
  const orbit = (tgt, dist, az, el) => { const a = az * Math.PI / 180, e = el * Math.PI / 180; return [[tgt[0] + dist * Math.sin(a) * Math.cos(e), tgt[1] + dist * Math.sin(e), tgt[2] + dist * Math.cos(a) * Math.cos(e)], tgt]; };
  const F = noseTip.toArray();
  const CAM_ALL = orbit([-4, 34, -46], 190, -56, 22);
  const CAM_FACE = orbit([F[0] - 4, F[1] - 2, F[2] + 2], 88, -46, 16);
  const CAM_WORK = orbit([F[0] - 8, F[1] - 6, F[2] + 4], 100, -50, 24);
  const CAM_WALL = orbit([-16, 64, -104], 120, -34, 8);
  const CAM_TBL = orbit(TBL.clone().add(V(12, 14, -4)).toArray(), 115, -50, 30);
  const hold = V(-42, 28, -36);
  const stethOn = (p) => {
    steth.position.copy(p); steth.quaternion.setFromUnitVectors(V(0, 1, 0), N.clone().add(V(0, 0.5, 0)).normalize());
    placeBy(R, qSteth, POSES.flat, p.clone().add(V(0, 1.2, 0)), MID);
    stethTube.set([p.clone().add(V(0, 0.5, 0)), p.clone().add(V(-6, 8, -4)), V(-40, 40, -30), V(-44, 52, -26)]);
  };
  const spo2Tag = () => [`SpO₂ ${Math.round(dev.spo2)} %`, mon.position.clone().add(V(8, 15, 3)), dev.spo2 < 92 ? 'warn' : ''];

  const steps = [
    { // 1 valorar
      cam: CAM_ALL, dur: 6,
      play(u) { stethOn(chest.clone().lerp(chest.clone().add(V(10, 0, 6)), seg(u, 0.5, 0.9))); },
      tags: u => [['Gorgoteo y roncus', chest.clone().add(V(0, 8, 0))], u > 0.4 && ['Primero: pedir que tosa', noseTip.clone().add(V(0, 8, 0))], spo2Tag()],
    },
    { // 2 contraindicaciones nasales
      cam: CAM_FACE, dur: 5.5,
      play() { },
      tags: u => [['Fosa nasal permeable, sin sangrado', nostril.clone().add(V(-3, -2, 2))], u > 0.3 && ['Sin trauma facial ni de cráneo', H(V(0, 9, 6))], u > 0.6 && ['Absoluta: epiglotitis o crup', mouth.clone().add(V(-4, -6, 2)), 'warn']],
    },
    { // 3 posición
      cam: CAM_ALL, dur: 5,
      play(u) { towel.visible = u > 0.35; },
      tags: u => [['Semi-Fowler 45°', RT(V(0, 10, -8)).add(V(0, 6, 0))], u > 0.35 && ['Toalla sobre el pecho', towel.position.clone().add(V(0, 6, 0))], u > 0.6 && ['Inconsciente: decúbito lateral', V(0, 20, 10)]],
    },
    { // 4 vacío
      cam: CAM_WALL, dur: 6,
      play(u) {
        towel.visible = true;
        dev.vac = mix(0, VAC, seg(u, 0.25, 0.85));
        placeBy(R, qKnob, POSES.pinch, knob.position.clone().add(V(0, 0, 1)), PINCH);
        restYank();
        const tp = LID_OUT.clone().add(V(-6, -10, 8));
        placeBy(L, qTubeL, POSES.grip, tp.clone().add(V(0, 1, 0)), MID);
      },
      tags: u => [[`Vacío: ${Math.round(dev.vac)} mmHg`, REG.clone().add(V(0, 9, 3))], u > 0.5 && ['Adulto: 100–150 mmHg', REG.clone().add(V(14, 2, 3))], u > 0.7 && ['Nunca más de 150', REG.clone().add(V(14, -4, 3)), 'warn']],
    },
    { // 5 oxigenar
      cam: CAM_WORK, dur: 6,
      play(u) {
        Object.assign(dev, { vac: VAC }); towel.visible = true; restYank();
        dev.o2 = u > 0.2; dev.spo2 = mix(93, 97, seg(u, 0.3, 1));
        placeBy(R, qKnob, POSES.pinch, FLOW.clone().add(V(0, -7, 2)), PINCH);
      },
      tags: u => [u > 0.2 && ['Más O₂ según protocolo', FLOW.clone().add(V(0, 10, 2))], u > 0.4 && ['«Respire profundo»', mask.position.clone().add(V(-4, 8, 0))], spo2Tag()],
    },
    { // 6 Yankauer
      cam: CAM_WORK, dur: 7.5, inset: 5, insetLabel: 'Yankauer: boca y orofaringe',
      play(u) {
        Object.assign(dev, { vac: VAC, o2: true }); towel.visible = true;
        const km = seg(u, 0.0, 0.15), ke = seg(u, 0.15, 0.45), kx = seg(u, 0.85, 1);
        dev.mask = 1 - km * (1 - kx);
        placeBy(L, qMaskL, POSES.pinch, mask.position.clone().addScaledVector(N, 1.5).add(V(-3, 0, 0)), PINCH);
        L.root.visible = u < 0.15 || u > 0.85;
        // la punta entra por la comisura y recorre el costado de la boca
        const outside = mouthSide.clone().addScaledVector(N, 7).add(V(-5, -1, 0));
        const inside = mouthSide.clone().addScaledVector(N, -3.5).addScaledVector(UPH, -0.6);
        const sweep = Math.sin(u * 18) * 0.6 * seg(u, 0.45, 0.8);
        const tip = outside.clone().lerp(inside, ke * (1 - seg(u, 0.8, 0.95))).addScaledVector(UPH, sweep);
        const dir = inside.clone().sub(outside);
        const grip = placeYank(tip, dir);
        placeBy(R, qYank, POSES.grip, grip, MID);
        dev.level = 2 + 1.4 * seg(u, 0.45, 0.85);
        dev.spo2 = mix(97, 95, seg(u, 0.4, 0.85));
        const c = yank.curve;
        secrs.forEach((s, i) => { const k = (u * 3 + i / secrs.length) % 1; s.visible = u > 0.45 && u < 0.85 && !!c; if (c) s.position.copy(c.getPointAt(Math.min(0.99, Math.max(0, k || 0)))); });
      },
      tags: u => [u > 0.15 && u < 0.85 && ['Por el costado de la boca', mouthSide.clone().addScaledVector(N, 4).add(V(-6, 3, 0))], u > 0.45 && [`Succión: ${Math.round(Math.min(15, seg(u, 0.45, 0.85) * 12))} s · máx. 15 s`, mouth.clone().add(V(-12, -6, 4))], spo2Tag()],
    },
    { // 7 sonda estéril y guantes
      cam: CAM_TBL, dur: 6,
      play(u) {
        Object.assign(dev, { vac: VAC, o2: true, spo2: 96 }); towel.visible = true; restYank(); secrs.forEach(s => { s.visible = false; });
        const kg = seg(u, 0, 0.35);
        glovePack.visible = kg < 0.5; glove(kg < 0.5 ? NITRILE : STERILE);
        if (kg < 1) { placeBy(L, qGloveL, POSES.flat, glovePack.position.clone().add(V(4, 10, 6)), MID); placeBy(R, qGloveR, POSES.flat, glovePack.position.clone().add(V(-2, 10, 6)), MID); }
        else {
          const ka = seg(u, 0.4, 1);
          const pe = cathPack.position.clone().add(V(0, 6, -4));
          const P = pe.lerp(hold, ka);
          drawCath({ P, tipFree: P.clone().add(V(4, -2 - 3 * (1 - ka), 6)) });
          placeBy(R, qGrip, POSES.grip, P, MID);
          placeBy(L, qValve, POSES.grip, VALVE_AT.clone().add(V(0, 1, 0)), MID);
        }
      },
      tags: u => [u < 0.4 && ['Guantes estériles', glovePack.position.clone().add(V(0, 12, 0))], u > 0.4 && ['Mano dominante: estéril, solo la sonda', hold.clone().add(V(0, 8, 0))], u > 0.6 && ['Otra mano: limpia, válvula y tubería', VALVE_AT.clone().add(V(-4, 6, 0))]],
    },
    { // 8 comprobar y lubricar
      cam: orbit(TBL.clone().add(V(10, 12, 2)).toArray(), 105, -58, 30), dur: 6,
      play(u) {
        Object.assign(dev, { vac: VAC, o2: true, spo2: 96 }); towel.visible = true; restYank(); glove(STERILE);
        const kw = seg(u, 0.05, 0.35) * (1 - seg(u, 0.45, 0.55)), kl = seg(u, 0.55, 0.8) * (1 - seg(u, 0.9, 1));
        const P = hold.clone().lerp(CUP.clone().add(V(0, 6, 0)), kw).lerp(gel.position.clone().add(V(0, 6, 0)), kl);
        const tip = P.clone().add(V(0, -5 - 1 * kw, 1));
        drawCath({ P, tipFree: tip });
        placeBy(R, qGrip, POSES.grip, P, MID);
        placeBy(L, qValve, u > 0.15 && u < 0.4 ? POSES.pinch : POSES.grip, VALVE_AT.clone().add(V(0, 1, 0)), MID);
        vHole.material.color.set(u > 0.15 && u < 0.4 ? 0x22d3ee : 0x0b1220);
        dev.level = 3.4 + 0.3 * seg(u, 0.15, 0.4);
        lubeSheen.visible = u > 0.7;
        lubeSheen.position.copy(tip).add(P.clone().sub(tip).multiplyScalar(0.45)); lubeSheen.quaternion.setFromUnitVectors(V(0, 1, 0), P.clone().sub(tip).normalize());
      },
      tags: u => [u < 0.45 && ['Agua estéril: comprobar succión', CUP.clone().add(V(0, 10, 0))], u > 0.5 && ['Lubricar los primeros 5–8 cm', gel.position.clone().add(V(-2, 10, 0))]],
    },
    { // 9 introducir
      cam: CAM_FACE, dur: 7, inset: 8, insetLabel: 'Fosa nasal → faringe, sin succión',
      play(u) {
        Object.assign(dev, { vac: VAC, o2: true }); towel.visible = true; restYank(); glove(STERILE);
        dev.mask = 1 - seg(u, 0, 0.12);
        dev.spo2 = mix(96, 95, u);
        const dIn = 14 * seg(u, 0.15, 0.95);
        const stroke = (u * 5) % 1;
        const P = nostril.clone().addScaledVector(N, mix(6, 2, seg(stroke, 0.05, 0.8))).add(V(-0.6, 0, 0));
        drawCath({ dIn, P });
        placeBy(R, qPinch, POSES.pen, P, PINCH);
        R.root.rotateOnWorldAxis(N, Math.sin(u * 24) * 0.3);
        placeBy(L, qValve, POSES.grip, VALVE_AT.clone().add(V(0, 1, 0)), MID);
        lubeSheen.visible = false;
      },
      tags: u => [['Válvula abierta: sin succión', VALVE_AT.clone().add(V(0, 5, 0))], [`Introducido: ${Math.round(14 * seg(u, 0.15, 0.95))} cm · adulto 13–15`, nostril.clone().addScaledVector(N, 8).add(V(-4, 4, 0))], u > 0.3 && ['Paralela al paladar, girando', nostril.clone().add(V(-6, -5, 2))]],
    },
    { // 10 aspirar al retirar
      cam: CAM_FACE, dur: 7, inset: 9, insetLabel: 'Succión solo al retirar, girando',
      play(u) {
        Object.assign(dev, { vac: VAC, o2: true, mask: 0 }); towel.visible = true; restYank(); glove(STERILE);
        dev.spo2 = mix(95, 92, seg(u, 0.1, 1)); dev.hr = mix(96, 90, seg(u, 0.4, 1));
        const dIn = 14 * (1 - seg(u, 0.05, 0.95));
        const P = nostril.clone().addScaledVector(N, mix(2, 9, (u * 3) % 1)).add(V(-0.6, 0, 0));
        const c = dIn > 0.4 ? drawCath({ dIn, P }) : drawCath({ P, tipFree: nostril.clone().addScaledVector(N, 1) });
        placeBy(R, qPinch, POSES.pen, P, PINCH);
        R.root.rotateOnWorldAxis(N, Math.sin(u * 30) * 0.35);
        placeBy(L, qValve, POSES.pinch, VALVE_AT.clone().add(V(0, 1, 0)), MID);
        vHole.material.color.set(0x22d3ee);
        dev.level = 3.7 + 1.0 * seg(u, 0.1, 0.9);
        secrs.forEach((s, i) => { const k = (u * 3 + i / secrs.length) % 1; s.visible = !!c; if (c) s.position.copy(c.getPointAt(Math.min(0.99, Math.max(0, 0.05 + (k || 0) * 0.9)))); });
      },
      tags: u => [['Pulgar ocluye la válvula', VALVE_AT.clone().add(V(0, 5, 0))], [`Succión: ${Math.min(15, Math.round(u * 12))} s · máx. 15 s`, nostril.clone().addScaledVector(N, 10).add(V(-4, 4, 0)), u > 0.9 ? 'warn' : ''], spo2Tag()],
    },
    { // 11 reoxigenar
      cam: CAM_WORK, dur: 6,
      play(u) {
        Object.assign(dev, { vac: VAC, o2: true, level: 4.7 }); towel.visible = true; restYank(); glove(STERILE);
        vHole.material.color.set(0x0b1220); secrs.forEach(s => { s.visible = false; });
        dev.mask = seg(u, 0.05, 0.3);
        dev.spo2 = mix(92, 97, seg(u, 0.3, 0.9)); dev.hr = mix(90, 94, seg(u, 0.3, 0.9));
        placeBy(L, qMaskL, POSES.pinch, mask.position.clone().addScaledVector(N, 1.5).add(V(-3, 0, 0)), PINCH);
        const P = hold.clone();
        drawCath({ P, tipFree: P.clone().add(V(3, -3, 4)) });
        placeBy(R, qGrip, POSES.grip, P, MID);
        if (u > 0.4) L.root.visible = false;
      },
      tags: u => [['Mascarilla de vuelta', mask.position.clone().add(V(-4, 8, 0))], u > 0.4 && ['Otro pase: esperar 30–60 s, máx. 3', hold.clone().add(V(0, 10, 0))], spo2Tag()],
    },
    { // 12 evaluar y registrar
      cam: CAM_ALL, dur: 5,
      play() {
        Object.assign(dev, { vac: 0, o2: true, spo2: 97, hr: 92, level: 4.7, mask: 1 }); towel.visible = true; restYank(); hideCath(); cathPack.visible = false; glove(NITRILE);
        L.root.visible = false;
        stethOn(chest.clone().add(V(10, 0, 6)));
      },
      tags: () => [['Auscultar de nuevo', chest.clone().add(V(0, 8, 0))], ['Registrar cantidad, color, sangrado', CAN.clone().add(V(0, 14, 0))], spo2Tag()],
    },
  ];

  const out = SINTET.map((s, i) => {
    const st = steps[i], play = st.play;
    return { ...st, play: (u, dt, t) => { u = Number.isFinite(u) ? Math.min(1, Math.max(0, u)) : 0; R.root.visible = L.root.visible = false; if (i !== 0 && i !== 11) restSteth(); if (i < 6) { glove(NITRILE); hideCath(); } play(u, dt, t); }, t: s.t, d: s.d, porque: s.porque, fuente: s.f === 'nts' ? FUENTE_NTS : FUENTE_ORN };
  });
  reset();
  return { group, steps: out, reset, update, dev };
}
