// Errores de administración y su consecuencia visible: mismo tejido, técnica correcta (izquierda) frente a la técnica con el error (derecha). Medidas en mm.
import * as THREE from 'three';

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const ease = t => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
const seg = (t, a, b) => ease(clamp((t - a) / (b - a)));

export const MED_SRC = {
  hepb: 'https://www.cdc.gov/mmwr/preview/mmwrhtml/00000492.htm',
  enox: 'https://www.accessdata.fda.gov/drugsatfda_docs/label/2009/020164s083lbl.pdf',
  furo: 'https://dailymed.nlm.nih.gov/dailymed/lookup.cfm?setid=7b9af6a4-e1da-eb95-e053-2991aa0a031d',
};

export const MED_ERRORS = {
  imcorta: {
    chip: 'IM con aguja corta', titulo: 'Aguja demasiado corta en una inyección IM', bien: 'Llega al músculo', mal: 'Queda en la grasa', tiempo: 'minutos después',
    que: 'Si la aguja no atraviesa la grasa, el fármaco queda en el tejido subcutáneo. La grasa tiene pocos capilares: el fármaco se absorbe más lento y de forma irregular.',
    efecto: [['Absorción', '↓', 'más lenta e irregular que en el músculo'], ['Eficacia', '↓', 'los CDC mostraron menos defensas cuando la vacuna de la hepatitis B se inyectaba en el glúteo, probablemente en la grasa']],
    evitar: 'Elegir el largo de la aguja según el sitio y la grasa del paciente: pruébalo en «Capas y ángulos». Inyectar a 90°.',
    src: [['CDC · MMWR 1985', 'hepb']],
  },
  masaje: {
    chip: 'Masajear tras heparina SC', titulo: 'Masajear el sitio después de una heparina subcutánea', bien: 'Sin frotar', mal: 'Frotado', tiempo: 'horas después',
    que: 'La heparina y la enoxaparina frenan la coagulación. Frotar el sitio daña capilares pequeños y la sangre que sale coagula mal: aparece un hematoma.',
    efecto: [['Hematoma', '↑', 'moretón en el sitio de punción']],
    evitar: 'No frotar ni masajear al terminar: la ficha técnica de la enoxaparina lo indica para disminuir los hematomas. Rotar los sitios de inyección.',
    src: [['Ficha técnica enoxaparina (FDA)', 'enox']],
  },
  bolo: {
    chip: 'Bolo EV rápido', titulo: 'Bolo EV más rápido de lo indicado', bien: 'Lento, según indicación', mal: 'Rápido', tiempo: 'segundos después',
    que: 'Por vía EV todo el fármaco entra de inmediato a la sangre. Si se pasa muy rápido, llega a los órganos una concentración alta de golpe, antes de diluirse en la sangre.',
    efecto: [['Efectos adversos', '↑', 'aparecen o se intensifican. Ejemplo: la furosemida se inyecta lento, en 1 a 2 minutos; su daño al oído (tinnitus, hipoacusia) se asocia a la inyección rápida']],
    evitar: 'Revisar en la ficha técnica o el protocolo la velocidad de cada fármaco y medirla con reloj.',
    src: [['Ficha técnica furosemida (DailyMed)', 'furo']],
  },
};

const EPI = 0.45, DER = 2.0, FAT = 14, FAS = 0.6, MUS = 16, W = 30, D = 14;
const mat = (color, o = {}) => new THREE.MeshPhysicalMaterial({ color, roughness: 0.55, clearcoat: 0.15, ...o });
const SURF = 0, Y_FAT = -(EPI + DER), Y_FAS = Y_FAT - FAT, Y_MUS = Y_FAS - FAS;

