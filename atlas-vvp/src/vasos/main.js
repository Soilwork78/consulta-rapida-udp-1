// Anexo: árbol arterial y venoso en un cuerpo completo. Al acercarse a un sitio de punción se entra a la escena inmersiva.
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { MODES, CAMS, VESSELS, INFO, SPOTS, SRC, DISCLAIMER, ARM, armR, armX, legX, legR } from './data.js';
import { bodyShape, makeBody } from '../shared/body.js';
import { readRoute, writeRoute, linkButtonHTML, bindLinkButton, verifHTML } from '../route.js';
import { fitCamera, viewLayout } from '../shared/layout.js';

const $ = s => document.querySelector(s);
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const ease = t => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

const canvas = $('#scene');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.1;
const scene = new THREE.Scene(); scene.background = new THREE.Color(0x070b14);
scene.fog = new THREE.Fog(0x070b14, 420, 900);
const pmrem = new THREE.PMREMGenerator(renderer);
scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
const camera = new THREE.PerspectiveCamera(35, 1, 0.5, 3000);
const controls = new OrbitControls(camera, canvas);
controls.enableDamping = true; controls.dampingFactor = 0.08; controls.minDistance = 12; controls.maxDistance = 520;
scene.add(new THREE.HemisphereLight(0xcfe0ff, 0x10121c, 0.9));
const key = new THREE.DirectionalLight(0xffffff, 1.5); key.position.set(80, 220, 160); scene.add(key);
const rim = new THREE.DirectionalLight(0x7fd8ff, 1.0); rim.position.set(-120, 80, -140); scene.add(rim);
const floor = new THREE.Mesh(new THREE.CircleGeometry(90, 72), new THREE.MeshStandardMaterial({ color: 0x0f1728, roughness: 0.95 }));
floor.rotation.x = -Math.PI / 2; floor.position.y = -0.2; scene.add(floor);
const ringF = new THREE.Mesh(new THREE.RingGeometry(40, 40.4, 96), new THREE.MeshBasicMaterial({ color: 0x2dd4bf, transparent: true, opacity: 0.25 }));
ringF.rotation.x = -Math.PI / 2; ringF.position.y = 0; scene.add(ringF);

// ---------------------------------------------------------------------------
// Cuerpo de vidrio (posición anatómica)
const glass = new THREE.MeshPhysicalMaterial({ color: 0x9fc4e0, roughness: 0.25, metalness: 0, transparent: true, opacity: 0.1, depthWrite: false, clearcoat: 1, side: THREE.FrontSide });
const glassBack = new THREE.MeshBasicMaterial({ color: 0x6fa8d6, transparent: true, opacity: 0.035, depthWrite: false, side: THREE.BackSide });
const bodyG = new THREE.Group(); scene.add(bodyG);
function addLoft(sections, place) { // loft a lo largo de X, luego se orienta
  const sh = bodyShape(sections);
  for (const m of [glass, glassBack]) { const mesh = makeBody(sh, m); mesh.castShadow = mesh.receiveShadow = false; mesh.renderOrder = m === glass ? 3 : 2; const g = new THREE.Group(); g.add(mesh); place(g); bodyG.add(g); }
}
const up = g => { g.rotation.z = Math.PI / 2; g.scale.y = -1; }; // x → y; el eje lateral queda en x
// tronco, cuello y cabeza: [altura, x, z, semiancho, semiprofundidad]
addLoft([[84, 0, -0.5, 16.5, 10.5], [92, 0, -0.5, 16.8, 11], [100, 0, -0.3, 14.2, 10], [110, 0, 0, 14.6, 10.2], [122, 0, 0.5, 15.6, 11], [132, 0, 0.8, 16.4, 11.4], [140, 0, 0, 17.2, 10], [146, 0, -0.5, 15.6, 7.4], [149.5, 0, 0, 8, 5.8], [153, 0, 0.3, 5.6, 5.6], [157, 0, 0.6, 5.6, 6.2], [160, 0, 0.6, 7.2, 8.4], [166, 0, 0.6, 8.2, 9.6], [172, 0, 0.2, 7.8, 9.2], [176.5, 0, 0, 5.4, 6.5], [178.5, 0, 0, 1.5, 2]], up);
// piernas
for (const sx of [-1, 1]) {
  const rows = [2.5, 6, 9, 20, 30, 42, 48, 60, 72, 84, 91].map(y => { const [ry, rz] = legR(y); return [y, sx * legX(y), 0, ry * 1.02, rz * 1.02]; });
  addLoft(rows, up);
  // pie
  const foot = new THREE.Mesh(new THREE.SphereGeometry(1, 32, 20), glass); foot.scale.set(3.6, 2.6, 11); foot.position.set(sx * 8, 2.6, 5); foot.renderOrder = 3; bodyG.add(foot);
  // brazo: a lo largo de su eje
  const L = Math.hypot(ARM.x1 - ARM.x0, ARM.y0 - ARM.y1);
  const ang = Math.atan2(ARM.y0 - ARM.y1, ARM.x1 - ARM.x0);
  const arows = [86, 92, 100, 106, 112, 120, 130, 138, 145, 148].map(y => { const [ry, rz] = armR(Math.min(145, y)); const t = (ARM.y0 - y) / (ARM.y0 - ARM.y1) * L; return [t, 0, 0, ry * 1.04, rz * 1.04]; });
  addLoft(arows, g => { g.position.set(sx * ARM.x0, ARM.y0, 0); g.rotation.z = sx < 0 ? -(Math.PI - ang) : -ang; if (sx < 0) g.scale.y = -1; });
  // mano (palma hacia adelante)
  const hand = new THREE.Mesh(new THREE.SphereGeometry(1, 32, 20), glass); hand.scale.set(4, 9, 1.8); hand.position.set(sx * 29.6, 77, 0); hand.renderOrder = 3; bodyG.add(hand);
  const thumb = new THREE.Mesh(new THREE.CapsuleGeometry(0.9, 4, 6, 12), glass); thumb.position.set(sx * 33, 80, 0.8); thumb.rotation.z = sx * 0.5; thumb.renderOrder = 3; bodyG.add(thumb);
}

