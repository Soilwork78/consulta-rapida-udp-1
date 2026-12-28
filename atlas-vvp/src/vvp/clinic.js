// Escena de complicaciones de la VVP: corte longitudinal (z = 0) de piel, tejido subcutáneo y vena con el catéter.
// Unidades: 1 = 1 mm. +x = hacia el corazón (sentido del flujo venoso).
import * as THREE from 'three';

const D = THREE.DoubleSide;
const X0 = -40, X1 = 40, ZB = -16;
const C = -5.2, R = 2.0, W = 0.38; // centro, radio interno y grosor de la pared venosa
const ENTRY = new THREE.Vector3(-24, 0, 0);
const TIP_IN = new THREE.Vector3(6, C - 0.2, 0);
const TIP_OUT = new THREE.Vector3(5, C - R - W - 1.6, 0);

export function createClinicScene() {
  const group = new THREE.Group();
  const st = { kind: 'mecanica', t: 0, ratio: 0.45, wet: 0, flush: 0, cold: 0 };

  const mat = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.75, ...o });
  const mSkin = mat(0xd9a07f), mEpi = mat(0xc98c70), mDerm = mat(0xe8b4a0), mFat = mat(0xf2d98c, { roughness: 0.85 }), mMus = mat(0x8e2f35);
  const mAdv = mat(0x8d4a68), mMedia = mat(0xb4505f), mInt = mat(0xf3c9cc, { emissive: 0x000000 });
  const mLumen = new THREE.MeshStandardMaterial({ color: 0x5a0a12, roughness: 0.6, side: THREE.BackSide, emissive: 0x000000 });

  // --- bloque de tejido: caras de corte reconstruidas cuando cambia el edema
  const cut = new THREE.Group(); group.add(cut);
  const top = new THREE.Mesh(new THREE.PlaneGeometry(X1 - X0, -ZB, 120, 24).rotateX(-Math.PI / 2), mSkin);
  top.position.set(0, 0, ZB / 2); group.add(top);
  const topBase = top.geometry.attributes.position.array.slice();
  const ery = new THREE.Mesh(new THREE.PlaneGeometry(X1 - X0, 6, 120, 4).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xff3b3b, transparent: true, opacity: 0, depthWrite: false }));
  ery.position.set(0, 0.06, -2.6); group.add(ery);
  const eryBase = ery.geometry.attributes.position.array.slice();
  const pale = new THREE.Mesh(new THREE.CircleGeometry(1, 48).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xf4f7fb, transparent: true, opacity: 0, depthWrite: false }));
  pale.position.set(TIP_OUT.x, 0.08, -4); group.add(pale);
  const necro = new THREE.Mesh(new THREE.CircleGeometry(1, 48).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0x3b1028, transparent: true, opacity: 0, depthWrite: false }));
  necro.position.set(TIP_OUT.x, 0.1, -4); group.add(necro);
  const pad = new THREE.Mesh(new THREE.BoxGeometry(18, 1.6, 12), new THREE.MeshPhysicalMaterial({ color: 0x7cc4ff, roughness: 0.3, transmission: 0.3, transparent: true, opacity: 0 }));
  pad.position.set(TIP_OUT.x, 1, -6); group.add(pad);

  let swellK = -1;
  const bump = (x, z) => st._swell * 4.2 * Math.exp(-((x - TIP_OUT.x) ** 2) / 160 - ((z + 3) ** 2) / 90);
  function rebuildCut() {
    const sw = st._swell;
    if (Math.abs(sw - swellK) < 0.01) return; swellK = sw;
    while (cut.children.length) { const c = cut.children.pop(); c.geometry.dispose(); }
    const layer = (yTop, yBot, m, bumpTop = true, bumpBot = true) => {
      const s = new THREE.Shape(); const N = 80;
      for (let i = 0; i <= N; i++) { const x = X0 + (X1 - X0) * i / N; const y = yTop + (bumpTop ? bump(x, 0) : 0); i ? s.lineTo(x, y) : s.moveTo(x, y); }
      for (let i = N; i >= 0; i--) { const x = X0 + (X1 - X0) * i / N; s.lineTo(x, yBot + (bumpBot ? bump(x, 0) : 0)); }
      const ms = new THREE.Mesh(new THREE.ShapeGeometry(s), m); ms.position.z = 0.001; cut.add(ms);
    };
    layer(0, -0.35, mEpi); layer(-0.35, -1.5, mDerm);
    // tejido subcutáneo por encima y por debajo de la vena (el corte deja ver el lumen)
    layer(-1.5, C + R + W, mFat, true, false); layer(C - R - W, -11, mFat, false, false);
    layer(-11, -14, mMus, false, false);
    // la piel superior se deforma igual
    const p = top.geometry.attributes.position;
    for (let i = 0; i < p.count; i++) p.setY(i, topBase[i * 3 + 1] + bump(topBase[i * 3], topBase[i * 3 + 2] + ZB / 2));
    p.needsUpdate = true; top.geometry.computeVertexNormals();
    const q = ery.geometry.attributes.position;
    for (let i = 0; i < q.count; i++) q.setY(i, eryBase[i * 3 + 1] + bump(eryBase[i * 3], eryBase[i * 3 + 2] - 2.6) + 0.02);
    q.needsUpdate = true;
  }

  // --- vena (mitad posterior + caras de corte de la pared)
  const vein = new THREE.Group(); vein.position.y = C; group.add(vein);
  const len = X1 - X0;
  const halfCyl = (r, m) => { const g = new THREE.CylinderGeometry(r, r, len, 64, 1, true, Math.PI / 2, Math.PI).rotateZ(-Math.PI / 2); const ms = new THREE.Mesh(g, m); vein.add(ms); return ms; };
  halfCyl(R + W, mAdv);
  const lumen = halfCyl(R, mLumen);
  const strips = [];
  const strip = (y0, y1, m) => { for (const s of [1, -1]) { const ms = new THREE.Mesh(new THREE.PlaneGeometry(len, y1 - y0), m); ms.position.set(0, s * (y0 + y1) / 2, 0.003); vein.add(ms); strips.push({ ms, y0, y1, s }); } };
  strip(R, R + 0.07, mInt); strip(R + 0.07, R + 0.24, mMedia); strip(R + 0.24, R + W, mAdv);
  // engrosamiento inflamatorio de la pared (banda roja que crece hacia fuera alrededor de la punta)
  const edemaWall = []; for (const s of [1, -1]) { const ms = new THREE.Mesh(new THREE.PlaneGeometry(26, 1), new THREE.MeshBasicMaterial({ color: 0xff4d5e, transparent: true, opacity: 0, depthWrite: false })); ms.position.set(TIP_IN.x - 4, s * (R + W + 0.5), 0.004); vein.add(ms); edemaWall.push({ ms, s }); }

  // --- catéter
  const mCath = new THREE.MeshPhysicalMaterial({ color: 0xeaf2ff, roughness: 0.25, transmission: 0.4, transparent: true, opacity: 0.95, side: D });
  const mHub = new THREE.MeshPhysicalMaterial({ color: 0xf472b6, roughness: 0.35 });
  let cath = null, cathCurve = null, lastKey = '';
  const hub = new THREE.Mesh(new THREE.CylinderGeometry(1.6, 1.3, 9, 24), mHub); group.add(hub);
  const wing = new THREE.Mesh(new THREE.BoxGeometry(10, 0.5, 9), mHub); group.add(wing);
  function buildCath() {
    const out = st.kind === 'infiltracion' || st.kind === 'extravasacion';
    const rc = Math.max(0.25, st.ratio * R);
    const key = out + ':' + rc.toFixed(2);
    if (key === lastKey) return; lastKey = key;
    if (cath) { group.remove(cath); cath.geometry.dispose(); }
    const pts = out
      ? [ENTRY.clone(), new THREE.Vector3(-14, -2.2, 0), new THREE.Vector3(-4, C + 0.4, 0), new THREE.Vector3(1, C - R * 0.8, 0), TIP_OUT.clone()]
      : [ENTRY.clone(), new THREE.Vector3(-14, -2.2, 0), new THREE.Vector3(-6, C + 0.5, 0), new THREE.Vector3(0, C - 0.2 + (1 - st.ratio) * -0.4, 0), TIP_IN.clone()];
    cathCurve = new THREE.CatmullRomCurve3(pts, false, 'centripetal');
    cath = new THREE.Mesh(new THREE.TubeGeometry(cathCurve, 120, rc, 20, false), mCath); group.add(cath);
    const dir = ENTRY.clone().sub(pts[1]).normalize();
    hub.position.copy(ENTRY).addScaledVector(dir, 4.5); hub.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir);
    wing.position.copy(ENTRY).addScaledVector(dir, 2).add(new THREE.Vector3(0, 0.4, 0)); wing.rotation.z = Math.atan2(dir.y, dir.x);
  }

  // --- partículas
  const sph = new THREE.SphereGeometry(1, 10, 8);
  const NR = 360, rbc = new THREE.InstancedMesh(new THREE.SphereGeometry(0.34, 10, 6).scale(1, 0.42, 1), mat(0xb3121f, { emissive: 0x1a0002, roughness: 0.45 }), NR); vein.add(rbc);
  const cells = Array.from({ length: NR }, () => ({ x: X0 + Math.random() * len, r: Math.sqrt(Math.random()) * (R - 0.3), a: Math.PI / 2 + Math.random() * Math.PI, rot: Math.random() * 6 }));
  const NI = 220, mInf = new THREE.MeshStandardMaterial({ color: 0x5fb8ff, emissive: 0x0a3a66, transparent: true, opacity: 0.9 });
  const inf = new THREE.InstancedMesh(sph, mInf, NI); group.add(inf);
  const drops = Array.from({ length: NI }, (_, i) => ({ age: i / NI * 4, p: new THREE.Vector3(), seed: Math.random() }));
  const cloud = new THREE.Mesh(new THREE.SphereGeometry(1, 40, 24), new THREE.MeshPhysicalMaterial({ color: 0x7cc4ff, transparent: true, opacity: 0, roughness: 0.2, depthWrite: false, side: D }));
  cloud.position.copy(TIP_OUT); group.add(cloud);
  const NB = 34, bac = new THREE.InstancedMesh(new THREE.CapsuleGeometry(0.32, 0.9, 4, 8), new THREE.MeshStandardMaterial({ color: 0x4ade80, emissive: 0x14532d }), NB); group.add(bac);
  const bacI = new THREE.InstancedMesh(new THREE.CapsuleGeometry(0.32, 0.9, 4, 8), new THREE.MeshStandardMaterial({ color: 0xc084fc, emissive: 0x3b0764 }), 16); group.add(bacI);
  const thrombus = new THREE.Mesh(new THREE.SphereGeometry(1, 32, 20), mat(0x6b0d16, { roughness: 0.9, emissive: 0x200004 }));
  thrombus.position.copy(TIP_IN); thrombus.scale.setScalar(0.001); group.add(thrombus);
  const sheath = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 1, 24, 1, true), new THREE.MeshStandardMaterial({ color: 0xf6e7c1, transparent: true, opacity: 0, roughness: 0.6, side: D, depthWrite: false }));
  group.add(sheath);
  const wetDrops = new THREE.InstancedMesh(new THREE.SphereGeometry(0.5, 10, 8).scale(1, 0.35, 1), new THREE.MeshPhysicalMaterial({ color: 0xe8893c, roughness: 0.05, transparent: true, opacity: 0.85 }), 26); group.add(wetDrops);
  const wetPos = Array.from({ length: 26 }, () => new THREE.Vector3(ENTRY.x + (Math.random() - 0.5) * 14, 0.12, -1 - Math.random() * 9));

  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), v = new THREE.Vector3(), sc = new THREE.Vector3();
  const hide = (im, i) => { m4.makeScale(0, 0, 0); im.setMatrixAt(i, m4); };

  function derived() {
    const k = st.kind, t = st.t;
    const phleb = k === 'mecanica' || k === 'quimica' || k === 'infecciosa';
    const vip = phleb ? Math.min(5, Math.floor(t * 6)) : 0;
    st.vip = vip;
    st._ery = phleb ? Math.min(1, Math.max(0, (vip - 0.6) / 3)) : k === 'extravasacion' ? Math.min(1, t * 1.4) * (st.cold ? 0.4 : 1) : 0;
    st._swell = phleb ? (vip >= 2 ? 0.18 + 0.1 * (vip - 2) : 0) : (k === 'infiltracion' || k === 'extravasacion') ? Math.min(1, t * (1 + st.flush * 0.8)) : 0;
    st._wall = phleb ? Math.max(0, (vip - 1.5) / 3.5) : 0;
    st._clot = (phleb && vip >= 4) ? (vip - 3.5) / 1.5 : k === 'oclusion' ? t : 0;
  }

  function update(dt, time) {
    derived();
    buildCath(); rebuildCut();
    const k = st.kind, t = st.t;
    // eritema sobre la vena
    ery.material.opacity = st._ery * 0.55;
    mInt.emissive.setRGB(st._wall * 0.7, 0.02 * st._wall, 0.02 * st._wall);
    mLumen.emissive.setRGB(st._wall * 0.25, 0, 0);
    for (const e of edemaWall) { e.ms.material.opacity = st._wall * 0.65; e.ms.scale.y = 0.2 + st._wall * 1.3; e.ms.position.y = e.s * (R + W + 0.1 + (0.2 + st._wall * 1.3) / 2); }
    // nube de infiltración
    const out = k === 'infiltracion' || k === 'extravasacion';
    const ves = k === 'extravasacion';
    const cr = out ? 0.3 + st._swell * 6.5 : 0.001;
    cloud.scale.set(cr * 1.5, cr * 0.75, cr);
    cloud.position.set(TIP_OUT.x + cr * 0.2, TIP_OUT.y + cr * 0.35, -cr * 0.15);
    cloud.material.color.set(ves ? 0xa855f7 : 0x7cc4ff);
    cloud.material.opacity = out ? 0.18 + st._swell * 0.2 : 0;
    pale.material.opacity = (k === 'infiltracion' ? st._swell * 0.55 : 0) + (ves && st.cold ? 0.5 * Math.min(1, t * 1.5) : 0);
    pale.scale.setScalar(2 + st._swell * 12);
    pale.position.y = bump(pale.position.x, pale.position.z) + 0.1; necro.position.y = bump(necro.position.x, necro.position.z) + 0.14; pad.position.y = bump(pad.position.x, pad.position.z) + 1;
    necro.material.opacity = ves ? Math.max(0, (t - 0.45) / 0.55) * 0.85 * (st.cold ? 1.25 : 1) : 0;
    necro.scale.setScalar(1 + Math.max(0, t - 0.45) * 14 * (st.cold ? 1.3 : 1));
    pad.material.opacity = st.cold ? 0.75 : 0;
    // coágulo y vaina de fibrina
    const cl = st._clot;
    thrombus.scale.set(0.001 + cl * 4.5, 0.001 + cl * (R - 0.35), 0.001 + cl * 1.3);
    thrombus.position.set(TIP_IN.x + cl * 3.8, C - 0.15, -0.4);
    sheath.material.opacity = k === 'oclusion' ? Math.min(0.75, t * 1.4) : 0;
    if (cathCurve) {
      const a = cathCurve.getPointAt(0.55), b = cathCurve.getPointAt(1);
      sheath.position.copy(a).add(b).multiplyScalar(0.5);
      sheath.scale.set(st.ratio * R + 0.18, a.distanceTo(b), st.ratio * R + 0.18);
      sheath.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), b.clone().sub(a).normalize());
    }
    // sangre: más lenta si el catéter ocupa más lumen o hay coágulo
    const flow = Math.max(0.05, (1 - st.ratio * st.ratio) * (1 - cl * 0.85));
    cells.forEach((c, i) => {
      c.x += dt * 9 * flow * (1 - (c.r / R) ** 2 + 0.2); if (c.x > X1) c.x = X0;
      const inCath = !out && c.x > -6 && c.x < TIP_IN.x && c.r < st.ratio * R + 0.2;
      const rr = inCath ? Math.max(c.r, st.ratio * R + 0.35) : c.r;
      if (rr > R - 0.25) { hide(rbc, i); return; }
      v.set(c.x, Math.sin(c.a) * rr * -1, Math.cos(c.a) * rr); if (v.z > -0.1) v.z = -0.1 - Math.random() * 0.01;
      q.setFromAxisAngle(new THREE.Vector3(0, 0, 1), c.rot + time); m4.compose(v, q, sc.set(1, 1, 1)); rbc.setMatrixAt(i, m4);
    });
    rbc.instanceMatrix.needsUpdate = true;
    // infusión
    const chem = k === 'quimica';
    mInf.color.set(ves ? 0xa855f7 : chem ? 0xf59e0b : 0x5fb8ff);
    mInf.emissive.set(ves ? 0x2e1065 : chem ? 0x4a2a00 : 0x0a3a66);
    const flowing = k !== 'oclusion' || t < 0.6;
    drops.forEach((d, i) => {
      d.age += dt * (flowing ? 1 : 0.05) * (out && st.flush ? 2 : 1);
      if (d.age > 4) d.age -= 4;
      const a = d.age / 4;
      if (out) {
        // al tejido: se reparte dentro de la nube
        const r = Math.cbrt(d.seed) * cr * 0.9 * Math.min(1, a * 3);
        const th = d.seed * 40, ph = d.seed * 17;
        v.set(cloud.position.x + Math.cos(th) * Math.sin(ph) * r * 1.4, cloud.position.y + Math.cos(ph) * r * 0.7, Math.min(-0.2, cloud.position.z + Math.sin(th) * Math.sin(ph) * r));
        const s = 0.16 + 0.05 * d.seed; m4.compose(v, q.identity(), sc.set(s, s, s)); inf.setMatrixAt(i, m4);
      } else {
        // en la vena: avanza con la sangre y se diluye (se encoge) más rápido si el flujo es alto
        const x = TIP_IN.x + a * 30 * (0.4 + flow);
        if (x > X1 - 1 || (k === 'oclusion' && t > 0.45)) { hide(inf, i); return; }
        const spread = Math.min(R - 0.3, a * 6 * flow + 0.15);
        const ang = Math.PI / 2 + d.seed * Math.PI;
        v.set(x, C - 0.2 + Math.sin(ang) * spread * -1 * (d.seed - 0.5) * 2, -Math.abs(Math.cos(ang) * spread) - 0.1);
        const s = Math.max(0.02, 0.16 * (1 - a * (0.4 + flow * 1.2)));
        m4.compose(v, q.identity(), sc.set(s, s, s)); inf.setMatrixAt(i, m4);
      }
    });
    inf.instanceMatrix.needsUpdate = true;
    // bacterias: extraluminales (verdes, desde la piel) e intraluminales (moradas, desde el conector)
    const inc = k === 'infecciosa';
    for (let i = 0; i < NB; i++) {
      if (!inc || !cathCurve) { hide(bac, i); continue; }
      const u = Math.min(1, Math.max(0, t * 1.25 - (i / NB) * 0.5));
      if (u <= 0) { hide(bac, i); continue; }
      const p = cathCurve.getPointAt(Math.min(0.999, u));
      const tg = cathCurve.getTangentAt(Math.min(0.999, u));
      const ang = (i * 2.4) % (Math.PI * 2);
      const n = new THREE.Vector3(0, Math.cos(ang), -Math.abs(Math.sin(ang))).multiplyScalar(st.ratio * R + 0.25);
      v.copy(p).add(n); q.setFromUnitVectors(new THREE.Vector3(0, 1, 0), tg); m4.compose(v, q, sc.set(1, 1, 1)); bac.setMatrixAt(i, m4);
    }
    bac.instanceMatrix.needsUpdate = true;
    for (let i = 0; i < 16; i++) {
      if (!inc || !cathCurve || t < 0.35) { hide(bacI, i); continue; }
      const u = Math.min(0.999, ((t - 0.35) * 1.6) * (1 - i / 22));
      const p = cathCurve.getPointAt(Math.max(0.001, u)), tg = cathCurve.getTangentAt(Math.max(0.001, u));
      v.copy(p).add(new THREE.Vector3(0, (i % 3 - 1) * st.ratio * R * 0.4, 0));
      q.setFromUnitVectors(new THREE.Vector3(0, 1, 0), tg); m4.compose(v, q, sc.set(0.8, 0.8, 0.8)); bacI.setMatrixAt(i, m4);
    }
    bacI.instanceMatrix.needsUpdate = true;
    // antiséptico sin secar
    for (let i = 0; i < 26; i++) {
      if (!st.wet) { hide(wetDrops, i); continue; }
      m4.compose(wetPos[i], q.identity(), sc.set(1, 1, 1)); wetDrops.setMatrixAt(i, m4);
    }
    wetDrops.instanceMatrix.needsUpdate = true;
  }

  function labels() {
    const k = st.kind, out = k === 'infiltracion' || k === 'extravasacion';
    const L = [['Piel', new THREE.Vector3(-34, 0.6, -3)], ['Tejido subcutáneo', new THREE.Vector3(-33, -9, 0)], ['Vena', new THREE.Vector3(22, C + 0.6, 0)], ['Catéter', new THREE.Vector3(-14, -1.6, 0)]];
    L.push(['Punta', (out ? TIP_OUT : TIP_IN).clone().add(new THREE.Vector3(1.5, out ? -1.2 : -1.6, 0))]);
    if (st._ery > 0.15) L.push(['Eritema', new THREE.Vector3(14, 0.8, -2.6)]);
    if (st._swell > 0.15) L.push(['Edema', new THREE.Vector3(TIP_OUT.x, 0.6 + st._swell * 4.2, -3)]);
    if (st._wall > 0.2) L.push(['Íntima inflamada', new THREE.Vector3(TIP_IN.x - 6, C + R + W + 1.1, 0)]);
    if (st._clot > 0.3) L.push([k === 'oclusion' ? 'Trombo en la punta' : 'Trombo (cordón)', thrombus.position.clone().add(new THREE.Vector3(3, -R - 1.4, 0))]);
    if (out) L.push([k === 'extravasacion' ? 'Vesicante en el tejido' : 'Solución en el tejido', cloud.position.clone().add(new THREE.Vector3(0, -cloud.scale.y - 0.6, 0))]);
    if (k === 'infecciosa' && st.t > 0.1) L.push(['Bacterias por fuera del catéter', new THREE.Vector3(-18, -0.4, 0)]);
    if (k === 'infecciosa' && st.t > 0.45) L.push(['Por dentro (desde el conector)', new THREE.Vector3(-9, -3.4, 0)]);
    if (st.wet) L.push(['Antiséptico húmedo', new THREE.Vector3(ENTRY.x, 1.4, -3)]);
    if (st.cold) L.push(['Compresa fría', new THREE.Vector3(TIP_OUT.x, 2.6, -6)]);
    return L;
  }

  function set(o) { Object.assign(st, { ratio: 0.45, wet: 0, flush: 0, cold: 0 }, o); swellK = -1; }

  return { group, st, set, update, labels, camera: { pos: [-2, 12, 92], target: [-4, -5.5, 0] } };
}
