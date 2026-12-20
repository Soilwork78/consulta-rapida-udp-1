import * as THREE from 'three';

// ===========================================================================
// Anatomía en corte sagital (unidades: mm; +x anterior, +y craneal). Esquemática.
// ===========================================================================
const V = (x, y, z = 0) => new THREE.Vector3(x, y, z);
const NOSTRIL = V(100, 0), NOSE = V(116, 6), EAR = V(-58, -36, 30), XIPH = V(96, -330);

function shape(pts) { const s = new THREE.Shape(); s.moveTo(pts[0][0], pts[0][1]); for (let i = 1; i < pts.length; i++) s.lineTo(pts[i][0], pts[i][1]); return s; }
function smoothShape(pts, n = 160) {
  const c = new THREE.CatmullRomCurve3(pts.map(p => V(p[0], p[1])), true, 'centripetal');
  return shape(c.getSpacedPoints(n).map(p => [p.x, p.y]));
}
function slab(sh, z, depth, m) {
  const g = new THREE.ExtrudeGeometry(sh, { depth, bevelEnabled: false, curveSegments: 24 });
  g.translate(0, 0, z - depth / 2);
  return new THREE.Mesh(g, m);
}
function band(pts, w, z, depth, m) {
  // banda (conducto) de ancho w a lo largo de una curva 2D
  const c = new THREE.CatmullRomCurve3(pts.map(p => V(p[0], p[1])), false, 'centripetal');
  const P = c.getSpacedPoints(80), L = [], R = [];
  P.forEach((p, i) => {
    const t = c.getTangentAt(i / 80); const n = V(-t.y, t.x).multiplyScalar(w / 2);
    L.push([p.x + n.x, p.y + n.y]); R.push([p.x - n.x, p.y - n.y]);
  });
  return slab(shape(L.concat(R.reverse())), z, depth, m);
}
const M = (c, o = {}) => new THREE.MeshPhysicalMaterial({ color: c, roughness: 0.55, clearcoat: 0.2, side: THREE.DoubleSide, ...o });

// trayectos del tubo (desde la narina)
const COMMON = [[100, 0], [70, 1], [40, 0], [16, -3], [1, -12], [-7, -30], [-9, -60]];
const ROUTES = {
  eso: COMMON.concat([[-8, -95], [-10, -140], [-14, -220], [-13, -290], [-8, -345], [-1, -372], [20, -392], [44, -405], [60, -428], [58, -456], [40, -474], [18, -480]]),
  air: COMMON.concat([[2, -92], [14, -108], [20, -150], [22, -200], [22, -245], [17, -270], [10, -300], [4, -330], [-2, -350]]),
  coil: COMMON.concat([[-8, -80], [-2, -100], [14, -96], [16, -76], [4, -64], [-8, -78], [-10, -110], [-12, -170], [-14, -220], [-13, -260]]),
};
const EXT = [[100, 0], [112, -6], [120, -18], [128, -40], [140, -70], [150, -110], [156, -150]];