function block(parent, x) {
  const g = new THREE.Group(); g.position.x = x; parent.add(g);
  const lay = (y0, h, m) => { const b = new THREE.Mesh(new THREE.BoxGeometry(W, h, D), m); b.position.set(0, y0 - h / 2, -D / 2); g.add(b); return b; };
  lay(SURF, EPI, mat(0xe8b291)); lay(-EPI, DER, mat(0xe39a88));
  const fat = lay(Y_FAT, FAT, mat(0xf2d78c, { roughness: 0.7 })); lay(Y_FAS, FAS, mat(0xf1ece0)); lay(Y_MUS, MUS, mat(0xb0414a, { roughness: 0.6 }));
  // lóbulos de grasa y fibras en la cara de corte
  const lobM = mat(0xf7e3a4, { roughness: 0.75 });
  for (let i = 0; i < 26; i++) { const s = new THREE.Mesh(new THREE.SphereGeometry(0.8 + ((i * 37) % 10) / 10, 10, 8), lobM); s.position.set(-W / 2 + 1.5 + ((i * 53) % 27), Y_FAT - 1.5 - ((i * 31) % 11), 0.1); s.scale.z = 0.3; g.add(s); }
  const fibM = new THREE.MeshBasicMaterial({ color: 0x8a2c35 });
  for (let i = 0; i < 7; i++) { const f = new THREE.Mesh(new THREE.BoxGeometry(W - 1, 0.12, 0.1), fibM); f.position.set(0, Y_MUS - 1.5 - i * 2, 0.06); g.add(f); }
  // capilares: muchos en el músculo, pocos en la grasa
  const capM = new THREE.MeshBasicMaterial({ color: 0xd8283c });
  const caps = [];
  const addCap = (n, y0, h) => { for (let i = 0; i < n; i++) { const c = new THREE.Mesh(new THREE.TorusGeometry(0.45, 0.11, 6, 12), capM); c.position.set(-W / 2 + 2 + ((i * 7.3) % (W - 4)), y0 - 1 - ((i * 3.7) % (h - 2)), 0.12); g.add(c); caps.push(c); } };
  addCap(14, Y_MUS, MUS); addCap(3, Y_FAT, FAT);
  return { g, caps };
}

