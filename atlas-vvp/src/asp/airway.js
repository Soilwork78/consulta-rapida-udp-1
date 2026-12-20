// Vía aérea por dentro (milímetros): tráquea en corte, carina, TET con cuff, sonda de aspiración y
// secreciones. También el corte transversal "sonda vs. TET" del modo Calibre.
import * as THREE from 'three';

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const clamp = THREE.MathUtils.clamp;
const sstep = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };

// Geometría de referencia (mm): carina en y = 0; TET con la punta 40 mm sobre la carina.
const TR_R = 9, TR_TOP = 150, TIP_Y = 40, TOP_Y = 230;

export function createAirwayScene() {
  const group = new THREE.Group();
  const st = { depth: 0, suck: 0, mode: 'sup', sec: 1, gap: 0, ett: 8.0, fr: 12, t: 0 };

  // --- tráquea en corte (mitad posterior visible, anterior retirada) ---
  const mucosa = new THREE.MeshPhysicalMaterial({ color: 0xe8909a, roughness: 0.45, clearcoat: 0.6, clearcoatRoughness: 0.3, side: THREE.DoubleSide, sheen: 0.4, sheenColor: new THREE.Color(0xffc6cc) });
  const cartMat = new THREE.MeshPhysicalMaterial({ color: 0xf3e6dc, roughness: 0.5, clearcoat: 0.3 });
  const trachea = new THREE.Mesh(new THREE.CylinderGeometry(TR_R, TR_R, TR_TOP - 12, 48, 1, true, Math.PI / 2, Math.PI), mucosa);
  trachea.position.y = 12 + (TR_TOP - 12) / 2; group.add(trachea);
  for (let y = 18; y < TR_TOP; y += 9) {
    const ring = new THREE.Mesh(new THREE.TorusGeometry(TR_R + 0.9, 1.4, 10, 40, Math.PI * 0.82), cartMat);
    ring.rotation.set(Math.PI / 2, 0, Math.PI * 0.59); ring.position.y = y; group.add(ring);
  }
  // bronquios principales (derecho más vertical y corto)
  function bronchus(ang, len, r) {
    const g = new THREE.Group();
    const b = new THREE.Mesh(new THREE.CylinderGeometry(r, r * 0.9, len, 40, 1, true, Math.PI / 2, Math.PI), mucosa);
    b.position.y = -len / 2; g.add(b);
    for (let k = 8; k < len; k += 8) { const ring = new THREE.Mesh(new THREE.TorusGeometry(r + 0.7, 1.1, 8, 32, Math.PI * 0.82), cartMat); ring.rotation.set(Math.PI / 2, 0, Math.PI * 0.59); ring.position.y = -k; g.add(ring); }
    g.position.y = 6; g.rotation.z = ang; group.add(g);
    return g;
  }
  // paciente mirando hacia +Z: su derecha queda a −X
  bronchus(-0.42, 50, 7.2); bronchus(0.78, 58, 6.2);
  // espolón de la carina
  const spur = new THREE.Mesh(new THREE.ConeGeometry(4.5, 9, 32, 1, true, Math.PI / 2, Math.PI), mucosa);
  spur.rotation.x = Math.PI; spur.position.y = 3; group.add(spur);
  const carinaPt = V(0, 0, 0);

  // --- TET ---
  const ett = new THREE.Group(); group.add(ett);
  const pvc = new THREE.MeshPhysicalMaterial({ color: 0xf4fbff, roughness: 0.06, transmission: 0.88, thickness: 1.2, transparent: true, opacity: 0.55, side: THREE.DoubleSide, depthWrite: false });
  const ettTube = new THREE.Mesh(new THREE.BufferGeometry(), pvc); ett.add(ettTube);
  const lineMat = new THREE.MeshStandardMaterial({ color: 0x2563eb, roughness: 0.5 });
  const rline = new THREE.Mesh(new THREE.BufferGeometry(), lineMat); ett.add(rline);
  const cuff = new THREE.Mesh(new THREE.SphereGeometry(1, 40, 24), new THREE.MeshPhysicalMaterial({ color: 0xeaf6ff, roughness: 0.1, transmission: 0.8, thickness: 0.8, transparent: true, opacity: 0.45, depthWrite: false }));
  ett.add(cuff);
  // bisel / ojo de Murphy (marca)
  const murphy = new THREE.Mesh(new THREE.TorusGeometry(1.2, 0.25, 8, 20), lineMat); ett.add(murphy);

  // --- sonda de aspiración ---
  const cathMat = new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: 0.12, transmission: 0.55, thickness: 0.6, transparent: true, opacity: 0.85 });
  const cath = new THREE.Mesh(new THREE.BufferGeometry(), cathMat); group.add(cath);
  const cathTip = new THREE.Mesh(new THREE.SphereGeometry(1, 20, 12), cathMat); group.add(cathTip);
  const eyeMat = new THREE.MeshBasicMaterial({ color: 0x0c1220 });
  const eyes = [0, 1].map(() => { const e = new THREE.Mesh(new THREE.CircleGeometry(1, 16), eyeMat); group.add(e); return e; });

  // --- secreciones ---
  const secMat = new THREE.MeshPhysicalMaterial({ color: 0xe6d27a, roughness: 0.25, clearcoat: 0.9, transmission: 0.25, thickness: 2 });
  const blobs = [];
  const rnd = (() => { let s = 7; return () => (s = (s * 16807) % 2147483647) / 2147483647; })();
  for (let i = 0; i < 26; i++) {
    const low = i >= 18;
    const m = new THREE.Mesh(new THREE.SphereGeometry(1, 16, 10), secMat);
    const a = Math.PI * (0.55 + rnd() * 0.9);
    blobs.push({ m, a, y: low ? 6 + rnd() * 28 : TIP_Y + 6 + rnd() * 130, s: 0.9 + rnd() * 1.6, low, ph: rnd() * 6 });
    group.add(m);
  }
  // aire que entra alrededor de la sonda mientras aspira
  const airMat = new THREE.MeshBasicMaterial({ color: 0x9fe8ff, transparent: true, opacity: 0.8 });
  const air = Array.from({ length: 22 }, (_, i) => { const m = new THREE.Mesh(new THREE.SphereGeometry(0.45, 8, 6), airMat); group.add(m); return { m, k: i / 22 }; });

  // --- corte transversal (modo Calibre) ---
  const cross = new THREE.Group(); cross.visible = false; cross.position.y = 100; group.add(cross);
  const ringMat = new THREE.MeshPhysicalMaterial({ color: 0x8fd3ff, roughness: 0.1, clearcoat: 1, transmission: 0.5, thickness: 2 });
  const xRing = new THREE.Mesh(new THREE.BufferGeometry(), ringMat); cross.add(xRing);
  const xLumen = new THREE.Mesh(new THREE.CircleGeometry(1, 64), new THREE.MeshBasicMaterial({ color: 0x1d3b5c })); cross.add(xLumen);
  const xCath = new THREE.Mesh(new THREE.BufferGeometry(), new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: 0.2, clearcoat: 0.8 })); cross.add(xCath);
  const xCathIn = new THREE.Mesh(new THREE.CircleGeometry(1, 48), new THREE.MeshBasicMaterial({ color: 0x0c1220 })); cross.add(xCathIn);
  const xHalf = new THREE.Mesh(new THREE.RingGeometry(0.94, 1, 96), new THREE.MeshBasicMaterial({ color: 0xfbbf24, transparent: true, opacity: 0.9 })); cross.add(xHalf);
  xLumen.position.z = 0.1; xCath.position.z = 0.4; xCathIn.position.z = 0.5; xHalf.position.z = 0.7;

  let builtKey = '';
  function geomFor() {
    const key = st.ett + '|' + st.fr; if (key === builtKey) return; builtKey = key;
    const ri = st.ett / 2, ro = ri + 1.35; // pared de PVC ≈ 1,35 mm en adultos
    ettTube.geometry.dispose();
    const prof = [V(ri, TIP_Y + 2, 0), V(ro, TIP_Y + 4, 0), V(ro, TOP_Y, 0), V(ri, TOP_Y, 0)];
    const pts = [new THREE.Vector2(ri, TIP_Y), new THREE.Vector2(ro, TIP_Y + 4), new THREE.Vector2(ro, TOP_Y), new THREE.Vector2(ri, TOP_Y), new THREE.Vector2(ri, TIP_Y)];
    ettTube.geometry = new THREE.LatheGeometry(pts, 48);
    rline.geometry.dispose(); rline.geometry = new THREE.BoxGeometry(0.5, TOP_Y - TIP_Y - 6, 0.6);
    rline.position.set(0, (TOP_Y + TIP_Y + 6) / 2, ro + 0.05);
    cuff.scale.set(TR_R - 0.3, 14, TR_R - 0.3); cuff.position.y = TIP_Y + 24;
    murphy.position.set(ro, TIP_Y + 6, 0); murphy.rotation.y = Math.PI / 2;
    const rc = st.fr / 6; // radio externo de la sonda (mm)
    cath.geometry.dispose(); cath.geometry = new THREE.CylinderGeometry(rc, rc, 1, 24, 1, true);
    cathTip.scale.setScalar(rc);
    eyes.forEach(e => e.scale.setScalar(rc * 0.45));
    // corte transversal ampliado (× 6 respecto de las mm reales; el grupo se escala en main)
    xRing.geometry.dispose(); xRing.geometry = new THREE.RingGeometry(ri, ro, 96);
    xLumen.scale.setScalar(ri);
    xCath.geometry.dispose(); xCath.geometry = new THREE.RingGeometry(rc * 0.72, rc, 64);
    xCathIn.scale.setScalar(rc * 0.72);
    xHalf.scale.setScalar(ri / 2 * 1.0); // circunferencia del 50 % del diámetro
    xHalf.visible = true;
    void prof;
  }
  const tipTarget = () => st.mode === 'prof' ? 10 : TIP_Y + 1; // profunda: resistencia en la carina y 1 cm atrás
  const tipY = () => THREE.MathUtils.lerp(TOP_Y + 20, tipTarget(), st.depth);

  function update(dt, t) {
    geomFor();
    st.t = t;
    if (cross.visible) return;
    const y0 = tipY(), len = TOP_Y + 40 - y0;
    cath.scale.y = len; cath.position.set(0, y0 + len / 2, 0);
    cathTip.position.set(0, y0, 0); cathTip.visible = y0 < TOP_Y + 18;
    const rc = st.fr / 6;
    eyes[0].position.set(rc + 0.02, y0 + rc * 2.4, 0); eyes[0].rotation.y = Math.PI / 2;
    eyes[1].position.set(-rc - 0.02, y0 + rc * 3.6, 0); eyes[1].rotation.y = -Math.PI / 2;
    // secreciones: se desprenden y suben por la sonda al aspirar
    const ri = st.ett / 2;
    for (const b of blobs) {
      const present = b.low ? (st.mode === 'prof' ? 1 : st.sec > 0.5 ? 1 : 0) : clamp(st.sec * 1.4 - (b.ph / 6) * 0.4, 0, 1);
      const r = b.low ? TR_R - 0.6 : ri - 0.5;
      const wob = Math.sin(t * 1.3 + b.ph) * 0.15;
      let x = Math.cos(b.a) * r, z = -Math.abs(Math.sin(b.a)) * r, y = b.y + wob;
      let s = b.s * present;
      const reach = b.low ? st.mode === 'prof' : true;
      if (st.suck > 0 && reach && present > 0) {
        const k = sstep(0, 1, st.suck * 1.4 - (b.y - y0) / 400);
        x *= 1 - k; z *= 1 - k; y += k * (TOP_Y - b.y) * sstep(0.4, 1, k); s *= 1 - 0.7 * k;
      }
      b.m.position.set(x, y, z); b.m.scale.set(s * 1.3, s * 0.8, s); b.m.visible = s > 0.05;
    }
    // aire alrededor de la sonda (solo si queda espacio y hay succión)
    const room = ri - rc;
    for (const a of air) {
      const on = st.suck > 0.05 && st.gap > 0 && room > 0.6 && y0 < TOP_Y;
      a.m.visible = on;
      if (!on) continue;
      const k = (a.k + t * 0.35) % 1;
      const yy = THREE.MathUtils.lerp(TOP_Y, y0 + 2, k);
      const ang = a.k * Math.PI * 2;
      const rr = k > 0.9 ? THREE.MathUtils.lerp(rc + room / 2, 0, (k - 0.9) / 0.1) : rc + room / 2;
      a.m.position.set(Math.cos(ang) * rr, yy, Math.sin(ang) * rr);
    }
  }

  function setCross(v) {
    cross.visible = v;
    for (const o of group.children) if (o !== cross) o.visible = !v;
    if (v) geomFor();
  }

  function labels() {
    if (cross.visible) return [];
    const y0 = tipY();
    const L = [
      ['Tubo endotraqueal', V(st.ett / 2 + 2, 175, 0)],
      ['Cuff', V(TR_R + 1, TIP_Y + 24, 0)],
      ['Carina', V(0, -2, 4)],
      ['Tráquea (corte)', V(-TR_R - 2, 120, -2)],
    ];
    if (y0 < TOP_Y) L.push([st.suck > 0 ? 'Sonda aspirando' : 'Sonda sin succión', V(0, y0 - 3, 2)]);
    return L;
  }
  update(0, 0);
  return { group, st, update, labels, setCross, cross, carinaPt, TIP_Y, TOP_Y };
}
