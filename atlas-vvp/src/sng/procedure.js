// Técnica de instalación de una sonda nasogástrica, escena clínica 1:1 (centímetros).
// Pasos basados en NHS England (2016, 2019), BAPEN NGSIG y RCH Melbourne (2024).
import * as THREE from 'three';
import { createHand, POSES } from '../shared/hands.js';
import { seg, mix, orientHand, placeBy } from '../shared/procedure.js';
import { makeBed, makeSyringe, makeTray, makeGauze, labelTexture } from '../shared/props.js';
import { buildMannequin } from '../shared/mannequin.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);

// Tubo flexible que se rehace cuando cambia su trayecto.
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
      mesh.geometry = new THREE.TubeGeometry(curve, Math.max(24, pts.length * 14), r, 10, false);
      return curve;
    },
    get curve() { return curve; },
  };
}

function cupWithStraw() {
  const g = new THREE.Group();
  const glass = new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: 0.05, transmission: 0.92, thickness: 0.4, transparent: true, opacity: 0.55 });
  const cup = new THREE.Mesh(new THREE.CylinderGeometry(3.2, 2.6, 9, 32, 1, true), glass); cup.position.y = 4.5; g.add(cup);
  const water = new THREE.Mesh(new THREE.CylinderGeometry(3.0, 2.6, 5, 32), new THREE.MeshPhysicalMaterial({ color: 0xcfe9ff, roughness: 0.05, transmission: 0.7, thickness: 2, transparent: true, opacity: 0.6 }));
  water.position.y = 2.6; g.add(water);
  const straw = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 16, 12), new THREE.MeshStandardMaterial({ color: 0x3aa0e8, roughness: 0.5 }));
  straw.position.set(0.8, 9, 0); straw.rotation.z = -0.3; g.add(straw);
  g.userData.strawTop = V(0.8 + Math.sin(0.3) * 8, 9 + Math.cos(0.3) * 8, 0);
  g.traverse(o => { if (o.isMesh) o.castShadow = true; });
  return g;
}
function lubeTube() {
  const g = new THREE.Group();
  const body = new THREE.Mesh(new THREE.CylinderGeometry(1.4, 1.4, 9, 24), new THREE.MeshPhysicalMaterial({ color: 0xf2f6fa, roughness: 0.35, clearcoat: 0.5 }));
  body.rotation.z = Math.PI / 2; g.add(body);
  const lab = new THREE.Mesh(new THREE.CylinderGeometry(1.42, 1.42, 5, 24, 1, true), new THREE.MeshStandardMaterial({ map: labelTexture(['Lubricante', 'hidrosoluble']), roughness: 0.6 }));
  lab.rotation.z = Math.PI / 2; lab.rotation.x = Math.PI / 2; g.add(lab);
  const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.7, 0.9, 1.6, 16), new THREE.MeshStandardMaterial({ color: 0x2f7fd6, roughness: 0.4 }));
  cap.rotation.z = Math.PI / 2; cap.position.x = 5.2; g.add(cap);
  g.traverse(o => { if (o.isMesh) o.castShadow = true; });
  return g;
}
function phStrip() {
  const g = new THREE.Group();
  const s = new THREE.Mesh(new THREE.BoxGeometry(7, 0.08, 0.7), new THREE.MeshStandardMaterial({ color: 0xf6f6f0, roughness: 0.9 }));
  g.add(s);
  const padMat = new THREE.MeshStandardMaterial({ color: 0xe8d77a, roughness: 0.8 });
  const pad = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.12, 0.6), padMat); pad.position.x = 3; g.add(pad);
  g.userData.pad = padMat;
  return g;
}
function tape(w, l) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(l, 0.08, w), new THREE.MeshStandardMaterial({ color: 0xf4efe6, roughness: 0.9, transparent: true, opacity: 0.96 }));
  m.castShadow = true; return m;
}

