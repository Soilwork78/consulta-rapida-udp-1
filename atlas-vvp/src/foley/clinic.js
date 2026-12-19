// Complicaciones de la sonda Foley: capa sobre la escena de instalación (corte sagital).
import * as THREE from 'three';

export function createFoleyClinic(ins) {
  const group = new THREE.Group();
  const st = { kind: 'uretra', t: 0.5, big: 0, fixed: 0, baseFr: 16 };
  const BL = ins.bladder;

  const glow = (color) => new THREE.Mesh(new THREE.SphereGeometry(1, 32, 20), new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0, depthWrite: false }));
  const tear = glow(0xff2d3f); group.add(tear);
  const neckP = glow(0xff4d5e); group.add(neckP);
  const meatR = new THREE.Mesh(new THREE.TorusGeometry(5.5, 1.6, 12, 36), new THREE.MeshBasicMaterial({ color: 0xff3b4f, transparent: true, opacity: 0, depthWrite: false })); group.add(meatR);

  const drop = new THREE.SphereGeometry(1, 10, 8);
  const NBL = 40, blood = new THREE.InstancedMesh(drop, new THREE.MeshStandardMaterial({ color: 0xb3121f, emissive: 0x330006 }), NBL); group.add(blood);
  const NLK = 46, leak = new THREE.InstancedMesh(drop, new THREE.MeshStandardMaterial({ color: 0xf2c230, emissive: 0x4a3600, transparent: true, opacity: 0.95 }), NLK); group.add(leak);
  const NCR = 60, crystals = new THREE.InstancedMesh(new THREE.OctahedronGeometry(1), new THREE.MeshPhysicalMaterial({ color: 0xf8fafc, roughness: 0.15, transmission: 0.3, emissive: 0x334155 }), NCR); group.add(crystals);
  const crySeed = Array.from({ length: NCR }, () => ({ u: Math.random(), a: Math.random() * 6.28, s: 0.6 + Math.random() * 0.9, r: Math.random() }));

  // bolsa colectora, tubo y nivel de la vejiga
  const bagG = new THREE.Group(); group.add(bagG);
  const bag = new THREE.Mesh(new THREE.BoxGeometry(56, 76, 8), new THREE.MeshPhysicalMaterial({ color: 0xe2ecf7, roughness: 0.2, transmission: 0.5, transparent: true, opacity: 0.55, depthWrite: false })); bagG.add(bag);
  const bagUr = new THREE.Mesh(new THREE.BoxGeometry(52, 1, 6), new THREE.MeshStandardMaterial({ color: 0xf2c230, transparent: true, opacity: 0.85 })); bagG.add(bagUr);
  const level = new THREE.Mesh(new THREE.PlaneGeometry(420, 0.8), new THREE.MeshBasicMaterial({ color: 0x7dd3fc, transparent: true, opacity: 0.8 }));
  level.position.set(90, BL.y, 0.5); group.add(level);
  const dash = new THREE.LineSegments(new THREE.BufferGeometry(), new THREE.LineDashedMaterial({ color: 0x7dd3fc, dashSize: 6, gapSize: 5 })); group.add(dash);
  let tube = null, tubeCurve = null, lastBag = '';
  const NFL = 30, flowP = new THREE.InstancedMesh(drop, new THREE.MeshStandardMaterial({ color: 0xf2c230, emissive: 0x3a2a00 }), NFL); group.add(flowP);
  const NBA = 16, bact = new THREE.InstancedMesh(new THREE.CapsuleGeometry(1, 2.2, 4, 8), new THREE.MeshStandardMaterial({ color: 0xc084fc, emissive: 0x3b0764 }), NBA); group.add(bact);
  const arrow = new THREE.Mesh(new THREE.ConeGeometry(4, 10, 20), new THREE.MeshStandardMaterial({ color: 0xfbbf24, emissive: 0x5a3a00 })); group.add(arrow);

  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), v = new THREE.Vector3(), sc = new THREE.Vector3(), UP = new THREE.Vector3(0, 1, 0);
  const hideAll = (im, n) => { m4.makeScale(0, 0, 0); for (let i = 0; i < n; i++) im.setMatrixAt(i, m4); im.instanceMatrix.needsUpdate = true; };
  let time = 0;

  function apply() {
    const L = ins.Lint, Rb = ins.Rb, s = ins.st, k = st.kind, t = st.t;
    Object.assign(s, { d: L + Rb + 27, inflate: 1, lube: 0, clean: 0, secure: 1, routes: 0, blad: 1, noUrine: 0, squash: 0, fr: st.baseFr });
    if (k === 'uretra') { s.d = st.fixed ? L + 62 : L + 12; s.inflate = t; s.secure = 0; }
    if (k === 'bloqueo') { s.noUrine = t > 0.5 ? 1 : 0; s.blad = 1 + 0.32 * Math.max(0, (t - 0.5) / 0.5); }
    if (k === 'bypass') { s.blad = 1 + 0.05 * Math.sin(time * 7) * t; if (st.big) s.fr = 22; }
    if (k === 'traccion') { s.secure = st.fixed ? 1 : 0; s.d = L + Rb + 27 - (st.fixed ? 0 : t * Rb * 1.1); s.squash = st.fixed ? 0 : t * 0.8; }
  }

  function bagY() { return -120 + st.t * 300; }
  function buildBag() {
    const y = bagY(), key = ins.st.sex + y.toFixed(0) + ins.st.d.toFixed(0);
    if (key === lastBag) return; lastBag = key;
    const end = ins.at(ins.st.d - ins.Lcat);
    bagG.position.set(end.x + 150, y, 0);
    const top = bagG.position.clone().add(new THREE.Vector3(-14, 40, 0));
    const dir = end.clone().sub(ins.at(ins.st.d - ins.Lcat + 6)).normalize();
    const p1 = end.clone().addScaledVector(dir, 30);
    const midY = Math.max(top.y + 30, Math.min(p1.y, top.y + 140));
    tubeCurve = new THREE.CatmullRomCurve3([end, p1, new THREE.Vector3((p1.x + top.x) / 2 + 20, midY, 0), top.clone().add(new THREE.Vector3(0, 20, 0)), top]);
    if (tube) { group.remove(tube); tube.geometry.dispose(); }
    tube = new THREE.Mesh(new THREE.TubeGeometry(tubeCurve, 120, 2.6, 12, false), new THREE.MeshPhysicalMaterial({ color: 0xeef6ff, roughness: 0.2, transmission: 0.5, transparent: true, opacity: 0.6, depthWrite: false })); group.add(tube);
    const g = new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(-110, BL.y, 0.6), new THREE.Vector3(300, BL.y, 0.6)]); dash.geometry.dispose(); dash.geometry = g; dash.computeLineDistances();
  }

  function update(dt, t) {
    time = t;
    apply();
    const s = ins.st, k = st.kind, tt = st.t;
    const bal = ins.balloon;
    const br = bal.scale.x;
    // desgarro uretral
    const tearOn = k === 'uretra' && !st.fixed;
    tear.position.copy(bal.position); tear.scale.setScalar(br + 3); tear.material.opacity = tearOn ? 0.45 * tt : 0;
    // presión en el cuello vesical y erosión del meato
    const pull = k === 'traccion' && !st.fixed ? tt : 0;
    neckP.position.copy(ins.neck); neckP.scale.setScalar(6 + 6 * pull); neckP.material.opacity = 0.5 * pull;
    const me = ins.meatus(), md = me.clone().sub(ins.at(6)).normalize();
    meatR.position.copy(me); meatR.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), md); meatR.material.opacity = 0.65 * pull;
    arrow.visible = pull > 0.05;
    if (arrow.visible) { const e = ins.at(s.d - ins.Lcat + 4); arrow.position.copy(e).addScaledVector(md, 10 + 6 * Math.sin(t * 4)); arrow.quaternion.setFromUnitVectors(UP, md); }
    // sangre: del balón hacia el meato y gotea fuera
    if (tearOn && tt > 0.3) {
      const sb = s.d - 28;
      for (let i = 0; i < NBL; i++) {
        const u = ((t * 0.25 + i / NBL) % 1);
        const sp = sb - u * (sb + 18);
        const p = ins.at(sp, v); const a = i * 2.3;
        p.z += Math.cos(a) * (ins.Rs + 1.2); p.x += Math.sin(a) * 0.8;
        const r = 0.9 + (i % 3) * 0.3; m4.compose(p, q.identity(), sc.set(r, r, r)); blood.setMatrixAt(i, m4);
      }
      blood.instanceMatrix.needsUpdate = true;
    } else hideAll(blood, NBL);
    // escape de orina alrededor de la sonda
    const leakAmt = k === 'bypass' ? tt : k === 'bloqueo' ? Math.max(0, (tt - 0.6) / 0.4) : 0;
    if (leakAmt > 0.02) {
      const n = Math.round(NLK * leakAmt);
      for (let i = 0; i < NLK; i++) {
        if (i >= n) { m4.makeScale(0, 0, 0); leak.setMatrixAt(i, m4); continue; }
        const u = ((t * 0.18 + i / NLK) % 1);
        const L = ins.Lint;
        const sp = L - u * (L + 22);
        const p = ins.at(sp, v); const tg = ins.at(sp + 1.5).sub(p).normalize(); const side = i % 2 ? 1 : -1;
        p.x += -tg.y * side * (ins.Rs + 2.2); p.y += tg.x * side * (ins.Rs + 2.2); p.z += 3;
        if (sp < 0) p.y -= (-sp) * 0.9;
        m4.compose(p, q.identity(), sc.set(1.6, 1.6, 1.6)); leak.setMatrixAt(i, m4);
      }
      leak.instanceMatrix.needsUpdate = true;
    } else hideAll(leak, NLK);
    // cristales en la punta y los ojos
    if (k === 'bloqueo') {
      const tip = s.d;
      for (let i = 0; i < NCR; i++) {
        const c = crySeed[i];
        const grow = Math.min(1, Math.max(0, tt * 1.6 - c.r * 0.6));
        if (grow <= 0) { m4.makeScale(0, 0, 0); crystals.setMatrixAt(i, m4); continue; }
        const p = ins.at(tip - 2 - c.u * 16, v);
        p.z += Math.cos(c.a) * ins.Rs * 0.8; p.y += Math.sin(c.a) * ins.Rs * 0.8;
        q.setFromEuler(new THREE.Euler(c.a, c.u * 3, 0)); const r = c.s * grow * 1.1;
        m4.compose(p, q, sc.set(r, r, r)); crystals.setMatrixAt(i, m4);
      }
      crystals.instanceMatrix.needsUpdate = true;
    } else hideAll(crystals, NCR);
    // bolsa
    const showBag = k === 'reflujo';
    bagG.visible = level.visible = dash.visible = showBag; if (tube) tube.visible = showBag;
    if (showBag) {
      buildBag();
      const above = bagY() > BL.y;
      bagUr.scale.y = 18; bagUr.position.y = -38 + 9;
      for (let i = 0; i < NFL; i++) {
        let u = ((t * 0.22 + i / NFL) % 1); if (above) u = 1 - u;
        const p = tubeCurve.getPointAt(u); m4.compose(p, q.identity(), sc.set(1.3, 1.3, 1.3)); flowP.setMatrixAt(i, m4);
      }
      flowP.instanceMatrix.needsUpdate = true;
      for (let i = 0; i < NBA; i++) {
        if (!above) { m4.makeScale(0, 0, 0); bact.setMatrixAt(i, m4); continue; }
        const u = 1 - ((t * 0.12 + i / NBA) % 1);
        const p = tubeCurve.getPointAt(u); q.setFromUnitVectors(UP, tubeCurve.getTangentAt(u)); m4.compose(p, q, sc.set(1, 1, 1)); bact.setMatrixAt(i, m4);
      }
      bact.instanceMatrix.needsUpdate = true;
    } else { hideAll(flowP, NFL); hideAll(bact, NBA); }
  }

  function labels() {
    const k = st.kind, s = ins.st, L = [['Vejiga', BL.clone().add(new THREE.Vector3(-22, 26 * s.blad, 0))], ['Cuello vesical', new THREE.Vector3(-8, 22, 0)], ['Meato', ins.meatus().add(new THREE.Vector3(8, 4, 0))]];
    const bal = ins.balloon.position.clone();
    if (k === 'uretra') { L.push([st.fixed ? 'Balón en la vejiga' : 'Balón en la uretra prostática', bal.clone().add(new THREE.Vector3(14, -8, 0))]); if (!st.fixed && st.t > 0.3) L.push(['Sangrado', ins.at(40).add(new THREE.Vector3(10, 0, 0))]); }
    if (k === 'bloqueo') { L.push(['Cristales en ojos y punta', ins.at(s.d - 6).add(new THREE.Vector3(-4, 12, 0))]); if (st.t > 0.55) L.push(['Vejiga distendida', BL.clone().add(new THREE.Vector3(-30 * s.blad, -18, 0))]); if (st.t > 0.65) L.push(['Orina por fuera de la sonda', ins.at(30).add(new THREE.Vector3(14, 0, 0))]); }
    if (k === 'bypass') { L.push(['Orina por fuera de la sonda', ins.at(30).add(new THREE.Vector3(14, 0, 0))]); L.push(['Espasmo del detrusor', BL.clone().add(new THREE.Vector3(-34, -14, 0))]); if (st.big) L.push(['Sonda de 22 Fr', ins.at(80).add(new THREE.Vector3(14, 0, 0))]); }
    if (k === 'traccion') { if (!st.fixed) { L.push(['Balón presionando el cuello', bal.clone().add(new THREE.Vector3(14, -8, 0))]); L.push(['Erosión del meato', ins.meatus().add(new THREE.Vector3(14, -6, 0))]); L.push(['Tirón', arrow.position.clone().add(new THREE.Vector3(10, 0, 0))]); } else L.push(['Sonda fijada', ins.at(-14).add(new THREE.Vector3(14, 0, 0))]); }
    if (k === 'reflujo') { L.push(['Nivel de la vejiga', new THREE.Vector3(250, BL.y + 6, 0)]); L.push([bagY() > BL.y ? 'Bolsa sobre la vejiga: reflujo' : 'Bolsa bajo la vejiga', bagG.position.clone().add(new THREE.Vector3(34, 30, 0))]); }
    return L;
  }

  function set(o) { Object.assign(st, { big: 0, fixed: 0 }, o); if (st.kind === 'uretra' && ins.st.sex !== 'm') ins.setSex('m'); lastBag = ''; }
  function camera() {
    const male = ins.st.sex === 'm';
    if (st.kind === 'reflujo') return male ? [[110, 110, 720], [110, 95, 0]] : [[120, 60, 600], [120, 50, 0]];
    if (st.kind === 'uretra' || st.kind === 'traccion' && !st.fixed) return male ? [[40, 100, 420], [30, 90, 0]] : [[12, 50, 260], [14, 38, 0]];
    return male ? [[34, 104, 380], [28, 92, 0]] : [[12, 50, 290], [14, 38, 0]];
  }
  return { group, st, set, update, labels, camera };
}