export function createMedConsequenceScene() {
  const group = new THREE.Group();
  const sides = [-17, 17].map(x => {
    const b = block(group, x);
    // aguja y jeringa simplificadas
    const asm = new THREE.Group(); b.g.add(asm);
    const steel = new THREE.MeshPhysicalMaterial({ color: 0xdfe6ee, metalness: 1, roughness: 0.18 });
    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.35, 1, 12), steel); asm.add(shaft);
    const hub = new THREE.Mesh(new THREE.CylinderGeometry(1.2, 0.8, 5, 16), mat(0x2fa84f)); asm.add(hub);
    const barrel = new THREE.Mesh(new THREE.CylinderGeometry(3, 3, 22, 24, 1, true), new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: 0.05, transparent: true, opacity: 0.35, side: THREE.DoubleSide })); asm.add(barrel);
    // depósito, hematoma, gasa
    const depM = new THREE.MeshPhysicalMaterial({ color: 0x5fd0ff, roughness: 0.2, transparent: true, opacity: 0.85, emissive: 0x0b3550 });
    const dep = new THREE.Mesh(new THREE.SphereGeometry(1, 24, 16), depM); b.g.add(dep);
    const parts = new THREE.Group(); b.g.add(parts);
    for (let i = 0; i < 18; i++) { const p = new THREE.Mesh(new THREE.SphereGeometry(0.28, 8, 6), depM); p.userData.k = i; parts.add(p); }
    const hemM = new THREE.MeshPhysicalMaterial({ color: 0x5a1d4f, roughness: 0.6, transparent: true, opacity: 0.85 });
    const hem = new THREE.Mesh(new THREE.SphereGeometry(1, 24, 16), hemM); b.g.add(hem);
    const bruise = new THREE.Mesh(new THREE.CircleGeometry(1, 40), new THREE.MeshBasicMaterial({ color: 0x5b2a6a, transparent: true, opacity: 0.0 })); bruise.rotation.x = -Math.PI / 2; bruise.position.set(0, SURF + 0.02, -D / 2); b.g.add(bruise);
    const gauze = new THREE.Mesh(new THREE.CylinderGeometry(4, 4, 0.6, 28), mat(0xf4f6f8, { roughness: 0.9 })); b.g.add(gauze);
    const finger = new THREE.Mesh(new THREE.CapsuleGeometry(1.6, 6, 8, 16), mat(0xdcab8a)); b.g.add(finger);
    // vena (corte longitudinal) con catéter para el bolo EV
    const vein = new THREE.Group(); vein.position.set(0, Y_FAT - 3.2, 0.95); b.g.add(vein);
    const vWall = new THREE.Mesh(new THREE.PlaneGeometry(W - 2, 4.6), new THREE.MeshBasicMaterial({ color: 0x6f3a6e })); vein.add(vWall);
    const vLum = new THREE.Mesh(new THREE.PlaneGeometry(W - 2, 3.6), new THREE.MeshBasicMaterial({ color: 0x5a0e1c })); vLum.position.z = 0.02; vein.add(vLum);
    const dye = new THREE.Group(); vein.add(dye);
    const dyeM = new THREE.MeshBasicMaterial({ color: 0x7fe3ff, transparent: true, opacity: 0.9 });
    for (let i = 0; i < 60; i++) { const d = new THREE.Mesh(new THREE.CircleGeometry(0.5, 12), dyeM); d.userData = { k: i, y: ((i * 0.37) % 1) * 3 - 1.5 }; d.position.z = 0.08; dye.add(d); }
    const cath = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.45, 12, 12), mat(0xf4fbff, { transmission: 0.4, transparent: true, opacity: 0.9 })); cath.rotation.z = Math.PI / 2 - 0.35; vein.add(cath);
    return { ...b, asm, shaft, hub, barrel, dep, parts, hem, bruise, gauze, finger, vein, dye, cath };
  });
  const st = { err: 'imcorta', t: 0 };
  function setError(e) { if (MED_ERRORS[e]) { st.err = e; st.t = 0; } }
  function placeNeedle(s, len, ins) { // 90°, desde arriba
    const tipY = SURF - len * ins;
    s.shaft.scale.y = len; s.shaft.position.set(0, tipY + len / 2, -D / 2 + 0.6);
    s.hub.position.set(0, tipY + len + 2.5, -D / 2 + 0.6);
    s.barrel.position.set(0, tipY + len + 16, -D / 2 + 0.6);
    return tipY;
  }
  function update(dt) {
    st.t = (st.t + dt) % 14; const t = st.t, E = st.err;
    sides.forEach((s, i) => {
      const bad = i === 1;
      const isEV = E === 'bolo';
      s.vein.visible = s.cath.visible = s.dye.visible = isEV;
      s.asm.visible = !isEV;
      s.gauze.visible = s.finger.visible = false; s.hem.visible = false; s.bruise.material.opacity = 0;
      s.parts.visible = false;
      if (isEV) {
        s.dep.visible = false;
        // flujo de izquierda a derecha; el catéter entra desde la izquierda
        const rate = bad ? 1 : 0.18; // fracción de partículas visibles
        s.dye.children.forEach(d => {
          const k = d.userData.k;
          if (bad) { // todo el volumen en pocos segundos: una nube densa que llena la vena
            const x = -W / 2 + 6 + (t - 1) * 10 - k * 0.28;
            d.visible = t > 1 && x > -W / 2 + 5 && x < W / 2 - 1.5; d.position.x = x; d.position.y = d.userData.y; d.scale.setScalar(1.15);
          } else { // goteo continuo y diluido
            const phase = (t * 5 + k * 0.55) % (W - 8);
            d.visible = t > 1 && t < 13 && k % 6 === 0; d.position.x = -W / 2 + 6 + phase; d.position.y = d.userData.y * 0.45; d.scale.setScalar(0.8);
          }
        });
        s.cath.position.set(-W / 2 + 4, 1.4, 0.08);
        return;
      }
      const len = E === 'imcorta' ? (bad ? 13 : 25) : 8;
      const ins = seg(t, 0.3, 1.6) * (1 - seg(t, 3.4, 4.2));
      const tipY = placeNeedle(s, len, ins);
      s.asm.visible = t < 4.4;
      const depY = SURF - len + 0.5;
      const grow = seg(t, 1.7, 3.2);
      let r = 2.6 * grow;
      if (E === 'imcorta') {
        // absorción: en el músculo el depósito se reduce rápido y las partículas van a los capilares; en la grasa casi no
        const ab = seg(t, 4.5, 11) * (bad ? 0.25 : 0.92);
        r *= 1 - ab * 0.85;
        s.parts.visible = t > 4.5 && t < 13;
        s.parts.children.forEach((p, k) => { const cap = s.caps[(k * 3) % (bad ? 3 : 14) + (bad ? 14 : 0)] || s.caps[0]; const u = clamp(((t - 4.5) * 0.35 - k * 0.04) % 1, 0, 1); p.visible = !bad || k < 4; p.position.lerpVectors(V(0, depY, 0.2), cap.position, u); });
      }
      if (E === 'masaje' && bad) {
        const rub = t > 4.4 && t < 7;
        s.gauze.visible = s.finger.visible = rub;
        const a = t * 9; s.gauze.position.set(Math.cos(a) * 2.2, SURF + 0.4, -D / 2 + Math.sin(a) * 2.2); s.finger.position.set(Math.cos(a) * 2.2, SURF + 4.6, -D / 2 + Math.sin(a) * 2.2);
        const h = seg(t, 6, 11);
        s.hem.visible = h > 0.01; s.hem.scale.set(8 * h, 3 * h, 0.8); s.hem.position.set(0.5, Y_FAT - 1.2, 0.5);
        s.bruise.material.opacity = 0.75 * h; s.bruise.scale.setScalar(6.5 * h + 0.01);
      }
      s.dep.visible = r > 0.05; s.dep.scale.set(r * 1.25, r, r); s.dep.position.set(0, depY, 0.2);
    });
  }
  function labels() {
    const E = MED_ERRORS[st.err]; group.updateMatrixWorld(true);
    const L = [];
    sides.forEach((s, i) => L.push([(i ? '✗ ' : '✓ ') + (i ? E.mal : E.bien), s.g.localToWorld(V(0, 26, 0)), i ? 'warn' : 'ok']));
    const t = st.t;
    if (st.err === 'imcorta') { L.push(['Grasa: pocos capilares', sides[1].g.localToWorld(V(W / 2 + 1, Y_FAT - 7, 0))]); L.push(['Músculo: muchos capilares', sides[0].g.localToWorld(V(-W / 2 - 1, Y_MUS - 8, 0))]); }
    if (st.err === 'masaje' && t > 4.4 && t < 7) L.push(['Frotando', sides[1].g.localToWorld(V(5, 7, -D / 2))]);
    if (st.err === 'masaje' && t > 8) L.push(['Hematoma', sides[1].g.localToWorld(V(8, Y_FAT - 1, 0))]);
    if (st.err === 'bolo') { L.push(['Concentración alta de golpe', sides[1].g.localToWorld(V(4, Y_FAT + 2.5, 0))]); L.push(['Se diluye en la sangre', sides[0].g.localToWorld(V(4, Y_FAT + 2.5, 0))]); }
    return L;
  }
  return { group, st, setError, update, labels };
}