// ---------------------------------------------------------------------------
export async function buildSngProcedure({ fr = 16, tipo = 'sump' } = {}) {
  const group = new THREE.Group();
  const bed = makeBed({ w: 140, d: 90 }); group.add(bed);
  // respaldo de la cama (paciente sentado)
  const back = new THREE.Mesh(new THREE.BoxGeometry(70, 70, 5), new THREE.MeshStandardMaterial({ color: 0xdfe6ec, roughness: 0.85 }));
  back.position.set(0, 34, -18); back.rotation.x = -0.12; back.receiveShadow = true; group.add(back);
  const pillow = new THREE.Mesh(new THREE.CapsuleGeometry(7, 26, 8, 24), new THREE.MeshStandardMaterial({ color: 0xf6f8fb, roughness: 0.95 }));
  pillow.rotation.z = Math.PI / 2; pillow.scale.set(1, 1, 0.55); pillow.position.set(0, 58, -13); pillow.receiveShadow = true; group.add(pillow);

  const M = buildMannequin();
  M.root.position.set(0, 60, 0);
  M.head.rotation.x = 0.1; // cabeza levemente hacia adelante, sin hiperextender
  group.add(M.root);
  group.updateMatrixWorld(true);
  const H = p => M.head.localToWorld(p.clone());
  const RT = p => M.root.localToWorld(p.clone());
  // lado derecho del paciente = −X (el paciente mira hacia +Z)
  const nostril = H(V(-0.48, -0.75, 9.9));
  const noseTip = H(M.P.noseTip);
  const ear = H(V(-7.9, -2.4, -0.6));
  const mouth = H(M.P.mouth);
  const xiph = RT(M.P.xiphoid);
  // punto sobre la piel de la cara: rayo desde delante (coordenadas locales de la cabeza) hacia atrás
  const ray = new THREE.Raycaster();
  function onSkin(x, y, lift = 0.12) {
    const from = H(V(x, y, 16)), to = H(V(x * 0.6, y, 0));
    ray.set(from, to.sub(from).normalize());
    const hit = ray.intersectObjects(M.head.children.filter(o => o.isMesh), false)[0];
    if (!hit) return { p: H(V(x, y, 8)), n: V(0, 0, 1) };
    const n = hit.face.normal.clone().transformDirection(hit.object.matrixWorld);
    return { p: hit.point.clone().addScaledVector(n, lift), n };
  }
  function stick(m, x, y, along) { // apoya la cinta sobre la piel, orientada en `along`
    const { p, n } = onSkin(x, y, 0.06);
    const a = along.clone().addScaledVector(n, -along.dot(n)).normalize();
    m.position.copy(p); m.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(a, n, new THREE.Vector3().crossVectors(a, n)));
  }
  const NEX = Math.round(noseTip.distanceTo(ear) + ear.distanceTo(xiph));

  // sonda
  const sump = tipo === 'sump';
  const tubeMat = new THREE.MeshPhysicalMaterial({ color: sump ? 0xeef4f7 : 0xf6f1e4, roughness: 0.18, clearcoat: 0.8, transmission: sump ? 0.35 : 0, thickness: 0.4 });
  const R = (fr / 3) / 20; // radio en cm
  const tube = flexTube(R, tubeMat); group.add(tube.mesh);
  const lubeMat = new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: 0.02, clearcoat: 1, transparent: true, opacity: 0, depthWrite: false });
  const lubeSkin = new THREE.Mesh(new THREE.CylinderGeometry(R * 1.35, R * 1.35, 10, 14, 1, true), lubeMat); group.add(lubeSkin);
  const markMat = new THREE.MeshStandardMaterial({ color: 0x111111, roughness: 0.6 });
  const mark = new THREE.Mesh(new THREE.CylinderGeometry(R * 1.12, R * 1.12, 0.5, 16), markMat); group.add(mark);
  const connector = new THREE.Mesh(new THREE.CylinderGeometry(R * 2.4, R * 1.6, 4, 18), new THREE.MeshPhysicalMaterial({ color: sump ? 0x2f80e0 : 0x8b5cf6, roughness: 0.35, clearcoat: 0.4 }));
  connector.castShadow = true; group.add(connector);

  // insumos (en la mesa auxiliar, al lado derecho del paciente)
  const TR = V(-40, 0.25, 22);
  const tray = makeTray({ w: 34, d: 22 }); tray.position.copy(TR); group.add(tray);
  const lube = lubeTube(); lube.position.copy(TR).add(V(-9, 1.7, -6)); lube.rotation.y = 0.3; group.add(lube);
  const cup = cupWithStraw(); group.add(cup);
  const syr = makeSyringe({ len: 12, r: 1.5, liquid: 0xe9d9a8, label: 'Jeringa enteral' }); group.add(syr.group);
  const strip = phStrip(); group.add(strip);
  const gauze = makeGauze(); gauze.scale.set(1.6, 1, 1.6); gauze.position.set(-18, 0.45, 24); group.add(gauze);
  const tapeNose = tape(1.4, 3.6), tapeCheek = tape(1.6, 5); group.add(tapeNose, tapeCheek);
  const cupRest = TR.clone().add(V(11, 0.3, -5)), syrRest = TR.clone().add(V(-6, 1.8, 5)), stripRest = TR.clone().add(V(4, 0.6, 8));

  // manos del profesional
  const RH = await createHand('right', { scale: 86 });
  const LH = await createHand('left', { scale: 86 });
  group.add(RH.root, LH.root);
  const hide = h => { h.root.visible = false; };
  const PINCH = ['thumb-tip', 'index-finger-tip'];
  const qTube = orientHand(RH, [0.35, -0.2, -1], [-0.2, -1, 0.15]);
  const qTubeL = orientHand(LH, [-0.25, -0.2, -1], [0.2, -1, 0.15]);
  const qCup = orientHand(LH, [0.35, 0.15, -1], [1, 0, 0.2]);
  const qSyr = orientHand(RH, [0.6, -0.3, -0.7], [0.1, -1, -0.2]);
  const qStrip = orientHand(LH, [1, -0.1, -0.3], [0, -1, 0]);
  const qHyR = orientHand(RH, [-0.6, 0.5, -0.6], [0.7, 0.2, -0.6]);
  const qHyL = orientHand(LH, [0.6, 0.5, -0.6], [-0.7, 0.2, -0.6]);

  // trayecto externo de la sonda: `din` cm introducidos; G = punto donde la toma la mano
  const OUT = V(0, -0.15, 1).normalize(); // sale de la narina hacia adelante (el piso nasal es casi horizontal)
  let tubeState = { pts: [], tip: null };
  function tubeFrom(din, G, slackSide = -1) {
    const pts = [];
    if (din >= 0) { pts.push(nostril.clone()); pts.push(nostril.clone().addScaledVector(OUT, 1.5)); }
    else { const t = nostril.clone().addScaledVector(OUT, -din); pts.push(t); pts.push(t.clone().addScaledVector(OUT, 1.5)); }
    pts.push(G.clone());
    const d = G.clone().add(V(slackSide * 6, -10, 6));
    pts.push(d, d.clone().add(V(slackSide * 4, -14, 2)), d.clone().add(V(slackSide * 8, -24, -4)));
    return pts;
  }
  function drawTube(pts, din, showMark = true) {
    const c = tube.set(pts); tube.mesh.visible = true;
    const Ltot = c.getLength();
    // marca de la medición NEX en la sonda
    const dm = NEX - Math.max(0, din);
    mark.visible = showMark && dm >= 0 && dm < Ltot;
    if (mark.visible) { const u = dm / Ltot; mark.position.copy(c.getPointAt(u)); mark.quaternion.setFromUnitVectors(V(0, 1, 0), c.getTangentAt(u)); }
    const end = c.getPointAt(1), tg = c.getTangentAt(1);
    connector.position.copy(end).addScaledVector(tg, 2); connector.quaternion.setFromUnitVectors(V(0, 1, 0), tg); connector.visible = true;
    tubeState = { c, Ltot };
    return c;
  }
  const orbit = (tgt, dist, az, el) => { const a = az * Math.PI / 180, e = el * Math.PI / 180; return [[tgt[0] + dist * Math.sin(a) * Math.cos(e), tgt[1] + dist * Math.sin(e), tgt[2] + dist * Math.cos(a) * Math.cos(e)], tgt]; };
  // desplaza el objetivo hacia la derecha de la cámara (deja libre la ventana superior derecha)
  const shift = (t, az, k) => { const a = az * Math.PI / 180; return [t[0] + Math.cos(a) * k, t[1], t[2] - Math.sin(a) * k]; };
  const FACE = [noseTip.x - 2, noseTip.y - 3, noseTip.z];
  const CAM_FACE = orbit(shift(FACE, -48, -6), 50, -48, 10);

  function reset() {
    hide(RH); hide(LH); RH.ghost(false); LH.ghost(false); cup.visible = true; syr.group.visible = true;
    tube.mesh.visible = false; mark.visible = false; connector.visible = false; lubeMat.opacity = 0; lubeSkin.visible = false;
    cup.position.copy(cupRest); cup.rotation.set(0, 0, 0);
    syr.group.position.copy(syrRest); syr.group.rotation.set(0, 0.5, 0); syr.setFill(0);
    strip.position.copy(stripRest); strip.rotation.set(0, 0.2, 0); strip.userData.pad.color.set(0xe8d77a);
    tapeNose.visible = false; tapeCheek.visible = false;
    M.head.rotation.x = 0.1;
    drawCoiled();
  }
  // sonda enrollada en la bandeja (antes de usarla)
  function drawCoiled() {
    const pts = []; const c0 = TR.clone().add(V(-2, 1.2, 0));
    for (let i = 0; i <= 40; i++) { const a = i / 40 * Math.PI * 4.2; const r = 6 - i * 0.04; pts.push(c0.clone().add(V(Math.cos(a) * r, 0.25 + i * 0.012, Math.sin(a) * r * 0.7))); }
    drawTube(pts, -999, false); mark.visible = false;
  }

  // sonda fijada: sale de la narina, baja junto al ala (sin tocarla) y va pegada a la mejilla
  function fixedPath(end) {
    const c1 = onSkin(-1.6, -2.1, R + 0.15).p, c2 = onSkin(-3.4, -2.7, R + 0.12).p, c3 = onSkin(-5.2, -3.2, R + 0.12).p;
    const pts = [nostril.clone(), nostril.clone().addScaledVector(OUT, 0.7).add(V(-0.2, -0.5, 0)), c1, c2, c3];
    const e = end || c3.clone().add(V(-10, -30, -2));
    pts.push(c3.clone().add(V(-2.5, -6, 0.5)), c3.clone().lerp(e, 0.6).add(V(-1, 0, 2)), e);
    return pts;
  }
  const tagFace = () => noseTip.clone().add(V(0, 2.4, 1));
  const G0 = nostril.clone().add(V(-1.6, -1.8, 6.5)); // toma de la sonda a ~7 cm de la narina
  const steps = [
    {
      t: 'Verificar, identificar y preparar',
      d: 'Confirmar la indicación y el tipo de sonda, identificar al paciente, explicar el procedimiento y acordar una señal para detenerse. Reunir: sonda del calibre indicado, lubricante hidrosoluble, vaso con agua y bombilla (si puede tragar), jeringa enteral, tiras de pH, fijación y guantes.',
      porque: 'La sonda de descompresión (doble lumen, PVC) y la de alimentación (fina, poliuretano) tienen usos distintos. Tener todo a mano evita soltar la sonda a medio camino.',
      fuente: 'NHS England 2016; RCH 2024',
      cam: orbit([-26, 16, 16], 135, -34, 32), dur: 4,
      play() {},
      tags: () => [['Sonda ' + fr + ' Fr', TR.clone().add(V(-2, 3.5, 0))], ['Lubricante hidrosoluble', lube.position.clone().add(V(0, 3, 0))], ['Agua y bombilla', cupRest.clone().add(V(0, 18, 0))], ['Jeringa enteral', syrRest.clone().add(V(4, 3, 0))], ['Tiras de pH', stripRest.clone().add(V(0, 2, 0))]],
    },
    {
      t: 'Higiene de manos y guantes',
      d: 'Higiene de manos con solución alcohólica y guantes limpios de un solo uso. Es una técnica limpia, no estéril.',
      porque: 'El tubo digestivo no es estéril, pero las manos llevan microorganismos de un paciente a otro. Los guantes también protegen de las secreciones.',
      fuente: 'RCH 2024',
      cam: orbit([-30, 40, 30], 70, -30, 14), dur: 3.5,
      play(u) {
        const w = Math.sin(u * Math.PI * 8) * 1.2;
        placeBy(RH, qHyR, POSES.flat, V(-29 + w, 40, 32), ['middle-finger-phalanx-proximal']);
        placeBy(LH, qHyL, POSES.flat, V(-31 - w, 40, 32.6), ['middle-finger-phalanx-proximal']);
      },
    },
    {
      t: 'Valorar las narinas y posicionar',
      d: 'Revisar ambas narinas y elegir la más permeable (alternar si se reinstala). Paciente sentado, sin hiperextender el cuello, con la cabeza levemente hacia adelante.',
      porque: 'La fractura de base de cráneo o el trauma facial grave contraindican la vía nasal: la sonda podría seguir un trayecto falso. La cabeza levemente hacia adelante ayuda a cerrar la epiglotis y abrir el esófago.',
      fuente: 'RCH 2024',
      cam: orbit(shift(FACE, -62, -6), 62, -62, 6), dur: 4,
      play(u) {
        M.head.rotation.x = mix(-0.05, 0.1, seg(u, 0.3, 0.8));
      },
      tags: u => [['Narinas permeables', tagFace()], u > 0.5 && ['Cabeza levemente hacia adelante', H(V(0, 10, 2)).add(V(0, 2, 0))]],
    },
    {
      t: 'Medir la longitud (NEX)',
      d: 'Con la misma sonda: punta de la nariz → lóbulo de la oreja → apéndice xifoides. Marcar esa longitud en la sonda.',
      porque: 'Es solo una guía inicial. La medición NEX tiende a quedar corta y dejar los orificios en el esófago: por eso la posición siempre se confirma después.',
      fuente: 'BAPEN NGSIG; Taylor et al. 2020',
      cam: orbit(shift([noseTip.x - 4, noseTip.y - 20, noseTip.z - 4], -50, -6), 118, -50, 8), dur: 6,
      inset: 1, insetLabel: 'NEX: una guía, no una confirmación',
      play(u) {
        const k1 = seg(u, 0.1, 0.45), k2 = seg(u, 0.5, 0.9);
        const a = noseTip.clone().add(V(0, 0, 0.4));
        const pL = k2 > 0 ? ear.clone().lerp(xiph.clone().add(V(0, 0, 0.5)), k2) : ear.clone().add(V(-0.5, 0, 0)).lerp(ear.clone().add(V(-0.6, 0, 0)), k1);
        const pts = [a];
        if (k1 > 0) pts.push(a.clone().lerp(ear.clone().add(V(-0.6, 0, 0)), Math.min(1, k1 * 1.02)));
        if (k2 > 0) { pts.push(ear.clone().add(V(-0.6, 0, 0))); pts.push(pL); }
        if (pts.length < 2) pts.push(a.clone().add(V(-2, -2, 2)));
        const tail = pts[pts.length - 1];
        pts.push(tail.clone().add(V(-4, -6, 6)), tail.clone().add(V(-8, -16, 4)));
        drawTube(pts, -999, false);
        mark.visible = k2 > 0.98; if (mark.visible) { mark.position.copy(xiph).add(V(0, 0, 0.6)); mark.quaternion.setFromUnitVectors(V(0, 1, 0), V(1, 0, 0)); }
        placeBy(RH, qTube, POSES.pinch, a.clone().add(V(-0.6, -0.3, 0.6)), PINCH);
        placeBy(LH, qTubeL, POSES.pinch, (k1 > 0 ? pts[pts.length - 3] : a).clone().add(V(-0.4, 0, 0.5)), PINCH);
        RH.ghost(true); LH.ghost(true);
      },
      tags: u => [u > 0.15 && ['Punta de la nariz', noseTip.clone().add(V(0, 1.6, 1.5))], u > 0.4 && ['Lóbulo de la oreja', ear.clone().add(V(-1, 1.5, 0))], u > 0.85 && [`Xifoides · NEX ≈ ${NEX} cm`, xiph.clone().add(V(0, 2, 1))]],
    },
    {
      t: 'Lubricar la punta',
      d: 'Lubricar los primeros centímetros con lubricante hidrosoluble o agua.',
      porque: 'Nunca un lubricante oleoso (vaselina): si se aspira durante la inserción puede causar una neumonía por aspiración.',
      fuente: 'RCH 2024',
      cam: orbit([-29, 32, 21], 62, -32, 28), dur: 3.5,
      play(u) {
        const tip = V(-30, 32, 22);
        const G = tip.clone().add(V(-3, 0.5, 7));
        const pts = [tip, tip.clone().add(V(-1, 0.2, 3)), G, G.clone().add(V(-4, -6, 4)), G.clone().add(V(-6, -16, 2))];
        drawTube(pts, -999, false);
        placeBy(RH, qTube, POSES.pinch, G, PINCH);
        lube.position.copy(tip).add(V(4.5, 0.3, -1.5)); lube.rotation.set(0, 0.5, 0);
        placeBy(LH, qCup, POSES.grip, lube.position.clone().add(V(-1, 0, 1)), ['thumb-tip', 'middle-finger-tip']);
        lubeSkin.visible = true; lubeSkin.position.copy(tip).add(V(-0.3, 0.1, 1.3)); lubeSkin.quaternion.setFromUnitVectors(V(0, 1, 0), V(-0.3, 0.05, 1).normalize()); lubeSkin.scale.y = 0.3;
        lubeMat.opacity = 0.65 * seg(u, 0.3, 0.7);
        RH.ghost(false); LH.ghost(false);
      },
      tags: u => [u > 0.5 && ['Solo hidrosoluble', V(-30, 35, 22)]],
    },
    {
      t: 'Introducir por la narina',
      d: 'Introducir la punta hacia atrás, paralela al piso de la fosa nasal (no hacia arriba), hasta la nasofaringe. Si hay resistencia, no forzar: girar suavemente o probar la otra narina.',
      porque: 'El piso de la fosa nasal va casi horizontal hacia atrás: apuntar hacia arriba choca con los cornetes, duele y sangra.',
      fuente: 'RCH 2024',
      cam: CAM_FACE, dur: 5,
      inset: 4, insetLabel: 'Paralela al piso de la fosa nasal',
      play(u) {
        lube.position.copy(TR).add(V(-9, 1.7, -6)); lube.rotation.set(0, 0.3, 0);
        const din = mix(-4, 10, seg(u, 0.1, 0.95));
        const G = G0.clone().addScaledVector(OUT, Math.max(-4, -din * 0.25) + 1);
        drawTube(tubeFrom(din, G), din);
        placeBy(RH, qTube, POSES.pinch, G, PINCH); RH.ghost(false);
        hide(LH);
      },
      tags: u => [u > 0.3 && ['Hacia atrás, no hacia arriba', nostril.clone().add(V(-1, -2.4, 3))]],
    },
    {
      t: 'Tragar y avanzar',
      d: 'Pedir al paciente que trague (sorbos de agua con bombilla si está permitido) y avanzar la sonda con cada deglución hasta la marca.',
      porque: 'Al tragar, la epiglotis cubre la laringe y el esófago se abre: la sonda sigue el camino digestivo.',
      fuente: 'RCH 2024; NHS England 2016',
      cam: orbit(shift(FACE, -40, -6), 58, -40, 6), dur: 7,
      inset: 5, insetLabel: 'La epiglotis cierra la laringe al tragar',
      play(u) {
        const n = 4, f = u * n, cyc = f % 1, sw = Math.floor(f);
        const din = Math.min(NEX, 10 + (NEX - 10) * ((sw + seg(cyc, 0.35, 0.8)) / n));
        const slide = seg(cyc, 0.35, 0.8) * 4 - (cyc > 0.85 ? seg(cyc, 0.85, 1) * 4 : 0);
        const G = G0.clone().addScaledVector(OUT, 1 - slide);
        drawTube(tubeFrom(din, G), din);
        placeBy(RH, qTube, POSES.pinch, G, PINCH);
        // vaso con bombilla al lado izquierdo de la boca
        cup.visible = true;
        const sip = cyc < 0.4 ? seg(cyc, 0, 0.2) : 1 - seg(cyc, 0.75, 0.95);
        cup.rotation.set(-0.2, 0.5, 0.12); cup.position.set(0, 0, 0); cup.updateMatrixWorld(true);
        const st = cup.localToWorld(cup.userData.strawTop.clone());
        const aim = mouth.clone().add(V(0.9, 0.1, mix(3.5, 0.3, sip)));
        cup.position.copy(aim.sub(st)); cup.updateMatrixWorld(true);
        placeBy(LH, qCup, POSES.grip, cup.localToWorld(V(-3.3, 4.5, 0.5)), ['thumb-tip', 'middle-finger-tip']);
        RH.ghost(false); LH.ghost(false);
        tubeState.swallow = cyc > 0.25 && cyc < 0.6;
      },
      tags: u => { const cyc = (u * 4) % 1; return [cyc > 0.25 && cyc < 0.6 && ['Traga: avanza', nostril.clone().add(V(-1, 2, 4))], u > 0.95 && [`Hasta la marca (${NEX} cm)`, nostril.clone().add(V(-1, -2.5, 3))]]; },
    },
    {
      t: 'Si tose o hay distrés: detener',
      d: 'Detener el avance de inmediato y retirar la sonda hasta la nasofaringe; dejar descansar y reintentar. Revisar la boca: la sonda puede estar enrollada.',
      porque: 'La tos y el distrés sugieren vía aérea, pero su ausencia no asegura nada: con compromiso de conciencia puede no haber tos aunque la sonda esté en el pulmón.',
      fuente: 'RCH 2024; NHS England 2016',
      cam: orbit(shift(FACE, -40, -6), 58, -40, 6), dur: 4.5,
      inset: 6, insetLabel: 'Enrollada en la faringe: retirar y reintentar',
      play(u) {
        cup.visible = true; cup.position.copy(cupRest); cup.rotation.set(0, 0, 0);
        hide(LH);
        const din = mix(NEX, 12, seg(u, 0.35, 0.85));
        const G = G0.clone().addScaledVector(OUT, 1 + seg(u, 0.35, 0.85) * 5);
        drawTube(tubeFrom(din, G), din);
        placeBy(RH, qTube, POSES.pinch, G, PINCH);
      },
      tags: u => [u < 0.4 && ['Tos · arcadas · cianosis', mouth.clone().add(V(0, -2, 4)), 'warn'], u > 0.4 && ['Retirar hasta la nasofaringe', nostril.clone().add(V(-1, -2.5, 4))]],
    },
    {
      t: 'Fijar y registrar la marca',
      d: 'Con la sonda en la marca, fijarla a la nariz y la mejilla sin que el tubo presione el ala nasal. Registrar el número en cm a la salida de la narina.',
      porque: 'La presión sobre el ala nasal produce lesiones por presión. La marca registrada permite detectar desplazamientos, aunque no los descarta.',
      fuente: 'RCH 2024; NHS England 2016',
      cam: orbit(shift(FACE, -52, -6), 40, -52, 8), dur: 5,
      inset: 7, insetLabel: 'Punta y orificios en el estómago',
      play(u) {
        hide(LH);
        const pts = fixedPath();
        drawTube(pts, NEX);
        tapeNose.visible = u > 0.25; stick(tapeNose, 0, 1.2, V(0, 1, 0));
        tapeCheek.visible = u > 0.6; stick(tapeCheek, -4.2, -2.9, V(-1, -0.25, 0));
        if (u < 0.8) placeBy(RH, qTube, POSES.pinch, H(V(-3.2, -2.6, 9.6)), PINCH); else hide(RH);
        RH.ghost(true);
      },
      tags: u => [u > 0.3 && ['Sin presión sobre el ala nasal', nostril.clone().add(V(-1, 1.6, 2))], u > 0.65 && [`Registrar: ${NEX} cm en la narina`, H(V(-5, -6, 8)).add(V(-2, -2, 2))]],
    },
    {
      t: 'Confirmar la posición antes de usar',
      d: 'Aspirar con jeringa enteral y medir el pH en una tira graduada: entre 1 y 5,5 se puede usar. Si no hay aspirado o el pH es mayor, no usar la sonda y pedir radiografía. Nada entra por la sonda antes de confirmar.',
      porque: 'Introducir líquidos o medicamentos en la vía respiratoria por una sonda mal ubicada es un "Never Event". Auscultar aire ("whoosh"), el papel tornasol o las burbujas no sirven.',
      fuente: 'NHS England 2016 y 2019 (Patient Safety Alert)',
      cam: orbit([-10, 28, 17], 58, -38, 20), dur: 8,
      inset: 8, insetLabel: 'pH 1–5,5 o radiografía: estómago',
      play(u) {
        tapeNose.visible = true; tapeCheek.visible = true;
        const end = V(-9, 31, 15);
        const pts = fixedPath(end);
        const c = drawTube(pts, NEX);
        const tg = c.getTangentAt(1).normalize();
        const qAlong = new THREE.Quaternion().setFromUnitVectors(V(1, 0, 0), tg);
        // 1) conectar y aspirar
        const k = seg(u, 0.04, 0.2), off = seg(u, 0.5, 0.62);
        const onTube = connector.position.clone().addScaledVector(tg, 2.2);
        const pad = V(-12.5, 26.5, 19);
        const qDrip0 = new THREE.Vector3(0.15, -1, 0.1).normalize();
        const overStrip = pad.clone().addScaledVector(qDrip0, -(syr.len + 1.6));
        const sp = onTube.clone().lerp(overStrip, off);
        syr.group.position.lerpVectors(syrRest, sp, k);
        const qRest = new THREE.Quaternion().setFromEuler(new THREE.Euler(0, 0.5, 0));
        const qDrip = new THREE.Quaternion().setFromUnitVectors(V(1, 0, 0), qDrip0);
        syr.group.quaternion.copy(qRest).slerp(qAlong, k).slerp(qDrip, off);
        syr.setFill(seg(u, 0.24, 0.42) * 0.22 - seg(u, 0.66, 0.74) * 0.05);
        syr.group.updateMatrixWorld(true);
        placeBy(RH, qSyr, POSES.grip, syr.group.localToWorld(V(5, 0, 0)), ['thumb-tip', 'middle-finger-tip']);
        // 2) gota sobre la tira de pH (la sostiene la otra mano)
        const k2 = seg(u, 0.42, 0.56);
        strip.position.lerpVectors(stripRest, pad.clone().add(V(-3, -0.2, 0)), k2); strip.rotation.set(0, mix(0.2, 0, k2), 0);
        strip.userData.pad.color.lerpColors(new THREE.Color(0xe8d77a), new THREE.Color(0xe0633a), seg(u, 0.72, 0.84));
        strip.updateMatrixWorld(true);
        if (u > 0.42) placeBy(LH, qStrip, POSES.pinch, strip.localToWorld(V(-3.2, 0, 0)), PINCH); else hide(LH);
        RH.ghost(false); LH.ghost(false);
      },
      tags: u => [u > 0.24 && u < 0.5 && ['Aspirar unos mL', connector.position.clone().add(V(0, 3, 0))], u > 0.84 && ['pH 4: en rango (1–5,5)', strip.localToWorld(V(3, 0.5, 0)).add(V(0, 1, 0))], u > 0.84 && ['No auscultar el aire ("whoosh")', H(V(0, 6, 9)).add(V(0, 3, 0)), 'warn']],
    },
  ];
  reset();
  return { group, steps, reset, update() {}, NEX };
}