// corazón: base ancha arriba a la derecha y vértice (ápex) abajo a la izquierda
const heartM = new THREE.MeshStandardMaterial({ color: 0xa3283a, roughness: 0.6, emissive: 0x3a0610, emissiveIntensity: 0.5 });
const hp = [];
for (let i = 0; i <= 24; i++) { const u = i / 24; const y = -1 + 2 * u; const r = Math.sin(Math.PI * Math.pow(u, 0.62)) * (0.55 + 0.45 * u) * (u > 0.92 ? 1 - (u - 0.92) * 4 : 1); hp.push(new THREE.Vector2(Math.max(0.001, r), y)); }
const heartGeo = new THREE.LatheGeometry(hp, 40);
const heart = new THREE.Mesh(heartGeo, heartM);
heart.scale.set(4.2, 5.6, 3.4); heart.position.set(1.6, 124.5, 4); heart.rotation.z = 0.75; heart.rotation.x = -0.25; heart.userData.vessel = 'corazon'; scene.add(heart);
const HS = [4.2, 5.6, 3.4];

// ---------------------------------------------------------------------------
// Vasos: tubos con radio que se afina y bandas que se mueven en el sentido del flujo
function stripeTex(c) {
  const cv = document.createElement('canvas'); cv.width = 64; cv.height = 8; const x = cv.getContext('2d');
  const g = x.createLinearGradient(0, 0, 64, 0); g.addColorStop(0, '#000'); g.addColorStop(0.55, '#000'); g.addColorStop(0.8, c); g.addColorStop(1, '#000');
  x.fillStyle = g; x.fillRect(0, 0, 64, 8);
  const t = new THREE.CanvasTexture(cv); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; return t;
}
const COL = { a: { c: 0xc42236, e: '#ff7a7a', sel: 0xff4d5e }, v: { c: 0x2a55c4, e: '#8ab8ff', sel: 0x5b8cff } };
const VIS = 1.0; // calibre esquemático; los vasos finos tienen un mínimo para que se vean
const rMin = r => Math.max(r, 0.16);
const vesselG = new THREE.Group(); scene.add(vesselG);
const items = []; // { def, sx, mesh, mat, tex, curve, len, anchor }
function taperTube(curve, r0, r1, seg, rad = 14) {
  const g = new THREE.TubeGeometry(curve, seg, 1, rad, false);
  const pos = g.attributes.position, c = new THREE.Vector3(), p = new THREE.Vector3();
  for (let i = 0; i <= seg; i++) {
    const u = i / seg; curve.getPointAt(u, c); const r = THREE.MathUtils.lerp(r0, r1, u);
    for (let j = 0; j <= rad; j++) { const k = i * (rad + 1) + j; p.fromBufferAttribute(pos, k).sub(c).multiplyScalar(r).add(c); pos.setXYZ(k, p.x, p.y, p.z); }
  }
  g.computeVertexNormals(); return g;
}
for (const def of VESSELS) {
  const sides = def.side === 'bi' ? [-1, 1] : def.side === 'L' ? [1] : [-1];
  for (const sx of sides) {
    const pts = def.p(sx).map(a => V(...a));
    const curve = new THREE.CatmullRomCurve3(pts, false, 'centripetal');
    const len = curve.getLength();
    const r0 = rMin(def.r[0] * VIS), r1 = rMin(def.r[1] * VIS);
    const tex = stripeTex(COL[def.t].e); tex.repeat.set(Math.max(1, len / 7), 1);
    const mat = new THREE.MeshStandardMaterial({ color: COL[def.t].c, roughness: 0.62, metalness: 0, emissive: 0xffffff, emissiveMap: tex, emissiveIntensity: 0.3 });
    const mesh = new THREE.Mesh(taperTube(curve, r0, r1, Math.max(12, Math.round(len * 1.6)), def.r[0] > 0.5 ? 20 : 12), mat);
    mesh.userData.vessel = def.id; vesselG.add(mesh);
    for (const [u, r] of [[0, r0], [1, r1]]) { const cap = new THREE.Mesh(new THREE.SphereGeometry(r, 14, 10), mat); cap.position.copy(curve.getPointAt(u)); cap.userData.vessel = def.id; vesselG.add(cap); mesh.userData.caps = (mesh.userData.caps || []).concat(cap); }
    items.push({ def, sx, mesh, mat, tex, curve, len, anchor: curve.getPointAt(def.lab ?? 0.5) });
  }
}

