// Jeringas realistas en milímetros: despiece de una jeringa de 10 mL Luer-lock y fila de tipos habituales.
// Los largos de cada escala salen del volumen y del diámetro interno: L = V / (π r²).
import * as THREE from 'three';

const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
const PI = Math.PI;

// ---------------------------------------------------------------- materiales
const M = {
  pp: () => new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: 0.1, transmission: 1, thickness: 1.2, ior: 1.49, specularIntensity: 0.9, clearcoat: 0.6, clearcoatRoughness: 0.08, side: THREE.DoubleSide }),
  rod: () => new THREE.MeshPhysicalMaterial({ color: 0xf2f5f8, roughness: 0.32, transmission: 0.45, thickness: 2.5, ior: 1.49 }),
  rubber: () => new THREE.MeshPhysicalMaterial({ color: 0x2b2d33, roughness: 0.5, sheen: 0.4, sheenColor: 0x6d7380, clearcoat: 0.15 }),
  steel: () => new THREE.MeshPhysicalMaterial({ color: 0xe6ebf1, metalness: 1, roughness: 0.1 }),
  tint: (c, tr = 0.55) => new THREE.MeshPhysicalMaterial({ color: c, roughness: 0.22, transmission: tr, thickness: 2, ior: 1.49, clearcoat: 0.5 }),
  liquid: (c = 0xcfe8ff) => new THREE.MeshPhysicalMaterial({ color: c, roughness: 0.04, transmission: 0.85, thickness: 6, ior: 1.33, transparent: true, opacity: 0.9 }),
};

// Revoluciona un perfil [[radio, x], ...] alrededor del eje X.
function lathe(prof, mat, seg = 48) {
  const g = new THREE.LatheGeometry(prof.map(([r, x]) => new THREE.Vector2(r, x)), seg);
  const m = new THREE.Mesh(g, mat); m.rotation.z = -PI / 2; m.castShadow = true; return m;
}
function tube(r, x0, x1, mat, seg = 40, open = false) {
  const g = new THREE.CylinderGeometry(r, r, x1 - x0, seg, 1, open);
  const m = new THREE.Mesh(g, mat); m.rotation.z = -PI / 2; m.position.x = (x0 + x1) / 2; m.castShadow = true; return m;
}

// Escala impresa sobre el cilindro: el lienzo va a lo largo del eje (izquierda = volumen máximo, derecha = cero).
function scaleBand({ V, minor, major, ro, L, units = 'mL', mult = 1, ink = '#16233a' }) {
  const W = Math.min(4096, Math.max(1024, Math.round(L * 34))), H = 256;
  const c = document.createElement('canvas'); c.width = W; c.height = H;
  const x = c.getContext('2d');
  x.clearRect(0, 0, W, H);
  x.strokeStyle = x.fillStyle = ink;
  const n = Math.round(V / minor);
  const fmt = v => {
    const s = (Math.round(v * mult * 1000) / 1000).toString().replace('.', ',');
    return s;
  };
  for (let i = 0; i <= n; i++) {
    const v = i * minor, px = W * (1 - v / V);
    const isMaj = Math.abs(v / major - Math.round(v / major)) < 1e-6;
    const half = Math.abs((v / major) * 2 - Math.round((v / major) * 2)) < 1e-6;
    x.lineWidth = isMaj ? 5 : 3;
    x.beginPath(); x.moveTo(px, H * 0.18); x.lineTo(px, H * (isMaj ? 0.62 : half ? 0.5 : 0.4)); x.stroke();
    if (isMaj && i > 0) {
      x.font = `bold ${Math.round(H * 0.24)}px Inter, Arial, sans-serif`; x.textAlign = 'center';
      x.fillText(fmt(v), Math.min(W - 40, Math.max(40, px)), H * 0.88);
    }
  }
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8;
  const span = PI * 0.75, mid = 1.75 * PI; // banda centrada entre la cara superior y la frontal
  const g = new THREE.CylinderGeometry(ro + 0.04, ro + 0.04, L, 64, 1, true, mid - span / 2, span);
  const uv = g.attributes.uv; // girar las UV: u a lo largo del eje, v alrededor
  for (let i = 0; i < uv.count; i++) { const u = uv.getX(i), v = uv.getY(i); uv.setXY(i, v, 1 - u); }
  const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false, toneMapped: false }));
  m.rotation.z = -PI / 2; m.renderOrder = 2;
  return m;
}