export function createAnatomyScene() {
  const group = new THREE.Group();
  const body = new THREE.Group(); group.add(body); // rota con la cabecera
  const st = { d: 0, route: 'eso', fr: 16, ext: 1, nex: 0, lube: 0, swallow: 0, xray: 0, whoosh: 0, ph: 0, phVal: 3, angle: 90, reflux: 0, nose: 0, ptx: 0, secure: 0, cough: 0, tube: 1, look: 0 };

  // --- materiales
  const skinM = M(0xe8b9a0, { transparent: true, opacity: 0.22, depthWrite: false });
  const tissueM = M(0x9b4d5a, { transparent: true, opacity: 0.35, depthWrite: false });
  const airM = M(0x101a2e, { roughness: 0.9 });
  const mucM = M(0xd46a7e);
  const esoM = M(0xc0546b);
  const lungM = M(0xf0a8b8, { transparent: true, opacity: 0.35, depthWrite: false });
  const boneM = M(0xe9e2cf, { roughness: 0.7 });
  const stomM = M(0xd97a8a);
  const fluidM = M(0xd9c25a, { transparent: true, opacity: 0.8 });
  const tongueM = M(0xc8566a);
  const all = [];
  const add = (m, kind) => { m.userData.kind = kind; body.add(m); all.push(m); return m; };

  // silueta
  add(slab(smoothShape([[60, 150], [98, 118], [104, 60], [118, 8], [104, -8], [106, -30], [98, -50], [94, -72], [60, -100], [66, -140], [104, -200], [112, -260], [100, -330], [108, -420], [100, -520], [-118, -520], [-112, -330], [-96, -150], [-56, -96], [-90, -40], [-112, 40], [-80, 130], [-20, 160]]), -40, 4, skinM), 'skin');
  // cavidad nasal y faringe (aire)
  add(band([[104, 4], [70, 8], [36, 8], [12, 2], [-4, -14], [-10, -40], [-10, -70], [-8, -96]], 16, 0, 6, airM), 'air');
  // paladar duro
  add(band([[92, -14], [60, -12], [26, -12]], 6, 1, 8, boneM), 'bone');
  // lengua
  add(slab(smoothShape([[88, -26], [60, -20], [24, -24], [6, -44], [4, -70], [24, -84], [60, -70], [84, -46]]), 0, 10, tongueM), 'tongue');
  // epiglotis
  const epi = add(band([[2, -78], [8, -88], [6, -96]], 3, 2, 8, M(0xf2c9a0)), 'epi');
  // laringe y tráquea
  add(band([[6, -92], [14, -108], [20, -150], [22, -200], [22, -245]], 18, 0, 6, airM), 'air');
  for (let y = -115; y > -240; y -= 12) { const r = add(band([[10, y], [32, y + 2]], 3, 3, 4, boneM), 'ring'); r.position.x = (y + 115) * -0.03; }
  // bronquio derecho
  add(band([[22, -245], [15, -275], [6, -310], [-2, -350]], 12, 0, 6, airM), 'air');
  // pulmón
  const lung = add(slab(smoothShape([[70, -150], [96, -220], [96, -330], [60, -360], [-20, -365], [-76, -340], [-84, -240], [-56, -160], [10, -140]]), -14, 4, lungM), 'lung');
  // esófago
  add(band([[-8, -92], [-10, -140], [-14, -220], [-13, -290], [-8, -345], [-1, -372]], 12, -2, 6, esoM), 'eso');
  // diafragma
  add(band([[-110, -380], [-60, -350], [0, -342], [60, -345], [104, -370]], 5, 0, 30, M(0xa1414f, { transparent: true, opacity: 0.6 })), 'diaph');
  // estómago
  add(slab(smoothShape([[-6, -366], [20, -380], [56, -390], [80, -420], [78, -470], [50, -500], [10, -498], [-10, -470], [4, -440], [24, -420], [8, -396]]), -3, 10, stomM), 'stomach');
  const fluid = add(slab(smoothShape([[14, -470], [70, -462], [66, -486], [44, -496], [14, -492]]), 3, 4, fluidM), 'fluid');
  // columna y esternón
  for (let i = 0; i < 26; i++) {
    const y = -40 - i * 18, x = -52 - Math.sin(i / 25 * Math.PI) * 14 + (i < 6 ? i * 2 : 12);
    const v = add(new THREE.Mesh(new THREE.BoxGeometry(24, 13, 20), boneM), 'bone'); v.position.set(x, y, -10);
  }
  add(band([[74, -150], [94, -220], [100, -300], [96, -330]], 7, 6, 10, boneM), 'bone');
  const xiph = add(new THREE.Mesh(new THREE.SphereGeometry(5, 16, 10), M(0xfde68a, { emissive: 0x6b5a10 })), 'xiph'); xiph.position.copy(XIPH).setZ(12);
  // costillas (para la radiografía)
  for (let i = 0; i < 9; i++) { const y = -150 - i * 24; add(band([[-70, y + 10], [-20, y - 10], [40, y - 16], [92, y - 26]], 4, -18, 3, boneM), 'rib'); }
  // oreja (lateral, marca de referencia para NEX)
  const ear = add(new THREE.Mesh(new THREE.TorusGeometry(12, 4, 10, 30), M(0xe8b9a0)), 'ear'); ear.position.copy(EAR); ear.scale.set(0.7, 1.4, 1);
  // ala nasal (lesión por presión)
  const ala = add(new THREE.Mesh(new THREE.SphereGeometry(9, 20, 12), M(0xe8b9a0)), 'ala'); ala.position.set(106, 8, 10); ala.scale.set(1, 0.7, 0.6);

  // --- tubo
  const tubeM = M(0xf8fafc, { roughness: 0.25, clearcoat: 0.8 });
  const lineM = M(0x3b82f6, { emissive: 0x000000 });
  let tube = null, extTube = null, curves = {}, lastKey = '';
  for (const k in ROUTES) curves[k] = new THREE.CatmullRomCurve3(ROUTES[k].map(p => V(p[0], p[1], 2)), false, 'centripetal');
  const extCurve = new THREE.CatmullRomCurve3(EXT.map(p => V(p[0], p[1], 6)), false, 'centripetal');
  const lens = Object.fromEntries(Object.entries(curves).map(([k, c]) => [k, c.getLength()]));
  const conn = new THREE.Mesh(new THREE.CylinderGeometry(5, 3, 18, 20), M(0x7c3aed)); body.add(conn);
  const tape = new THREE.Mesh(new THREE.BoxGeometry(26, 16, 2), M(0xf5f5f4, { transparent: true, opacity: 0.85 })); tape.position.set(116, -12, 14); tape.rotation.z = -0.5; body.add(tape);

  function buildTube() {
    const c = curves[st.route], len = lens[st.route];
    const d = Math.max(0.5, Math.min(st.d, len));
    const key = st.route + d.toFixed(0) + st.fr;
    if (key === lastKey) return; lastKey = key;
    const n = Math.max(4, Math.round(d / 4));
    const pts = []; for (let i = 0; i <= n; i++) pts.push(c.getPointAt((d * i / n) / len));
    const cc = new THREE.CatmullRomCurve3(pts);
    const r = Math.max(1.4, st.fr / 6);
    if (tube) { body.remove(tube); tube.geometry.dispose(); }
    tube = new THREE.Mesh(new THREE.TubeGeometry(cc, n * 2, r, 10), tubeM); tube.userData.kind = 'tube'; body.add(tube);
    if (!extTube) { extTube = new THREE.Mesh(new THREE.TubeGeometry(extCurve, 60, r, 10), tubeM); body.add(extTube); }
    const e = extCurve.getPointAt(1); conn.position.copy(e).add(V(0, -9, 0));
  }
  function tipPos(out = V()) { const c = curves[st.route]; return out.copy(c.getPointAt(Math.min(1, Math.max(0, st.d) / lens[st.route]))); }
  function regionAt(route, s) {
    // región anatómica de la punta a una longitud s (mm) desde la narina
    const p = curves[route].getPointAt(Math.min(1, s / lens[route]));
    if (s < 95) return 'fosa nasal';
    if (route === 'air' && p.y < -92) return p.y < -248 ? 'bronquio' : 'tráquea';
    if (p.y > -95) return 'faringe';
    if (p.y > -360) return 'esófago';
    if (p.y > -400 && p.x < 30) return 'unión esofagogástrica (cardias)';
    return 'estómago';
  }

  // --- extras: NEX, ondas del "whoosh", aspirado/pH, aire de neumotórax, reflujo
  const nexM = new THREE.LineDashedMaterial({ color: 0xfde047, dashSize: 8, gapSize: 5 });
  const nexL = new THREE.Line(new THREE.BufferGeometry().setFromPoints([NOSE.clone().setZ(30), EAR, XIPH.clone().setZ(30)]), nexM); nexL.computeLineDistances(); body.add(nexL);
  const waves = new THREE.Group(); body.add(waves);
  for (let i = 0; i < 3; i++) { const w = new THREE.Mesh(new THREE.TorusGeometry(10, 1.2, 6, 40), new THREE.MeshBasicMaterial({ color: 0x7dd3fc, transparent: true, opacity: 0.8 })); waves.add(w); }
  waves.position.set(110, -390, 20);
  const steth = new THREE.Mesh(new THREE.CylinderGeometry(10, 10, 6, 24), M(0x94a3b8, { metalness: 0.7 })); steth.rotation.x = Math.PI / 2; body.add(steth); steth.position.set(112, -390, 16);
  const ptxM = M(0x0b1220, { transparent: true, opacity: 0.0 });
  const ptx = new THREE.Mesh(new THREE.ExtrudeGeometry(smoothShape([[86, -200], [96, -260], [94, -330], [80, -340], [84, -270], [76, -210]]), { depth: 6, bevelEnabled: false }), ptxM); ptx.position.z = -9; body.add(ptx);
  const NR = 40; const refl = new THREE.InstancedMesh(new THREE.SphereGeometry(2.6, 10, 8), M(0xd9c25a, { emissive: 0x3a3000 }), NR); body.add(refl);
  const coughFx = new THREE.Group(); body.add(coughFx);
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), sc = new THREE.Vector3(), tv = V();
  const esoUp = new THREE.CatmullRomCurve3([[-2, -372], [-8, -345], [-13, -290], [-14, -220], [-10, -140], [-8, -96], [-4, -84], [4, -92], [14, -108], [20, -150]].map(p => V(p[0], p[1], 4)));

  // radiografía: cambia materiales
  const saved = new Map();
  let lastX = -1;
  function setXray(on) {
    if (on === lastX) return; lastX = on;
    for (const m of all) {
      if (!saved.has(m)) saved.set(m, m.material);
      const k = m.userData.kind;
      if (!on) { m.material = saved.get(m); continue; }
      const bone = ['bone', 'rib', 'xiph'].includes(k);
      m.material = bone ? new THREE.MeshBasicMaterial({ color: 0xe5e7eb }) : (k === 'air' || k === 'lung') ? new THREE.MeshBasicMaterial({ color: 0x05070c, transparent: true, opacity: 0.9 }) : new THREE.MeshBasicMaterial({ color: 0x3f4654, transparent: true, opacity: k === 'skin' ? 0.6 : 0.5, depthWrite: false });
    }
    tubeM.emissive.set(on ? 0xffffff : 0x000000); tubeM.emissiveIntensity = on ? 1.2 : 0;
  }

  function update(dt, t) {
    // gira alrededor del tórax (0, -240): cabecera de la cama
    const a = THREE.MathUtils.degToRad(90 - st.angle), c = Math.cos(a), s = Math.sin(a);
    body.rotation.z = a; body.position.set(-(c * 0 - s * -240) + 0, -240 - (s * 0 + c * -240), 0);
    buildTube();
    tube.visible = st.tube > 0.5 && st.d > 1; extTube.visible = conn.visible = st.ext > 0.5;
    tape.visible = st.secure > 0.5;
    nexL.visible = st.nex > 0.5; nexM.opacity = st.nex; nexM.transparent = true;
    setXray(st.xray > 0.5 ? 1 : 0);
    xiph.visible = st.nex > 0.5 || st.xray > 0.5; ear.visible = st.nex > 0.5;
    // whoosh
    waves.visible = steth.visible = st.whoosh > 0.5;
    waves.children.forEach((w, i) => { const k = ((t * 0.9 + i / 3) % 1); w.scale.setScalar(0.4 + k * 2.2); w.material.opacity = 0.8 * (1 - k); });
    // epiglotis: se cierra al tragar
    epi.rotation.z = -st.swallow * 0.5;
    // lesión por presión nasal
    const am = saved.get(ala) || ala.material;
    am.color.setRGB(0.91 - st.nose * 0.1, 0.73 - st.nose * 0.6, 0.63 - st.nose * 0.55);
    am.emissive.setRGB(st.nose * 0.45, 0, 0);
    // neumotórax
    ptxM.opacity = st.ptx * 0.95; lung.scale.set(1 - st.ptx * 0.08, 1 - st.ptx * 0.04, 1);
    // reflujo por el esófago con la cabecera baja
    const rf = st.reflux;
    for (let i = 0; i < NR; i++) {
      const u = ((t * 0.12 + i / NR) % 1) * rf;
      if (rf < 0.02 || i / NR > rf) { m4.makeScale(0, 0, 0); refl.setMatrixAt(i, m4); continue; }
      esoUp.getPointAt(u, tv); m4.compose(tv, q, sc.setScalar(1)); refl.setMatrixAt(i, m4);
    }
    refl.instanceMatrix.needsUpdate = true;
    fluid.visible = true;
  }

  function labels() {
    const L = [['Fosa nasal', V(60, 18, 10)], ['Faringe', V(-30, -50, 10)], ['Tráquea', V(48, -170, 10)], ['Esófago', V(-40, -230, 10)], ['Estómago', V(90, -440, 10)]];
    if (st.nex > 0.5) L.push(['Lóbulo de la oreja', EAR.clone().add(V(-6, -26, 0))], ['Apéndice xifoides', XIPH.clone().add(V(28, 0, 10))]);
    if (st.whoosh > 0.5) L.push(['Ruido de aire en el epigastrio', V(130, -360, 20)]);
    if (st.ptx > 0.3) L.push(['Neumotórax', V(120, -270, 10)]);
    if (st.reflux > 0.3) L.push(['Reflujo hacia la faringe', V(-46, -120, 10)]);
    if (st.nose > 0.3) L.push(['Presión en el ala nasal', V(128, 22, 10)]);
    if (st.d > 5 && st.tube > 0.5) L.push(['Punta: ' + regionAt(st.route, st.d), tipPos(V()).add(V(22, -8, 10))]);
    // girar etiquetas con el cuerpo
    return L.map(([n, p]) => [n, p.clone().applyMatrix4(body.matrixWorld)]);
  }

  return { group, body, st, update, labels, tipPos, regionAt, lens, pointAt: (r, s, out = V()) => out.copy(curves[r].getPointAt(Math.min(1, Math.max(0, s) / lens[r]))), nexLength: () => NOSE.distanceTo(EAR.clone().setZ(0)) + EAR.clone().setZ(0).distanceTo(XIPH) };
}