// accesos a las escenas inmersivas
const spotG = new THREE.Group(); scene.add(spotG);
const spots = SPOTS.map(s => {
  const g = new THREE.Group(); g.position.set(...s.at(-1));
  const ring = new THREE.Mesh(new THREE.TorusGeometry(1.6, 0.14, 10, 48), new THREE.MeshBasicMaterial({ color: 0x5eead4, transparent: true, opacity: 0.95, depthTest: false }));
  const dot = new THREE.Mesh(new THREE.SphereGeometry(0.45, 16, 12), new THREE.MeshBasicMaterial({ color: 0x5eead4, depthTest: false }));
  ring.renderOrder = dot.renderOrder = 10; g.add(ring, dot); g.userData.spot = s.id; ring.userData.spot = dot.userData.spot = s.id;
  g.lookAt(g.position.clone().add(V(-0.5, 0, 1)));
  spotG.add(g); return { s, g, ring };
});

// ---------------------------------------------------------------------------
const S = { mode: 'cuerpo', show: 'ambos', sel: null };
function applyFilter() {
  for (const it of items) {
    const vis = S.show === 'ambos' || (S.show === 'arterias' ? it.def.t === 'a' : it.def.t === 'v');
    it.mesh.visible = vis; it.mesh.userData.caps.forEach(c => c.visible = vis);
  }
}
function regionFade() {
  for (const it of items) {
    const far = S.mode !== 'cuerpo' && !it.def.reg.includes(S.mode) && S.sel !== it.def.id;
    it.mat.transparent = far; it.mat.opacity = far ? 0.18 : 1; it.mat.depthWrite = !far;
  }
  const hf = S.mode === 'brazo' || S.mode === 'pierna'; heartM.transparent = hf; heartM.opacity = hf ? 0.2 : 1;
}
function applySel() {
  for (const it of items) {
    const on = S.sel === it.def.id;
    it.mat.color.set(on ? COL[it.def.t].sel : COL[it.def.t].c);
    it.mat.emissiveIntensity = on ? 0.9 : S.sel ? 0.12 : 0.3;
  }
  heartM.emissiveIntensity = S.sel === 'corazon' ? 1.4 : 0.6;
}