class Helix extends THREE.Curve {
  constructor(r, len, turns) { super(); this.r = r; this.len = len; this.turns = turns; }
  getPoint(t, o = new THREE.Vector3()) { const a = t * this.turns * 2 * PI; return o.set(t * this.len, Math.cos(a) * this.r, Math.sin(a) * this.r); }
}

// ---------------------------------------------------------------- una jeringa
// d: diámetro interno (mm). V: volumen nominal (mL). minor/major: marcas de escala.
export function makeRealSyringe(o) {
  const { V, d, minor, major, lock = true, units = 'mL', mult = 1, needle = null, fixed = false, oral = false, safety = false, capColor = 0x2fa84f, liquid = 0xcfe8ff, rodColor = null } = o;
  const ri = d / 2, wall = Math.max(0.55, d * 0.06), ro = ri + wall;
  const L = (V * 1000) / (PI * ri * ri); // mm de escala
  const back = Math.max(6, d * 0.45), front = 2.2;
  const Lb = back + L + front;         // largo del cilindro
  const xz = Lb - front;               // línea del cero
  const g = new THREE.Group();
  const parts = {};
  const add = (k, obj) => { (parts[k] ||= new THREE.Group()).add(obj); return obj; };

  // cilindro con hombro y cono
  const tipR = oral ? 2.6 : 1.98, tipLen = oral ? 6 : 7.5;
  const shoulder = Math.max(2.2, ro * 0.35);
  const prof = [[ri, 0.6], [ri, Lb], [tipR * 0.55, Lb + shoulder * 0.7], [0.7, Lb + shoulder * 0.7 + tipLen], [0.001, Lb + shoulder * 0.7 + tipLen]];
  const outer = [[ro, 0], [ro, Lb], [tipR * 1.05, Lb + shoulder], [tipR, Lb + shoulder], [tipR * 0.95, Lb + shoulder + tipLen]];
  const barrelMat = M.pp();
  const barrel = new THREE.Group();
  barrel.add(lathe([[ri, 0], ...outer, [0.75, Lb + shoulder + tipLen], [0.75, Lb + shoulder]], barrelMat, 64));
  barrel.add(lathe(prof.slice(0, 2).map(([r, x]) => [r, x]), barrelMat, 64));
  add('barrel', barrel);
  // aletas (tope de dedos)
  const fw = ro * 2 + Math.max(10, d * 0.9), fh = ro * 2 + 1.5;
  const sh = new THREE.Shape();
  sh.absellipse(0, 0, fw / 2, fh / 2, 0, 2 * PI);
  const hole = new THREE.Path(); hole.absarc(0, 0, ri * 0.98, 0, 2 * PI, true); sh.holes.push(hole);
  const flange = new THREE.Mesh(new THREE.ExtrudeGeometry(sh, { depth: 1.6, bevelEnabled: true, bevelSize: 0.35, bevelThickness: 0.35, bevelSegments: 3, curveSegments: 48 }), M.tint(0xffffff, 0.7));
  flange.rotation.y = PI / 2; flange.position.x = -1.6; flange.castShadow = true; add('barrel', flange);
  const tipX = Lb + shoulder;
  // collarín Luer-lock con rosca interna
  if (lock && !oral && !fixed) {
    const col = new THREE.Group();
    col.add(lathe([[3.55, tipX - 0.2], [4.35, tipX - 0.2], [4.35, tipX + 6.6], [3.55, tipX + 6.6], [3.55, tipX - 0.2]], M.tint(0xffffff, 0.6)));
    const th = new THREE.Mesh(new THREE.TubeGeometry(new Helix(3.45, 5.6, 2.2), 120, 0.28, 8), M.tint(0xffffff, 0.4));
    th.position.x = tipX + 0.6; col.add(th);
    add('barrel', col);
  }
  if (oral) { // jeringa enteral ENFit: conector hembra con rosca externa (ISO 80369-3), lila
    const lil = 0x9b6fd1, ef = new THREE.Group();
    ef.add(lathe([[2.4, tipX - 0.4], [3.1, tipX - 0.4], [3.1, tipX + 6], [2.4, tipX + 6], [2.4, tipX - 0.4]], M.tint(0xffffff, 0.55)));
    const th = new THREE.Mesh(new THREE.TubeGeometry(new Helix(3.15, 4.4, 1.6), 100, 0.3, 8), M.tint(lil, 0.3));
    th.position.x = tipX + 0.8; ef.add(th);
    add('barrel', ef);
  }
  // escala
  const band = scaleBand({ V, minor, major, ro, L, units, mult, ink: oral ? '#5b2d93' : '#16233a' });
  band.position.x = xz - L / 2; add('scale', band);

  // émbolo: goma + vástago en cruz + apoyo del pulgar
  const sl = Math.max(5, Math.min(9, d * 0.5));
  const stopper = lathe([[0.001, -sl], [ri * 0.9, -sl], [ri * 0.92, -sl + 0.6], [ri + 0.03, -sl + 1.1], [ri + 0.03, -sl + 2.1], [ri * 0.92, -sl + 2.6], [ri * 0.92, -2.9], [ri + 0.03, -2.4], [ri + 0.03, -1.3], [ri * 0.9, -0.8], [Math.min(ri * 0.55, tipR * 0.6), 0], [0.001, 0.35]], M.rubber(), 48);
  const stopperG = new THREE.Group(); stopperG.add(stopper); add('stopper', stopperG);
  const rodLen = xz - sl + 3.5;
  const rodM = M.rod(); if (rodColor) rodM.color.set(rodColor);
  const rod = new THREE.Group();
  const rw = ri * 1.7, rt = Math.max(0.9, d * 0.08);
  const r1 = new THREE.Mesh(new THREE.BoxGeometry(rodLen, rt, rw), rodM); r1.position.x = -rodLen / 2; rod.add(r1);
  const r2 = r1.clone(); r2.rotation.x = PI / 2; rod.add(r2);
  rod.add(Object.assign(tube(ri * 0.82, -1.2, 0, rodM), {}));
  const thumb = tube(ro + Math.max(1.2, d * 0.1), -rodLen - 1.6, -rodLen, rodM); rod.add(thumb);
  rod.traverse(m => { if (m.isMesh) m.castShadow = true; });
  add('rod', rod);

  // líquido
  const liq = tube(ri * 0.985, 0, 1, M.liquid(liquid), 40); liq.castShadow = false; g.add(liq);

  // aguja: pabellón (color ISO 6009), cánula con bisel y capuchón
  if (needle) {
    const { od, len, hub = 0x2fa84f } = needle;
    const ng = new THREE.Group();
    const hx = fixed ? tipX - 0.5 : tipX + 0.4;
    if (!fixed) {
      ng.add(lathe([[2.05, hx], [3.4, hx], [3.4, hx + 1.2], [2.9, hx + 1.2], [2.6, hx + 8], [1.5, hx + 12], [0.9, hx + 13.5], [0.001, hx + 13.5]], M.tint(hub, 0.35)));
      for (const s of [-1, 1]) { const lug = new THREE.Mesh(new THREE.BoxGeometry(1.2, 1.1, 1.6), M.tint(hub, 0.35)); lug.position.set(hx + 0.6, s * 3.7, 0); ng.add(lug); }
    }
    const cx = fixed ? tipX + tipLen - 1 : hx + 12;
    const cg = new THREE.CylinderGeometry(od / 2, od / 2, len, 20, 1);
    const p = cg.attributes.position, k = 1 / Math.tan((12 * PI) / 180);
    for (let i = 0; i < p.count; i++) if (p.getY(i) > len / 2 - 1e-6) p.setY(i, p.getY(i) - (od / 2 - p.getX(i)) * k);
    cg.computeVertexNormals();
    const can = new THREE.Mesh(cg, M.steel()); can.rotation.z = -PI / 2; can.position.x = cx + len / 2; can.castShadow = true;
    ng.add(can);
    add(fixed ? 'barrel' : 'needle', ng);
    const capLen = len + (fixed ? 6 : 10);
    const cap = lathe([[0.001, 0], [fixed ? 2.3 : 3.2, 0], [fixed ? 2.3 : 3.0, 2], [fixed ? 1.6 : 1.9, capLen - 1], [0.6, capLen], [0.001, capLen]], M.tint(capColor, 0.45));
    cap.position.x = cx - (fixed ? 1 : 3); const capG = new THREE.Group(); capG.add(cap); add('cap', capG);
    parts.cap.userData.base = 0;
    parts.cap.userData.len = capLen;
    parts.cap.visible = false;
  }
  // dispositivo de seguridad: protector con bisagra en el pabellón
  if (safety && needle) {
    const sg = new THREE.Group();
    const shM = M.tint(0xffffff, 0.5);
    const ch = new THREE.Mesh(new THREE.BoxGeometry(needle.len * 0.92, 2.2, 2.6), shM); ch.position.x = needle.len * 0.46; sg.add(ch);
    const slot = new THREE.Mesh(new THREE.BoxGeometry(needle.len * 0.9, 1.0, 1.1), M.tint(0xdfe8f2, 0.2)); slot.position.set(needle.len * 0.46, -0.7, 0); sg.add(slot);
    sg.position.set(tipX + 1, 3.4, 0); sg.rotation.z = 0.32;
    add('needle', sg);
    parts.shield = sg;
  }
  for (const k of ['barrel', 'scale', 'stopper', 'rod', 'needle', 'cap']) if (parts[k]) g.add(parts[k]);

  const tipEnd = needle ? (fixed ? tipX + tipLen - 1 + needle.len : tipX + 12.4 + needle.len) : tipX + tipLen + (lock && !oral ? 0 : 0);
  const S = { fill: 0, ex: 0 };
  function apply() {
    const vol = Math.max(0, Math.min(V, S.fill));
    const xs = xz - (vol / V) * L;
    const e = S.ex;
    // despiece compacto: las piezas se separan hacia el observador (z) para que quepan en pantalla
    const sEx = Math.min(1, e * 1.6), rEx = Math.min(1, Math.max(0, e * 1.6 - 0.2));
    parts.stopper.position.set(xs - sEx * 4, 0, sEx * (ro * 2 + 10));
    parts.rod.position.set(xs - sl - rEx * 18, 0, rEx * (ro * 2 + 34));
    if (parts.needle) parts.needle.position.set(e * 16, 0, -e * 24);
    if (parts.cap) parts.cap.position.set(e * 16, 0, -e * 44);
    parts.scale.position.y = e * 0;
    const ll = xz - xs;
    liq.visible = vol > V * 0.002 && e < 0.05;
    liq.scale.y = Math.max(0.01, ll); liq.position.x = xs + ll / 2;
  }
  apply();
  return {
    group: g, parts, L, Lb, xz, tipX, tipEnd, V, d, ri, ro, units, mult,
    setFill(v) { S.fill = v; apply(); }, setExplode(e) { S.ex = e; apply(); },
    markX: v => xz - (v / V) * L, stopperFront: () => xz - (Math.min(V, S.fill) / V) * L, showCap(v) { if (parts.cap) parts.cap.visible = v; },
  };
}