// Curva ilustrativa de concentración en sangre: bolo lento frente a rápido.
export function boloChart() {
  const W = 300, H = 120, x0 = 30, y0 = 100;
  const curve = (peak, tPeak) => { let d = ''; for (let i = 0; i <= 60; i++) { const tt = i / 60 * 10; const c = tt < tPeak ? peak * tt / tPeak : peak * Math.exp(-(tt - tPeak) / 2.4); d += (i ? 'L' : 'M') + (x0 + tt * 26).toFixed(1) + ' ' + (y0 - c * 80).toFixed(1); } return d; };
  return `<svg class="abchart" viewBox="0 0 ${W} ${H}" role="img" aria-label="Concentración en sangre: bolo rápido supera el umbral de toxicidad; bolo lento no">
    <rect x="${x0}" y="${y0 - 80}" width="${W - x0 - 10}" height="${80 - 62}" fill="rgba(255,107,107,.15)"/>
    <text x="${W - 12}" y="${y0 - 66}" text-anchor="end" font-size="9" fill="#ff9b9b">zona de efectos adversos</text>
    <line x1="${x0}" y1="${y0}" x2="${W - 8}" y2="${y0}" stroke="#5b6b85"/><line x1="${x0}" y1="${y0}" x2="${x0}" y2="12" stroke="#5b6b85"/>
    <path d="${curve(0.98, 0.25)}" fill="none" stroke="#ff6b6b" stroke-width="2.2"/>
    <path d="${curve(0.62, 1.6)}" fill="none" stroke="#3fd9a0" stroke-width="2.2"/>
    <text x="${x0 + 14}" y="22" font-size="9.5" fill="#ff9b9b">rápido</text><text x="${x0 + 58}" y="56" font-size="9.5" fill="#7ff0c4">lento</text>
    <text x="${W - 10}" y="${y0 + 12}" text-anchor="end" font-size="9" fill="#8a9bb5">tiempo →</text>
    <text x="8" y="${y0 - 40}" font-size="9" fill="#8a9bb5" transform="rotate(-90 8 ${y0 - 40})">concentración</text>
  </svg>`;
}