let fly = null;
function flyTo(pos, target, dur = 1.3, then) { fly = { p0: camera.position.clone(), t0: controls.target.clone(), p1: V(...pos), t1: V(...target), t: 0, dur, then }; }

function enterMode(id, instant = false) {
  S.mode = id;
  const c = CAMS[id];
  if (instant) { camera.position.set(...c[0]); controls.target.set(...c[1]); } else flyTo(...c);
  regionFade(); renderNav(); renderTop(); renderPanel(); renderTags(); syncRoute();
}

// ---------------------------------------------------------------------------
// Nombres: dos columnas (arterias a la izquierda, venas a la derecha) con una línea guía hasta el vaso
const CUERPO = ['aoasc', 'aotor', 'aoabd', 'ccd', 'subd', 'braq', 'rad', 'ilc', 'fem', 'popa', 'tibp', 'vcs', 'vci', 'yugi', 'subv', 'cef', 'bas', 'femv', 'safm', 'popv'];
const tagsEl = $('#tags'); let tags = [], lineSvg = null;
const pv = new THREE.Vector3();
function pickItem(def) { // la instancia que mejor se ve: en el cuerpo completo, arterias del lado derecho del paciente y venas del izquierdo
  const its = items.filter(it => it.def === def && it.mesh.visible); if (!its.length) return null;
  if (its.length === 1) return its[0];
  if (S.mode === 'cuerpo') return its.find(it => it.sx === (def.t === 'a' ? -1 : 1)) || its[0];
  return its.reduce((m, it) => it.anchor.distanceTo(controls.target) < m.anchor.distanceTo(controls.target) ? it : m);
}
function currentLabels() {
  const L = [];
  for (const def of VESSELS) {
    const show = S.sel === def.id || (S.mode === 'cuerpo' ? CUERPO.includes(def.id) : def.reg.includes(S.mode));
    if (!show) continue;
    const it = pickItem(def); if (!it) continue;
    L.push([def.n, it.anchor, def.t === 'a' ? 'art' : 'ven', def.id]);
  }
  if (S.mode === 'cuerpo' || S.mode === 'cuello' || S.sel === 'corazon') L.push(['Corazón', heart.position.clone().add(V(1.5, -1, 3.2)), 'art', 'corazon']);
  if (S.mode === 'brazo') for (const sp of spots) L.push(['▶ ' + sp.s.t, sp.g.position.clone(), 'go', 'spot:' + sp.s.id]);
  return L;
}
function renderTags() {
  tagsEl.innerHTML = ''; tags = [];
  lineSvg = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); lineSvg.setAttribute('class', 'vlines'); tagsEl.appendChild(lineSvg);
  for (const [name, w, cls, id] of currentLabels()) {
    const el = document.createElement('div'); el.className = 'lane-tag anat vtag ' + cls + (S.sel === id ? ' sel' : ''); el.innerHTML = `<b>${esc(name)}</b>`;
    el.onclick = () => id.startsWith('spot:') ? goSpot(id.slice(5)) : select(id);
    tagsEl.appendChild(el);
    const ln = document.createElementNS('http://www.w3.org/2000/svg', 'polyline'); ln.setAttribute('class', 'vl ' + cls); lineSvg.appendChild(ln);
    const dot = document.createElementNS('http://www.w3.org/2000/svg', 'circle'); dot.setAttribute('r', '2.6'); dot.setAttribute('class', 'vd ' + cls); lineSvg.appendChild(dot);
    tags.push({ el, ln, dot, world: w.clone(), name, cls, id, w: 0 });
  }
}
function updateTags() {
  const r = canvas.getBoundingClientRect(), W = r.width, H = r.height;
  const nav = $('#nav')?.getBoundingClientRect(), panel = $('#panel')?.getBoundingClientRect();
  const leftSafe = nav && nav.width && nav.right < W * 0.4 ? nav.right + 12 : 12;
  const rightSafe = panel && panel.width && panel.left > W * 0.55 && !document.body.classList.contains('panel-collapsed') ? panel.left - 12 : W - 12;
  const cols = { L: [], R: [] }; let minX = Infinity, maxX = -Infinity;
  for (const t of tags) {
    pv.copy(t.world).project(camera);
    t.sx = (pv.x * 0.5 + 0.5) * W; t.sy = (-pv.y * 0.5 + 0.5) * H;
    t.on = pv.z < 1 && t.sx > -20 && t.sx < W + 20 && t.sy > -20 && t.sy < H + 20;
    if (!t.w) t.w = t.el.offsetWidth || 120;
    if (!t.on) continue;
    if (t.cls === 'go') continue;
    minX = Math.min(minX, t.sx); maxX = Math.max(maxX, t.sx);
    (t.cls === 'art' ? cols.L : cols.R).push(t);
  }
  if (!cols.L.length && cols.R.length > 1) { // solo venas: repartir por posición
    cols.R.sort((a, b) => a.sx - b.sx); cols.L = cols.R.splice(0, Math.floor(cols.R.length / 2));
  } else if (!cols.R.length && cols.L.length > 1) { cols.L.sort((a, b) => a.sx - b.sx); cols.R = cols.L.splice(Math.ceil(cols.L.length / 2)); }
  const gap = 34, lh = 23, top = 64, bottom = H - 16;
  const cap = $('#miniCap'), cr = cap && getComputedStyle(cap).display !== 'none' ? cap.getBoundingClientRect() : null;
  const lx = Math.max(leftSafe + Math.max(0, ...cols.L.map(t => t.w)), minX - gap);
  const rx = Math.min(rightSafe - Math.max(0, ...cols.R.map(t => t.w)), maxX + gap);
  for (const [col, x, side] of [[cols.L, lx, 'L'], [cols.R, rx, 'R']]) {
    col.sort((a, b) => a.sy - b.sy);
    const bottom = side === 'R' && cr && cr.width && x + Math.max(0, ...col.map(t => t.w)) > cr.left ? cr.top - 14 : H - 16;
    let y = top - lh; for (const t of col) { y = Math.max(t.sy, y + lh); t.ly = y; }
    const over = col.length ? col[col.length - 1].ly - bottom : 0;
    if (over > 0) { let lim = bottom; for (let i = col.length - 1; i >= 0; i--) { col[i].ly = Math.min(col[i].ly, lim); lim = col[i].ly - lh; } }
    for (let i = 1; i < col.length; i++) col[i].ly = Math.max(col[i].ly, col[i - 1].ly + lh); // si no cabe, que no se encimen
    for (const t of col) {
      t.el.style.display = '';
      t.el.style.transform = side === 'L' ? `translate(${x - t.w}px, ${t.ly}px) translateY(-50%)` : `translate(${x}px, ${t.ly}px) translateY(-50%)`;
      const ex = side === 'L' ? x : x, mx = side === 'L' ? x + 10 : x - 10;
      t.ln.setAttribute('points', `${ex},${t.ly} ${mx},${t.ly} ${t.sx},${t.sy}`); t.ln.style.display = '';
      t.dot.setAttribute('cx', t.sx); t.dot.setAttribute('cy', t.sy); t.dot.style.display = '';
    }
  }
  for (const t of tags) {
    if (t.cls === 'go' && t.on) { t.el.style.display = ''; t.el.style.transform = `translate(${t.sx - t.w / 2}px, ${t.sy + 26}px) translateY(-50%)`; t.ln.style.display = t.dot.style.display = 'none'; }
    else if (!t.on) { t.el.style.display = 'none'; t.ln.style.display = t.dot.style.display = 'none'; }
  }
}