// ---------------------------------------------------------------- escena
// Diámetros internos aproximados de jeringas comerciales (mm).
export const TYPES = [
  { id: 'ins', nombre: 'Insulina 50 U (0,5 mL)', V: 0.5, d: 4.7, minor: 0.01, major: 0.05, units: 'U', mult: 100, fixed: true, needle: { od: 0.3, len: 8 }, capColor: 0xff7a1a, rod: 0xfff6ec,
    uso: 'Solo insulina U-100', esc: 'Marcas en unidades (U), no en mL. Capuchón naranja.', d2: 'Graduada en unidades porque la insulina se indica en unidades. Nunca se usa una jeringa en mL para insulina. Aguja fija y muy fina, sin espacio muerto en el cono.' },
  { id: 'tb', nombre: 'Tuberculina 1 mL', V: 1, d: 4.7, minor: 0.01, major: 0.1, needle: { od: 0.45, len: 16, hub: 0x8a5a3a }, capColor: 0x8a5a3a,
    uso: 'Dosis pequeñas y precisas', esc: 'Marca cada 0,01 mL.', d2: 'Cilindro muy delgado: 1 mL ocupa casi 6 cm de escala, por eso permite medir centésimas (pediatría, vacunas, intradérmica).' },
  { id: 's3', nombre: '3 mL', V: 3, d: 8.7, minor: 0.1, major: 0.5, needle: { od: 0.64, len: 25, hub: 0x2b56c6 }, capColor: 0x2b56c6,
    uso: 'IM y SC habituales', esc: 'Marca cada 0,1 mL.', d2: 'La más usada para inyecciones IM y SC: medir décimas basta para la mayoría de las dosis.' },
  { id: 's5', nombre: '5 mL', V: 5, d: 12.1, minor: 0.2, major: 1, needle: { od: 0.8, len: 38, hub: 0x2fa84f }, capColor: 0x2fa84f,
    uso: 'Cargar y diluir', esc: 'Marca cada 0,2 mL.', d2: 'Las de 5 y 10 mL suelen estar graduadas cada 0,2 mL (quintos de mL).' },
  { id: 's10', nombre: '10 mL', V: 10, d: 14.5, minor: 0.2, major: 1,
    uso: 'Lavado de catéteres y bolos EV', esc: 'Marca cada 0,2 mL.', d2: 'Para lavar catéteres se usa una jeringa de diámetro de 10 mL: con la misma fuerza, una jeringa más fina genera más presión (P = F / A) y puede dañar el catéter.' },
  { id: 's20', nombre: '20 mL', V: 20, d: 19.1, minor: 1, major: 5,
    uso: 'Diluir y cargar volúmenes mayores', esc: 'Marca cada 1 mL.', d2: 'Para volúmenes de 10 a 20 mL, como diluir un fármaco antes de administrarlo. Su escala es más gruesa: no sirve para medir décimas de mL.' },
  { id: 's60', nombre: '50/60 mL (bomba)', V: 60, d: 26.6, minor: 1, major: 10, lock: true,
    uso: 'Bombas de jeringa e irrigación', esc: 'Marca cada 1 mL.', d2: 'Graduada en mL enteros. Con cono Luer-lock para que la línea no se suelte en la bomba.' },
  { id: 'oral', nombre: 'Enteral ENFit 10 mL (lila)', V: 10, d: 14.5, minor: 0.5, major: 1, oral: true, lock: false, rod: 0x9b6fd1,
    uso: 'Solo vía oral o sonda enteral', esc: 'Émbolo y escala lila. Conector ENFit (ISO 80369-3).', d2: 'El conector ENFit no calza en un acceso endovenoso ni respiratorio: evita administrar por error una fórmula o un fármaco oral en la vena. El lila es el color más usado para identificarlas.' },
  { id: 'oral60', nombre: 'Enteral ENFit 50/60 mL (lila)', V: 60, d: 26.6, minor: 1, major: 10, oral: true, lock: false, rod: 0x9b6fd1,
    uso: 'Alimentación en bolo y lavado de sonda enteral', esc: 'Émbolo y escala lila. Conector ENFit.', d2: 'Para administrar alimentación o agua en bolo y lavar la sonda. Igual que la de 10 mL, su conector no calza en un acceso endovenoso.' },
  { id: 'seg', nombre: 'Con dispositivo de seguridad', V: 3, d: 8.7, minor: 0.1, major: 0.5, safety: true, needle: { od: 0.64, len: 25, hub: 0x2b56c6 }, capColor: 0x2b56c6,
    uso: 'Prevención de pinchazos', esc: 'Protector que cubre la aguja tras usarla.', d2: 'El protector se activa con una mano apenas se retira la aguja; no se reencapucha. Va directo al contenedor de cortopunzantes.' },
];