// ===========================================================================
// Interior: corte longitudinal de la porción distal (× 6)
// ===========================================================================
export function createInteriorScene() {
  const group = new THREE.Group();
  const st = { kind: 'sump', suction: 0, empty: 0, vent: 1, stylet: 0, flow: 0, clog: 0 };
  const H = 32, W = 260, wall = 3;
  const wallM = M(0xe2ecf7, { transparent: true, opacity: 0.85, roughness: 0.2 });
  const mucM = M(0xd46a7e);
  const g = new THREE.Group(); group.add(g);
  let parts = {};
  const EYES = [70, 30, -10];
  function rect(x0, x1, y0, y1, m, z = 0, d = 20) { const me = new THREE.Mesh(new THREE.BoxGeometry(x1 - x0, y1 - y0, d), m); me.position.set((x0 + x1) / 2, (y0 + y1) / 2, z); g.add(me); return me; }
  function build(kind) {
    while (g.children.length) { const c = g.children.pop(); c.geometry?.dispose(); }
    st.kind = kind; parts = {};
    const x0 = -W / 2, x1 = W / 2;
    // pared superior
    rect(x0, x1 - H / 2, H / 2 - wall, H / 2, wallM);
    // pared inferior con ojos (huecos)
    let prev = x0;
    for (const e of EYES.slice().reverse()) { rect(prev, e - 7, -H / 2, -H / 2 + wall, wallM); prev = e + 7; }
    rect(prev, x1 - H / 2, -H / 2, -H / 2 + wall, wallM);
    // punta redondeada
    const tip = new THREE.Mesh(new THREE.CylinderGeometry(H / 2, H / 2, 20, 30, 1, false, 0, Math.PI), wallM); tip.rotation.x = Math.PI / 2; tip.rotation.y = -Math.PI / 2; tip.position.x = x1 - H / 2; g.add(tip);
    if (kind === 'sump') {
      // tabique: lumen de ventilación arriba (pequeño)
      rect(x0, x1 - H / 2 - 4, H / 2 - wall - 7, H / 2 - wall - 5.5, wallM);
    }
    // mucosa gástrica debajo (deformable)
    const mg = new THREE.PlaneGeometry(W + 40, 40, 140, 10); mg.rotateX(-Math.PI / 2 + 0.0001);
    const mucosa = new THREE.Mesh(new THREE.BoxGeometry(W + 40, 14, 40, 140, 4, 4), mucM); mucosa.position.y = -H / 2 - 9; g.add(mucosa);
    parts.mucosa = mucosa; parts.base = mucosa.geometry.attributes.position.array.slice();
    // partículas
    const pm = (c, e) => new THREE.InstancedMesh(new THREE.SphereGeometry(1.6, 10, 8), M(c, { emissive: e }), 80);
    parts.fluid = pm(0xd9c25a, 0x3a3000); g.add(parts.fluid);
    parts.air = pm(0xbae6fd, 0x0c4a6e); g.add(parts.air);
    parts.formula = pm(0xf5e6c8, 0x2a2010); g.add(parts.formula);
    parts.stylet = new THREE.Mesh(new THREE.CylinderGeometry(3, 3, W - 30, 16), M(0xcbd5e1, { metalness: 0.9, roughness: 0.25 })); parts.stylet.rotation.z = Math.PI / 2; parts.stylet.position.x = -10; g.add(parts.stylet);
    parts.clog = new THREE.Group(); g.add(parts.clog);
    for (let i = 0; i < 9; i++) { const c = new THREE.Mesh(new THREE.SphereGeometry(4 + (i % 3), 10, 8), M(0xc9b48a, { roughness: 0.9 })); c.position.set(60 - i * 9, (i % 2 ? 1 : -1) * 7, 0); parts.clog.add(c); }
    // estómago: contenido
    parts.pool = rect(x0 - 20, x1 + 20, -H / 2 - 2, -H / 2 + 12, M(0xd9c25a, { transparent: true, opacity: 0.35, depthWrite: false }), -12, 4);
  }
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), s1 = new THREE.Vector3(1, 1, 1), p = new THREE.Vector3();
  const hide = im => { for (let i = 0; i < 80; i++) { m4.makeScale(0, 0, 0); im.setMatrixAt(i, m4); } im.instanceMatrix.needsUpdate = true; };
  function update(dt, t) {
    if (!parts.mucosa) return;
    const sump = st.kind === 'sump';
    // vacío sin ventilación: la mucosa sube hacia los ojos
    const suck = sump ? st.suction * st.empty * (1 - st.vent) : 0;
    const a = parts.mucosa.geometry.attributes.position, b = parts.base;
    for (let i = 0; i < a.count; i++) {
      const x = b[i * 3], y = b[i * 3 + 1];
      let bump = 0; if (y > 0) for (const e of EYES) bump += Math.exp(-((x - e) ** 2) / 60) * 15;
      a.array[i * 3 + 1] = y + bump * suck + (y > 0 ? Math.sin(x * 0.08 + t) * 0.6 : 0);
    }
    a.needsUpdate = true; parts.mucosa.geometry.computeVertexNormals();
    parts.pool.visible = sump && st.empty < 0.5; parts.pool.scale.y = 1 - st.empty;
    // líquido aspirado: entra por los ojos y viaja a la izquierda
    if (sump && st.suction > 0.5 && st.empty < 0.5) {
      for (let i = 0; i < 80; i++) { const u = (t * 0.25 + i / 80) % 1; const e = EYES[i % 3]; if (u < 0.15) p.set(e, -H / 2 - 6 + u / 0.15 * 12, (i % 5 - 2) * 2); else p.set(e - (u - 0.15) * 300, -4 + (i % 4) * 2.5, (i % 5 - 2) * 2); if (p.x < -W / 2) p.set(0, 0, 999); m4.compose(p, q, s1); parts.fluid.setMatrixAt(i, m4); }
      parts.fluid.instanceMatrix.needsUpdate = true;
    } else hide(parts.fluid);
    // aire por la ventilación
    if (sump && st.vent > 0.5 && st.suction > 0.5) {
      for (let i = 0; i < 80; i++) { const u = (t * 0.3 + i / 80) % 1; p.set(-W / 2 + u * (W - 30), H / 2 - wall - 3, (i % 3 - 1) * 2); if (u > 0.9) p.set(W / 2 - 30 - (u - 0.9) * 100, H / 2 - wall - 3 - (u - 0.9) * 200, 0); m4.compose(p, q, s1.setScalar(0.8)); parts.air.setMatrixAt(i, m4); }
      s1.setScalar(1); parts.air.instanceMatrix.needsUpdate = true;
    } else hide(parts.air);
    // fórmula hacia la punta
    if (!sump && st.flow > 0.5) {
      for (let i = 0; i < 80; i++) { const u = (t * 0.2 + i / 80) % 1; p.set(-W / 2 + u * (W - 40), (i % 5 - 2) * 4, (i % 3 - 1) * 3); if (st.clog > 0.5 && p.x > 10) p.set(0, 0, 999); m4.compose(p, q, s1); parts.formula.setMatrixAt(i, m4); }
      parts.formula.instanceMatrix.needsUpdate = true;
    } else hide(parts.formula);
    parts.stylet.visible = !sump && st.stylet > 0.5;
    parts.clog.visible = !sump && st.clog > 0.02; parts.clog.children.forEach((c, i) => c.scale.setScalar(Math.min(1, Math.max(0.001, st.clog * 1.4 - i * 0.05))));
  }
  function labels() {
    const L = [];
    if (st.kind === 'sump') {
      L.push(['Lumen de aspiración', new THREE.Vector3(-60, -2, 12)], ['Lumen de ventilación', new THREE.Vector3(-60, H / 2 + 6, 12)], ['Mucosa gástrica', new THREE.Vector3(-100, -H / 2 - 18, 22)]);
      if (st.suction * st.empty * (1 - st.vent) > 0.5) L.push(['Mucosa succionada en el ojo', new THREE.Vector3(30, -H / 2 - 2, 22)]);
      if (st.vent > 0.5 && st.suction > 0.5) L.push(['Entra aire', new THREE.Vector3(60, H / 2 + 6, 12)]);
    } else {
      L.push(['Lumen único', new THREE.Vector3(-60, -2, 12)]);
      if (st.stylet > 0.5) L.push(['Estilete', new THREE.Vector3(-90, 6, 12)]);
      if (st.clog > 0.4) L.push(['Depósitos de fórmula', new THREE.Vector3(40, 10, 14)]);
    }
    return L;
  }
  build('sump');
  return { group, st, build, update, labels, camera: { pos: [-40, 70, 380], target: [0, -8, 0] } };
}