// ---------------------------------------------------------------------------
// Selección con clic
const ray = new THREE.Raycaster(), mouse = new THREE.Vector2(); let downAt = null;
canvas.addEventListener('pointerdown', e => { downAt = [e.clientX, e.clientY]; });
canvas.addEventListener('pointerup', e => {
  if (!downAt || Math.hypot(e.clientX - downAt[0], e.clientY - downAt[1]) > 5) return;
  const r = canvas.getBoundingClientRect();
  mouse.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
  ray.setFromCamera(mouse, camera);
  const sh = ray.intersectObjects(spotG.children, true)[0];
  if (sh) return goSpot(sh.object.userData.spot);
  const hit = ray.intersectObjects([...vesselG.children.filter(o => o.visible), heart], false)[0];
  select(hit ? hit.object.userData.vessel : null);
});
function select(id) {
  S.sel = id && S.sel === id ? null : id;
  applySel(); renderPanel(); renderTags(); syncRoute();
}
function goSpot(id) {
  const sp = spots.find(x => x.s.id === id); if (!sp) return;
  const p = sp.g.position;
  flyTo([p.x - 6, p.y + 1, p.z + 9], [p.x, p.y, p.z], 1.1, () => { $('#transition').classList.add('show'); setTimeout(() => { location.hash = sp.s.go; }, 500); });
}