export const PARTS = [
  { id: 'cil', k: 'barrel', n: 'Cilindro', f: 'Contiene el líquido. Es transparente para ver el volumen y las burbujas.' },
  { id: 'esc', k: 'scale', n: 'Escala graduada', f: 'En mL (o U en la de insulina). Se lee donde coincide el borde anterior de la goma.' },
  { id: 'ale', k: 'barrel', n: 'Aletas (tope de dedos)', f: 'Apoyo del índice y el medio para aspirar e inyectar con control.' },
  { id: 'emb', k: 'rod', n: 'Émbolo', f: 'Vástago en cruz: rígido y liviano. Se empuja desde el apoyo del pulgar.' },
  { id: 'gom', k: 'stopper', n: 'Goma del émbolo', f: 'Sella el cilindro para que no haya fugas ni entre aire. Su borde anterior marca la dosis.' },
  { id: 'con', k: 'barrel', n: 'Cono Luer-lock', f: 'Rosca que asegura la aguja, la llave o el conector. El Luer-slip es a presión y sin rosca.' },
  { id: 'pab', k: 'needle', n: 'Pabellón', f: 'Se acopla al cono. Su color indica el calibre (ISO 6009).' },
  { id: 'can', k: 'needle', n: 'Cánula', f: 'Acero inoxidable. El largo se elige según la vía y el paciente.' },
  { id: 'bis', k: 'needle', n: 'Bisel', f: 'Punta en ángulo que abre una pequeña ranura en la piel.' },
  { id: 'cap', k: 'cap', n: 'Capuchón', f: 'Mantiene estéril la aguja hasta usarla. Una aguja usada no se reencapucha.' },
];

