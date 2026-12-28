// Corte de tejido (mm): epidermis, dermis, grasa subcutánea de grosor variable, fascia y músculo,
// con una vena superficial para la vía EV. Muestra la aguja con su ángulo, el depósito del fármaco,
// la técnica en Z y la absorción (partículas que pasan a los capilares).
import * as THREE from 'three';
import { createProtractor } from '../shared/gauges.js';
import { ROUTE_GEOM, ABSORB, LAYER_NAMES } from './data.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const EPI = 0.45, DER = 2.0, FAS = 0.6, MUS = 30, W = 90, D = 22, X0 = 6; // X0: punto de entrada
const mat = (color, o = {}) => new THREE.MeshPhysicalMaterial({ color, roughness: 0.55, clearcoat: 0.15, ...o });

export function createTissueScene() {
  const group = new THREE.Group();
  const st = { route: 'sc90', fat: 14, ins: 1, dose: 0.6, zt: 0, zIns: 0, track: 0, absorb: false, abT: 0, show: true, showAngle: true, syr: true };

  // capas: la piel y la grasa van en un grupo que se desplaza en la técnica en Z
  const skinG = new THREE.Group(); group.add(skinG);
  const box = (h, m, parent) => { const b = new THREE.Mesh(new THREE.BoxGeometry(W, 1, D), m); b.scale.y = h; b.position.z = -D / 2; b.receiveShadow = true; parent.add(b); return b; };
  const mEpi = mat(0xe8b291), mDer = mat(0xe39a88), mSc = mat(0xf2d78c, { roughness: 0.7 }), mFas = mat(0xf1ece0), mMus = mat(0xb0414a, { roughness: 0.6 });
  const epi = box(EPI, mEpi, skinG), der = box(DER, mDer, skinG), sc = box(14, mSc, skinG);
  const fas = box(FAS, mFas, group), mus = box(MUS, mMus, group);
  // lóbulos de grasa y fibras musculares en la cara de corte
  const lob = new THREE.Group(); skinG.add(lob);
  const lobM = mat(0xf7e3a4, { roughness: 0.75 });
  for (let i = 0; i < 70; i++) { const s = new THREE.Mesh(new THREE.SphereGeometry(1, 10, 8), lobM); s.userData.r = [Math.random(), Math.random(), 0.9 + Math.random() * 1.3]; lob.add(s); }
  const fib = new THREE.Group(); group.add(fib);
  const fibM = new THREE.MeshBasicMaterial({ color: 0x8a2c35 });
  for (let i = 0; i < 16; i++) { const f = new THREE.Mesh(new THREE.BoxGeometry(W - 2, 0.14, 0.1), fibM); f.userData.k = (i + 0.5) / 16; fib.add(f); }
  // capilares (más densos en dermis y músculo que en la grasa)
  const capM = new THREE.MeshBasicMaterial({ color: 0xd8283c });
  const caps = [];
  function addCap(layer, n) { for (let i = 0; i < n; i++) { const c = new THREE.Mesh(new THREE.TorusGeometry(0.55, 0.13, 6, 14), capM); c.userData = { layer, rx: Math.random(), ry: 0.15 + Math.random() * 0.7 }; (layer === 'mus' ? group : skinG).add(c); caps.push(c); } }
  addCap('der', 10); addCap('sc', 5); addCap('mus', 26);
  // vena superficial (corte longitudinal) para la vía EV
  const vein = new THREE.Group(); skinG.add(vein);
  const vWall = new THREE.Mesh(new THREE.CylinderGeometry(2.1, 2.1, W - 4, 28, 1, true, 0, Math.PI), mat(0x6f3a6e, { side: THREE.DoubleSide }));
  vWall.rotation.z = Math.PI / 2; vWall.rotation.x = Math.PI / 2; vein.add(vWall);
  const vLumen = new THREE.Mesh(new THREE.PlaneGeometry(W - 4, 3.9), new THREE.MeshBasicMaterial({ color: 0x5a0e1c })); vLumen.position.z = -0.2; vein.add(vLumen);

  // aguja + cono + jeringa; para EV, catéter con conector
  const asm = new THREE.Group(); group.add(asm);
  const steel = new THREE.MeshPhysicalMaterial({ color: 0xdfe6ee, metalness: 1, roughness: 0.18 });
  const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.5, 1, 14), steel); asm.add(shaft);
  const bevel = new THREE.Mesh(new THREE.ConeGeometry(0.5, 1.6, 14), steel); asm.add(bevel);
  const hubM = new THREE.MeshPhysicalMaterial({ color: 0xf08a24, roughness: 0.35, clearcoat: 0.4 });
  const hub = new THREE.Mesh(new THREE.CylinderGeometry(1.5, 1.0, 7, 18), hubM); asm.add(hub);
  const barrel = new THREE.Mesh(new THREE.CylinderGeometry(4.4, 4.4, 34, 28, 1, true), new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: 0.05, transmission: 0.9, thickness: 0.6, transparent: true, opacity: 0.45, side: THREE.DoubleSide })); asm.add(barrel);
  const liquid = new THREE.Mesh(new THREE.CylinderGeometry(4.1, 4.1, 1, 24), new THREE.MeshPhysicalMaterial({ color: 0x9fd8ff, roughness: 0.1, transparent: true, opacity: 0.75 })); asm.add(liquid);
  const plunger = new THREE.Mesh(new THREE.CylinderGeometry(4.15, 4.15, 2.2, 24), new THREE.MeshStandardMaterial({ color: 0x2b2f36, roughness: 0.6 })); asm.add(plunger);
  const cathM = new THREE.MeshPhysicalMaterial({ color: 0xf4fbff, roughness: 0.15, transmission: 0.5, thickness: 0.4, transparent: true, opacity: 0.9 });
  const cath = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.55, 1, 14), cathM); group.add(cath);
  const cHub = new THREE.Mesh(new THREE.CylinderGeometry(1.6, 1.2, 8, 18), new THREE.MeshPhysicalMaterial({ color: 0xf2d33c, roughness: 0.35 })); group.add(cHub);

  // depósito del fármaco y trayecto de la aguja
  const depM = new THREE.MeshPhysicalMaterial({ color: 0x5fd0ff, roughness: 0.2, transparent: true, opacity: 0.8, emissive: 0x0b3550 });
  const dep = new THREE.Mesh(new THREE.SphereGeometry(1, 24, 16), depM); group.add(dep);
  const trkM = new THREE.MeshBasicMaterial({ color: 0x3a1a1a });
  const trkUp = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 1, 8), trkM); skinG.add(trkUp);
  const trkLo = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 1, 8), trkM); group.add(trkLo);
  const leak = new THREE.Mesh(new THREE.SphereGeometry(1, 16, 10), depM); skinG.add(leak);

  // partículas de fármaco para la absorción
  const NP = 260, pPos = new Float32Array(NP * 3), pCol = new Float32Array(NP * 3);
  const pGeo = new THREE.BufferGeometry(); pGeo.setAttribute('position', new THREE.BufferAttribute(pPos, 3)); pGeo.setAttribute('color', new THREE.BufferAttribute(pCol, 3));
  const parts = new THREE.Points(pGeo, new THREE.PointsMaterial({ size: 0.75, vertexColors: true, transparent: true, depthTest: false }));
  parts.renderOrder = 15; group.add(parts);
  const P = Array.from({ length: NP }, () => ({ s: 0, p: V(0, 0, 0), v: V(0, 0, 0), to: null, a: 1 }));

  const protr = createProtractor(9); group.add(protr.group); protr.group.rotation.y = Math.PI;

  const layerTop = () => ({ epi: 0, der: -EPI, sc: -EPI - DER, fas: -EPI - DER - st.fat, mus: -EPI - DER - st.fat - FAS });
  function layout() {
    const f = st.fat;
    epi.scale.y = EPI; epi.position.y = -EPI / 2;
    der.scale.y = DER; der.position.y = -EPI - DER / 2;
    sc.scale.y = f; sc.position.y = -EPI - DER - f / 2;
    fas.scale.y = FAS; fas.position.y = -EPI - DER - f - FAS / 2;
    mus.scale.y = MUS; mus.position.y = -EPI - DER - f - FAS - MUS / 2;
    lob.children.forEach(s => { const [a, b, r] = s.userData.r; s.scale.setScalar(Math.min(r, f * 0.3)); s.position.set(-W / 2 + 2 + a * (W - 4), -EPI - DER - 0.8 - b * Math.max(0, f - 1.6), 0.05); });
    fib.children.forEach(o => { o.position.set(0, -EPI - DER - f - FAS - o.userData.k * MUS, 0.06); });
    const T = layerTop();
    caps.forEach(c => {
      const h = c.userData.layer === 'der' ? DER : c.userData.layer === 'sc' ? f : MUS;
      c.position.set(-W / 2 + 3 + c.userData.rx * (W - 6), T[c.userData.layer] - c.userData.ry * h, 0.1);
    });
    vein.position.set(0, -EPI - DER - 2.6, 0);
  }
  layout();
  let lastFat = st.fat;

  const geom = () => ROUTE_GEOM[st.route] || ROUTE_GEOM.sc90;
  const dirOf = g => { const r = g.ang * Math.PI / 180; return V(Math.cos(r), -Math.sin(r), 0); };
  function layerAt(depth) {
    if (st.route === 'ev') return 'vena';
    const T = layerTop();
    if (-depth > T.der) return 'epi'; if (-depth > T.sc) return 'der'; if (-depth > T.fas) return 'sc'; if (-depth > T.mus) return 'fas'; return 'mus';
  }
  function tipInfo() {
    const g = geom(); const depth = st.ins * g.len * Math.sin(g.ang * Math.PI / 180);
    const layer = layerAt(depth);
    return { depth, layer, nombre: LAYER_NAMES[layer], ok: layer === g.target, g };
  }

  const tmpQ = new THREE.Quaternion();
  function placeAlong(o, from, d, len) { o.position.copy(from).addScaledVector(d, len / 2); o.quaternion.setFromUnitVectors(V(0, 1, 0), d); o.scale.y = Math.max(0.001, len); }

  function update(dt, t) {
    if (st.fat !== lastFat) { lastFat = st.fat; layout(); }
    const g = geom(), d = dirOf(g), ev = st.route === 'ev';
    vein.visible = ev;
    skinG.position.x = st.zt * 9;
    // entrada (se mueve con la piel cuando la piel está desplazada durante la inserción)
    const E = V(X0, 0, 0.9);
    const L = g.len, inL = st.ins * L;
    const tip = E.clone().addScaledVector(d, inL);
    const back = d.clone().negate();
    const odv = Math.max(0.42, ({ 25: 0.51, 23: 0.64, 22: 0.72, 20: 0.9 }[g.g] || 0.6) * 0.9);
    shaft.scale.x = shaft.scale.z = odv;
    bevel.scale.set(odv, 1, odv);
    const showNeedle = st.show && st.ins > 0.001 && !(ev && st.ins >= 1);
    asm.visible = st.show && st.syr && (!ev);
    cath.visible = cHub.visible = ev && st.show;
    if (!ev) {
      const hubP = tip.clone().addScaledVector(back, L);
      placeAlong(shaft, hubP, d, L - 1.2);
      bevel.position.copy(tip).addScaledVector(back, 0.8); bevel.quaternion.setFromUnitVectors(V(0, 1, 0), d);
      hub.position.copy(hubP).addScaledVector(back, 3.5); hub.quaternion.setFromUnitVectors(V(0, -1, 0), d);
      hubM.color.set(g.g === 23 ? 0x2b56c6 : g.g === 22 ? 0x1f2430 : 0xf08a24);
      const b0 = hubP.clone().addScaledVector(back, 7);
      placeAlong(barrel, b0, back, 34); barrel.scale.y = 1;
      barrel.position.copy(b0).addScaledVector(back, 17);
      const fill = Math.max(0.02, 1 - st.dose) * 22;
      liquid.position.copy(b0).addScaledVector(back, fill / 2 + 0.3); liquid.quaternion.copy(barrel.quaternion); liquid.scale.y = fill;
      plunger.position.copy(b0).addScaledVector(back, fill + 1.4); plunger.quaternion.copy(barrel.quaternion);
    } else {
      // catéter ya instalado: cánula dentro de la vena, cono fuera de la piel
      const dv = V(Math.cos(0.32), -Math.sin(0.32), 0);
      const ent = V(X0 - 18, 0, 0.9), down = -EPI - DER - 2.6;
      const k = (-down) / Math.sin(0.32);
      const bend = ent.clone().addScaledVector(dv, k);
      placeAlong(cath, ent, dv, k);
      cHub.position.copy(ent).addScaledVector(dv, -4.2); cHub.quaternion.setFromUnitVectors(V(0, -1, 0), dv);
      tip.copy(bend);
      void tmpQ; void showNeedle;
    }
    // depósito
    const T = layerTop();
    if (!ev) {
      const r = 1 + st.dose * (st.route === 'im' ? 2.8 : 2.3);
      dep.visible = st.dose > 0.01 && st.show; dep.position.copy(tip).add(V(0, -r * 0.35, 0));
      dep.scale.set(r * 1.25, r, 1.1);
      if (st.route.startsWith('sc')) dep.position.y = Math.min(dep.position.y, T.sc - r * 0.7);
    } else dep.visible = false;
    // trayecto (técnica en Z)
    trkUp.visible = trkLo.visible = st.track > 0 && !ev;
    if (trkUp.visible) {
      // segmento superior: vive en la piel (local x = X0 − desplazamiento al insertar); inferior: en el músculo
      placeAlong(trkUp, V(X0 - (st.zIns || 0), 0, 0.7), V(0, -1, 0), -T.fas);
      placeAlong(trkLo, V(X0, T.mus, 0.7), V(0, -1, 0), Math.max(0.1, g.len - (-T.mus)));
    }
    leak.visible = false;
    // transportador
    if (st.showAngle && st.syr && !ev) { protr.group.position.set(X0, 0.2, 1.4); protr.set(g.ang, g.ang === 45 ? 'paciente delgado' : g.ang === 90 && g.target === 'sc' ? 'adulto normal u obeso' : 'intramuscular'); }
    else protr.hide();

    // absorción
    parts.visible = st.absorb;
    if (st.absorb) tickParticles(dt, tip, T, ev);
  }

  // --- absorción
  let abSpawned = false;
  function resetAbsorb() { st.abT = 0; abSpawned = false; P.forEach(p => { p.s = -1; }); }
  function tickParticles(dt, tip, T, ev) {
    st.abT += dt;
    const ab = ABSORB[st.route === 'sc45' ? 'sc90' : st.route] || ABSORB.sc90;
    if (!abSpawned) {
      abSpawned = true;
      P.forEach(p => { p.s = 0; p.a = 1; p.to = null;
        if (ev) p.p.set(tip.x - Math.random() * 3, -EPI - DER - 2.6 + (Math.random() - 0.5) * 3, 0.3);
        else p.p.copy(dep.position).add(V((Math.random() - 0.5) * 3, (Math.random() - 0.5) * 2.4, 0.4)); });
    }
    const near = (p) => { let best = null, bd = 1e9; for (const c of caps) { if (!c.visible) continue; const w = c.getWorldPosition(new THREE.Vector3()); const dd = w.distanceToSquared(p); if (dd < bd) { bd = dd; best = w; } } return best; };
    let absorbed = 0;
    P.forEach((p, i) => {
      if (ev) { p.s = 2; p.p.x += dt * (18 + (i % 7)); if (p.p.x > W / 2 - 3) p.p.x -= W - 6; absorbed++; }
      else if (p.s === 0) {
        p.p.x += (Math.random() - 0.5) * dt * 6; p.p.y += (Math.random() - 0.5) * dt * 5;
        if (Math.random() < ab.k * dt * 0.6) { p.s = 1; p.to = near(p.p); }
      } else if (p.s === 1) {
        if (p.to) { p.p.lerp(p.to, Math.min(1, dt * 2.5)); if (p.p.distanceTo(p.to) < 0.4) p.s = 2; } else p.s = 2;
      } else { absorbed++; p.p.x += dt * 10; p.a = Math.max(0, p.a - dt * 0.6); }
      pPos[i * 3] = p.p.x; pPos[i * 3 + 1] = p.p.y; pPos[i * 3 + 2] = 0.8;
      const red = p.s >= 1;
      pCol[i * 3] = red ? 1 : 0.37; pCol[i * 3 + 1] = red ? 0.3 : 0.82; pCol[i * 3 + 2] = red ? 0.35 : 1;
      if (p.s === 2 && !ev) { pCol[i * 3] *= p.a; pCol[i * 3 + 1] *= p.a; pCol[i * 3 + 2] *= p.a; }
    });
    pGeo.attributes.position.needsUpdate = true; pGeo.attributes.color.needsUpdate = true;
    st.absorbed = absorbed / NP;
  }

  function labels() {
    const T = layerTop(), xl = -W / 2 + 6, sx = skinG.position.x;
    const L = [
      ['Epidermis', V(xl + sx, 1.2, 0.5)],
      ['Dermis', V(xl + sx, T.der - DER / 2, 0.5)],
      ['Grasa subcutánea · ' + st.fat + ' mm', V(xl + 4 + sx, T.sc - st.fat / 2, 0.5)],
      ['Fascia', V(xl, T.fas - 0.3, 0.5)],
      ['Músculo', V(xl, T.mus - 9, 0.5)],
    ];
    if (st.route === 'ev') L.push(['Vena superficial', V(24 + sx, -EPI - DER - 2.6, 0.5)]);
    return L;
  }
  function tipPos() {
    const g = geom(), d = dirOf(g);
    if (st.route === 'ev') return V(X0 - 18, 0, 0.9).addScaledVector(V(Math.cos(0.32), -Math.sin(0.32), 0), (EPI + DER + 2.6) / Math.sin(0.32));
    return V(X0, 0, 0.9).addScaledVector(d, st.ins * g.len);
  }
  return { group, st, update, labels, tipInfo, tipPos, resetAbsorb, layout, dims: { W, MUS } };
}