// ---------------------------------------------------------------------------
// UI
function renderTop() {
  $('#gauges').innerHTML = '';
  const b = $('#brands'); b.hidden = false;
  b.innerHTML = [['ambos', 'Arterias y venas'], ['arterias', 'Arterias'], ['venas', 'Venas']].map(([k, l]) => `<button class="chip ${k === S.show ? 'active' : ''}" data-s="${k}">${l}</button>`).join('');
  b.querySelectorAll('button').forEach(x => x.onclick = () => { S.show = x.dataset.s; applyFilter(); renderTop(); renderTags(); syncRoute(); });
}
function renderNav() {
  $('#nav').innerHTML = MODES.map((m, i) => `
    <button class="mode ${m.id === S.mode ? 'active' : ''}" data-m="${m.id}">
      <span class="idx">${i + 1}</span>
      <span class="txt"><b>${esc(m.label)}</b><small>${esc(m.escala)} · ${esc(m.unidad)}</small><em>${esc(m.pregunta)}</em></span>
    </button>`).join('');
  document.querySelectorAll('#nav .mode').forEach(b => b.onclick = () => { if (b.dataset.m !== S.mode) enterMode(b.dataset.m); });
}
const defOf = id => VESSELS.find(v => v.id === id);
function renderPanel() {
  $('#panelHead').innerHTML = `<div class="eyebrow">Anexo · anatomía vascular</div><h2>Árbol arterial y venoso</h2><p class="prod">Cuerpo completo en posición anatómica</p>`;
  let h = '';
  if (S.sel) {
    const d = S.sel === 'corazon' ? { n: 'Corazón', t: 'a' } : defOf(S.sel), I = INFO[S.sel] || {};
    const kind = S.sel === 'corazon' ? 'Órgano' : d.t === 'a' ? 'Arteria · lleva sangre desde el corazón' : `Vena ${d.sup ? 'superficial' : 'profunda'} · lleva sangre al corazón`;
    h += `<div class="card step"><div class="eyebrow">${esc(kind)}</div><h3>${esc(d.n)}</h3><p>${esc(I.d || '')}</p>${I.c ? `<p class="why"><b>Para enfermería:</b> ${esc(I.c)}</p>` : ''}
      ${I.go ? `<div class="golinks">${I.go.map(([t, href]) => `<a class="btn" href="${href}">▶ ${esc(t)}</a>`).join('')}</div>` : ''}</div>`;
  } else {
    const intro = {
      cuerpo: 'Rojo: arterias, la sangre sale del corazón. Azul: venas, la sangre vuelve. Las bandas claras avanzan en el sentido del flujo.',
      cuello: 'Del arco aórtico salen tres ramas. Las venas del cuello y de los brazos se juntan en la vena cava superior.',
      brazo: 'Las venas superficiales del brazo son las que se usan para muestras y catéteres. Toca un anillo para entrar a la técnica.',
      pierna: 'La safena mayor sube por la cara medial; la menor, por detrás de la pantorrilla. Las venas profundas acompañan a las arterias.',
    }[S.mode];
    h += `<div class="card step"><div class="eyebrow">${esc(MODES.find(m => m.id === S.mode).label)}</div><p>${esc(intro)}</p></div>`;
    if (S.mode === 'brazo') h += `<div class="card"><div class="eyebrow">Orden para la toma de muestras</div><ol class="order"><li><b>Vena mediana cubital</b> · superficial y fija</li><li><b>Vena cefálica</b> · lateral</li><li><b>Vena basílica</b> · última: cerca de la arteria braquial y del nervio mediano</li></ol><div class="golinks"><a class="btn" href="#tubos-tecnica-1">▶ Toma de muestras</a><a class="btn" href="#vvp-tecnica-1">▶ Instalar una VVP</a></div></div>`;
    h += `<p class="hint">Toca un vaso o su nombre para ver su recorrido. Arrastra para girar, pellizca o usa la rueda para acercarte.</p>`;
  }
  $('#panelBody').innerHTML = h;
  $('#panelFoot').innerHTML = `<a href="${SRC.openstax}" target="_blank" rel="noopener">OpenStax A&amp;P 2e ↗</a> · <a href="${SRC.ksl}" target="_blank" rel="noopener">KSLM 2025 ↗</a> · <a href="${SRC.ins}" target="_blank" rel="noopener">INS 2024 ↗</a><details class="note"><summary>Sobre este modelo y sus fuentes</summary><p>${esc(DISCLAIMER)}</p>${verifHTML()}</details>${linkButtonHTML()}`;
  bindLinkButton();
}