export function createSyringeScene() {
  const group = new THREE.Group();
  const table = new THREE.Mesh(new THREE.BoxGeometry(420, 4, 300), new THREE.MeshStandardMaterial({ color: 0x18212f, roughness: 0.85 }));
  table.position.y = -14; table.receiveShadow = true; group.add(table);
  const drape = new THREE.Mesh(new THREE.BoxGeometry(300, 0.6, 220), new THREE.MeshStandardMaterial({ color: 0x2d5f7c, roughness: 0.95 }));
  drape.position.set(0, -11.7, 0); drape.receiveShadow = true; group.add(drape);

  // ---- despiece: jeringa de 10 mL con aguja 21 G × 38 mm
  const partsG = new THREE.Group(); group.add(partsG);
  const main = makeRealSyringe({ V: 10, d: 14.5, minor: 0.2, major: 1, needle: { od: 0.82, len: 38, hub: 0x2fa84f }, capColor: 0x2fa84f });
  main.group.position.set(-60, 0, 0); partsG.add(main.group);
  main.setFill(4); main.showCap(true);

  // ---- tipos
  const typesG = new THREE.Group(); group.add(typesG);
  let zc = 0;
  const rows = TYPES.map((t, i) => {
    const s = makeRealSyringe({ ...t, rodColor: t.rod });
    const half = s.ro + 4.5;
    zc += (i ? half : 0); const z = zc; zc += half + 5;
    s.group.position.set(-40 - s.xz * 0.5, 0, z);
    if (t.id === 's60' || t.id === 'oral60') s.group.position.x = -40 - s.xz * 0.5 + 10;
    typesG.add(s.group);
    return { t, s, z };
  });
  rows.forEach(r => { r.s.group.position.z -= zc / 2; });

  const st = { view: 'partes', ex: 0, exT: 0, vol: 0.5, auto: true };
  function setView(v) { st.view = v; partsG.visible = v === 'partes'; typesG.visible = v === 'tipos'; if (v === 'partes') { st.exT = 0; st.auto = true; } }
  function setVolume(v) { st.vol = v; rows.forEach(({ s }) => s.setFill(Math.min(v, s.V))); }
  function setExplode(e) { st.auto = false; st.ex = e; main.setExplode(e); }
  setVolume(0.5); setView('partes');

  const wp = (s, x, y = 0, z = 0) => s.group.localToWorld(V3(x, y, z));
  function labels() {
    group.updateMatrixWorld(true);
    if (st.view === 'partes') {
      const s = main, e = st.ex, P = s.parts;
      const L = [];
      L.push(['Cilindro', wp(s, s.Lb * 0.18, s.ro + 2, 0)]);
      L.push(['Escala (mL)', wp(s, s.xz - s.L * 0.55, s.ro + 1, s.ro * 0.6)]);
      L.push(['Aletas', wp(s, -1, 0, -(s.ro + 9))]);
      L.push(['Cono Luer-lock', wp(s, s.tipX + 3, 5.5, 0)]);
      L.push(['Goma del émbolo', P.stopper.localToWorld(V3(-3, s.ri + 2, 0))]);
      L.push(['Émbolo', P.rod.localToWorld(V3(-s.xz * 0.5, s.ri + 1, 0))]);
      L.push(['Apoyo del pulgar', P.rod.localToWorld(V3(-(s.xz - 5) - 1, -(s.ro + 4), 0))]);
      if (e > 0.35) {
        L.push(['Pabellón (color = calibre)', P.needle.localToWorld(V3(s.tipX + 6, -5, 0))]);
        L.push(['Cánula', P.needle.localToWorld(V3(s.tipX + 30, 2, 0))]);
        L.push(['Bisel', P.needle.localToWorld(V3(s.tipX + 12.4 + 38, -2, 0))]);
        L.push(['Capuchón', P.cap.localToWorld(V3(s.tipX + 30, 4.5, 0))]);
      }
      return L;
    }
    return rows.map(({ t, s }) => {
      const over = st.vol > s.V + 1e-9;
      const shown = Math.min(st.vol, s.V);
      const mmPer = s.L / s.V;
      const read = t.units === 'U' ? `${Math.round(shown * 100)} U` : `${String(Math.round(shown * 100) / 100).replace('.', ',')} mL`;
      return [`${t.nombre} · ${over ? 'no cabe' : read} · 1 ${t.units === 'U' ? 'U' : 'mL'} = ${t.units === 'U' ? (mmPer / 100).toFixed(2).replace('.', ',') : Math.round(mmPer)} mm`, wp(s, s.tipEnd + 6, 0, 0), over ? 'warn' : ''];
    });
  }
  function update(dt) {
    if (st.view === 'partes' && st.auto) {
      st.exT += dt;
      const t = Math.max(0, Math.min(1, (st.exT - 1.2) / 2.2));
      st.ex = t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
      main.setExplode(st.ex);
      if (st.exT > 3.6) st.auto = false;
    }
  }
  return { group, st, setView, setVolume, setExplode, labels, update, main, rows };
}