// ---------------------------------------------------------------------------
const timer = new THREE.Timer();
let lastSize = '', labelT = 0;
function resize() {
  const w = canvas.clientWidth, h = canvas.clientHeight;
  const sig = viewLayout(w, h).sig;
  if (sig === lastSize) return; lastSize = sig;
  renderer.setSize(w, h, false); fitCamera(camera, w, h);
}
function loop(ts) {
  timer.update(ts);
  const dt = Math.min(timer.getDelta(), 0.1), t = timer.getElapsed();
  resize();
  if (fly) {
    fly.t += dt; const e = ease(Math.min(1, fly.t / fly.dur));
    camera.position.lerpVectors(fly.p0, fly.p1, e); controls.target.lerpVectors(fly.t0, fly.t1, e);
    if (fly.t >= fly.dur) { const f = fly; fly = null; f.then?.(); }
  }
  // flujo: las arterias laten al ritmo cardíaco (~70 lpm); las venas fluyen continuo y más lento
  const beat = 1 + 0.6 * Math.max(0, Math.sin(t * 7.3)) ** 6;
  for (const it of items) it.tex.offset.x -= dt * (it.def.t === 'a' ? 0.9 * beat : 0.35);
  heart.scale.set(HS[0] * (1 + 0.03 * (beat - 1)), HS[1] * (1 + 0.03 * (beat - 1)), HS[2]);
  for (const sp of spots) { sp.ring.scale.setScalar(1 + 0.18 * Math.sin(t * 3)); sp.g.visible = S.mode === 'brazo' || S.mode === 'cuerpo'; }
  labelT += dt; if (labelT > 0.25) { labelT = 0; const L = currentLabels(); if (L.length !== tags.length || L.some((l, i) => l[3] !== tags[i].id)) renderTags(); }
  controls.update();
  renderer.render(scene, camera);
  updateTags();
  requestAnimationFrame(loop);
}

// ---------------------------------------------------------------------------
// Enlaces directos: #vasos-modo-0-filtro-vaso
let routeReady = false;
function syncRoute() { if (routeReady) writeRoute(['vasos', S.mode, 0, S.show === 'ambos' ? '' : S.show, S.sel || '']); }
function applyRoute(rt) {
  if (['arterias', 'venas', 'ambos'].includes(rt.brand)) { S.show = rt.brand; applyFilter(); }
  if (rt.size && (INFO[rt.size] && (rt.size === 'corazon' || defOf(rt.size)))) S.sel = rt.size;
  applySel();
  enterMode(MODES.some(m => m.id === rt.mode) ? rt.mode : S.mode, true);
}

$('#timeline').hidden = true; $('#slider').hidden = true;
applyFilter(); applySel();
enterMode('cuerpo', true);
applyRoute(readRoute('vasos'));
routeReady = true; syncRoute();
$('#panelToggle').onclick = () => document.body.classList.toggle('panel-collapsed');
window.__atlas = { S, enterMode, select, route: () => applyRoute(readRoute('vasos')), items };
requestAnimationFrame(ts => { $('#loading').classList.add('done'); loop(ts); });
