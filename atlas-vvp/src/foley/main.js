import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { BRANDS, FR, frMM, PARTS, BRAND_PART_NOTES, MODES, INTERIOR_STEPS, IRRIGATION_STEP, INSERTION_STEPS, MOLECULES, OPENFLO, DISCLAIMER } from './data.js';
import { buildFoley } from './device.js';
import { createFoleyClinic } from './clinic.js';
import { COMPLICATIONS, ERRORS, RCN_URL } from './clinic-data.js';
import { compPanelHTML, bindCompPanel, errorPanelHTML, bindErrorPanel } from '../clinic-ui.js';
import { readRoute, writeRoute, linkButtonHTML, bindLinkButton, verifHTML } from '../route.js';
import { createJourneyUI } from '../shared/journey-ui.js';
import { journeyPanelHTML, bindJourneyPanel } from '../shared/journey-panel.js';
import { fitCamera, viewLayout } from '../shared/layout.js';
import { foleyJourney } from './journey.js';
import { arCardHTML, bindAR } from '../shared/ar.js';
import { stackPair, frame, labelAbove, compareCardHTML, bindCompare } from '../shared/compare.js';
import { createPracticeUI } from '../shared/practice-ui.js';
import { createFoleyPractice } from './practice.js';
import { createCalibreScene, createBioScene, createMoleculeScene, createInsertionScene } from './scenes.js';

const $ = s => document.querySelector(s);
const ease = t => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const bySex = (v, sex) => (v && typeof v === 'object' ? v[sex] : v);

// ---------------------------------------------------------------------------
// Motor
// ---------------------------------------------------------------------------
const canvas = $('#scene');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.05;
renderer.localClippingEnabled = true;
const scene = new THREE.Scene();
scene.background = new THREE.Color(0x0a1020);
const pmrem = new THREE.PMREMGenerator(renderer);
scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
const camera = new THREE.PerspectiveCamera(35, 1, 0.05, 4000);
const controls = new OrbitControls(camera, canvas);
controls.enableDamping = true; controls.dampingFactor = 0.08;
scene.add(new THREE.HemisphereLight(0xdfe8ff, 0x1a1420, 0.7));
const key = new THREE.DirectionalLight(0xffffff, 1.6); key.position.set(30, 60, 50); scene.add(key);
const rim = new THREE.DirectionalLight(0x7fd8ff, 0.8); rim.position.set(-50, 10, -40); scene.add(rim);

// ---------------------------------------------------------------------------
// Estado
// ---------------------------------------------------------------------------
import { createProcedureView } from '../shared/procedure.js';
import { buildFoleyProcedure } from './procedure.js';
import { createXray } from './xray.js';
const S = { brand: 'silicona', fr: 16, vias: 2, mode: 'rayosx', selected: null, step: 0, playing: false, molTab: 'latex', sex: 'm', comp: 'uretra', errAns: null, errFix: false, cmp: null };
const xr = createXray({ canvas });
const canvasJ = document.querySelector('#scene');
const jui = createJourneyUI({ canvas: canvasJ });
const pui = createPracticeUI();
let prac = null;
function startPractice() {
  Object.assign(ins.st, { fr: S.fr }); ins.setDevice(S.brand, S.fr);
  prac = prac || createFoleyPractice({ ins, ui: pui, onChange: () => renderPanel() });
  prac.restart(); controls.minDistance = 20;
  const m = S.sex === 'm'; flyTo(m ? [50, 100, 360] : [24, 44, 240], m ? [34, 80, 0] : [22, 36, 0], 0.01); renderTags();
}
function startJourney() { const B = BRANDS[S.brand]; jui.start(foleyJourney({ sex: S.sex, fr: S.fr, color: new THREE.Color(B.color || '#f4e3c3').getHex(), silicone: B.base === 'silicona' }), { title: 'Viaje en la punta de la sonda', mapLabel: S.sex === 'm' ? 'Uretra masculina' : 'Uretra femenina', fmt: s => `${(Math.max(0, s - 60) / 10).toFixed(1).replace('.', ',')} cm desde el meato`, onZone: () => renderPanel() }); }
const showcase = new THREE.Group(); scene.add(showcase);
let device = null, deviceB = null, cmpKey = '';
const nearFr = (Bb, f) => Bb.calibres.reduce((a, c) => Math.abs(c - f) < Math.abs(a - f) ? c : a, Bb.calibres[0]);
function layoutCompare() {
  if (!device) return;
  const key = [S.mode === 'exterior' && S.cmp, device.outer.uuid].join('|'); if (key === cmpKey) return; cmpKey = key;
  if (deviceB) { showcase.remove(deviceB.outer); deviceB = null; }
  device.outer.position.y = 0;
  if (S.mode !== 'exterior' || !S.cmp) return;
  deviceB = buildFoley(S.cmp, nearFr(BRANDS[S.cmp], S.fr), 2);
  showcase.add(deviceB.outer); stackPair(device.outer, deviceB.outer, 1.6, 8);
}
function setCompare(v) {
  S.cmp = v; layoutCompare();
  if (S.cmp) { controls.maxDistance = 1500; const f = frame(showcase, 2.05, 2.3, 30); flyTo(f[0], f[1], 0.9); } else flyTo([12, 70, 470], [8, 0, 0], 0.9);
  renderPanel(); renderTags();
}
const calibre = createCalibreScene(); scene.add(calibre.group);
const bio = createBioScene(); scene.add(bio.group);
const mol = createMoleculeScene(); scene.add(mol.group);
const ins = createInsertionScene(); scene.add(ins.group);
const clinic = createFoleyClinic(ins); scene.add(clinic.group);
const clipPlane = new THREE.Plane(new THREE.Vector3(0, 0, -1), 0);

function viasOK() { const B = BRANDS[S.brand]; return S.vias === 3 ? (B.vias.includes(3) && B.vias3.includes(S.fr)) : true; }
function rebuildDevice() {
  if (!viasOK()) S.vias = 2;
  if (device) showcase.remove(device.outer);
  device = buildFoley(S.brand, S.fr, S.vias);
  const bb = new THREE.Box3().setFromObject(device.outer);
  device.outer.position.x = -(bb.min.x + bb.max.x) / 2;
  showcase.add(device.outer);
  if (S.cmp === S.brand) S.cmp = null;
  layoutCompare();
  calibre.set(S.fr, S.brand, S.vias);
  ins.setDevice(S.brand, S.fr);
  highlightCache.clear();
  applyModeState(true);
}

let fly = null;
function flyTo(pos, target, dur = 1.4) {
  fly = { p0: camera.position.clone(), t0: controls.target.clone(), p1: new THREE.Vector3(...pos), t1: new THREE.Vector3(...target), t: 0, dur };
}

// ---------------------------------------------------------------------------
// Pasos
// ---------------------------------------------------------------------------
function interiorSteps() {
  const s = INTERIOR_STEPS.slice();
  if (S.vias === 3) s.splice(4, 0, IRRIGATION_STEP);
  return s;
}
function interiorStates() {
  const base = [
    { inflate: 0, water: 0, urine: 0, irrigate: 0 },
    { inflate: 0.08, water: 1, urine: 0, irrigate: 0 },
    { inflate: 1, water: 1, urine: 0, irrigate: 0 },
    { inflate: 1, water: 1, urine: 1, irrigate: 0 },
    { inflate: 0, water: 0, urine: 1, irrigate: 0 },
  ];
  if (S.vias === 3) base.splice(4, 0, { inflate: 1, water: 1, urine: 1, irrigate: 1 });
  return base;
}
function interiorCam(i) {
  const ox = device.outer.position.x;
  const id = interiorSteps()[i] === IRRIGATION_STEP ? 'irr' : i;
  const c = {
    0: [[ox + 25, 16, 105], [ox + 25, 0, 0]],
    1: [[ox - 15, 30, 235], [ox - 15, 0, 0]],
    2: [[ox + 48, 14, 92], [ox + 48, 0, 0]],
    3: [[ox + 5, 30, 235], [ox + 5, 0, 0]],
    irr: [[ox + 5, 30, 235], [ox + 5, 0, 0]],
    4: [[ox - 15, 30, 235], [ox - 15, 0, 0]],
    5: [[ox - 15, 30, 235], [ox - 15, 0, 0]],
  };
  return c[id] || c[0];
}
function insStates() {
  const L = ins.Lint, Rb = ins.Rb, m = S.sex === 'm';
  const over = m ? [[34, 104, 380], [28, 92, 0]] : [[12, 50, 290], [14, 38, 0]];
  const meat = m ? [[105, 185, 95], [64, 160, 0]] : [[92, 52, 95], [46, 39, 0]];
  const neck = m ? [[34, 52, 175], [12, 34, 0]] : [[22, 44, 210], [16, 32, 0]];
  return [
    { d: -14, inflate: 0, lube: 0, clean: 0, secure: 0, routes: 0, cam: over },
    { clean: 1, cam: meat },
    { clean: 0, lube: 1, cam: meat },
    { d: L * 0.8, cam: over },
    { d: m ? L + 62 : L + 34, cam: neck },
    { inflate: 1, cam: neck },
    { d: L + Rb + 27, cam: neck },
    { secure: 1, lube: 0, cam: over },
    { routes: 1, cam: m ? [[40, 70, 300], [30, 70, 0]] : [[16, 44, 260], [18, 34, 0]] },
  ];
}
const phaseOf = i => (INSERTION_STEPS[i] ? INSERTION_STEPS[i].ph : 0);
function insStateAt(i) { const o = {}; const s = insStates(), ph = phaseOf(i); for (let k = 0; k <= ph; k++) Object.assign(o, s[k]); return o; }

let stepAnim = null;
function clinicSet(o) { clinic.st.baseFr = S.fr; clinic.set(o); const c = clinic.camera(); flyTo(c[0], c[1]); }
const pro = createProcedureView({ canvas });
let proc = null, procKey = '';
const TSTEPS = () => proc?.steps || [];
let procReq = 0;
async function startProcedure(step = 0) {
  const my = ++procReq;
  const k = [S.brand, S.fr, S.sex].join('|');
  if (!proc || procKey !== k) { proc = await buildFoleyProcedure({ sex: S.sex, fr: S.fr, B: BRANDS[S.brand], steps: INSERTION_STEPS }); procKey = k; }
  if (my !== procReq) return;
  if (S.mode !== 'tecnica') return;
  pro.start(proc, { step, onDone: () => { if (S.playing) setTimeout(() => { if (!S.playing || S.mode !== 'tecnica') return; if (S.step < TSTEPS().length - 1) goStep(S.step + 1); else { S.playing = false; pro.setPlaying(false); renderTimeline(); } }, 1200); } });
  S.step = step; pro.setPlaying(S.playing);
  renderTimeline(); renderPanel();
}
const _iv = { pos: new THREE.Vector3(), tgt: new THREE.Vector3(), init: false };
function insetView(k, dt) {
  const to = insStateAt(k);
  const a = Math.min(1, dt * 1.6);
  for (const key in to) { const v = to[key]; if (typeof v !== 'number') continue; const c = ins.st[key] ?? v; ins.st[key] = c + (v - c) * a; }
  _iv.pos.lerp(new THREE.Vector3(...to.cam[0]), _iv.init ? a : 1); _iv.tgt.lerp(new THREE.Vector3(...to.cam[1]), _iv.init ? a : 1); _iv.init = true;
  return { scene, pos: _iv.pos, tgt: _iv.tgt, fov: 35 };
}
function goStep(i, instant = false) {
  if (S.mode === 'tecnica') {
    if (!pro.active) { startProcedure(i); return; }
    S.step = Math.max(0, Math.min(TSTEPS().length - 1, i));
    pro.go(S.step, instant); pro.setPlaying(S.playing);
    renderTimeline(); renderPanel(); return;
  }
  if (S.mode === 'error') {
    S.step = Math.max(0, Math.min(ERRORS.length - 1, i)); S.errAns = null; S.errFix = false; S.playing = false;
    clinicSet(ERRORS[S.step].escena);
    renderTimeline(); renderPanel(); renderTags(); return;
  }
  const steps = S.mode === 'interior' ? interiorSteps() : INSERTION_STEPS;
  i = Math.max(0, Math.min(steps.length - 1, i));
  S.step = i;
  if (S.mode === 'interior') {
    const to = interiorStates()[i];
    stepAnim = { kind: 'interior', from: { ...device.state }, to, t: instant ? 1 : 0, dur: 2.2 };
    const c = interiorCam(i); flyTo(c[0], c[1], instant ? 0.01 : 1.4);
  } else if (S.mode === 'insercion') {
    const to = insStateAt(i);
    stepAnim = { kind: 'ins', from: { ...ins.st }, to, t: instant ? 1 : 0, dur: [1.2, 1.6, 1.8, 3.4, 3, 2.2, 2, 1.8, 2][phaseOf(i)] };
    flyTo(to.cam[0], to.cam[1], instant ? 0.01 : 1.6);
    controls.minDistance = phaseOf(i) === 8 ? 0.5 : 2;
  }
  renderTimeline(); renderPanel();
}
function tickStep(dt) {
  if (!stepAnim) return;
  stepAnim.t = Math.min(1, stepAnim.t + dt / stepAnim.dur);
  const e = ease(stepAnim.t);
  const tgt = stepAnim.kind === 'interior' ? device.state : ins.st;
  for (const k in stepAnim.to) {
    if (k === 'cam' || typeof stepAnim.to[k] !== 'number') continue;
    const a = stepAnim.from[k] ?? stepAnim.to[k];
    tgt[k] = a + (stepAnim.to[k] - a) * e;
  }
  if (stepAnim.t >= 1) {
    stepAnim = null;
    if (S.playing) {
      const n = (S.mode === 'interior' ? interiorSteps() : INSERTION_STEPS).length;
      if (S.step < n - 1) setTimeout(() => S.playing && goStep(S.step + 1), 1600);
      else { S.playing = false; renderTimeline(); }
    }
  }
}

// ---------------------------------------------------------------------------
// Modos
// ---------------------------------------------------------------------------
function applyModeState(keepCamera = false) {
  const m = S.mode;
  if (m !== 'rayosx' && xr.active) xr.stop();
  if (m === 'rayosx') { controls.enabled = false; if (!xr.active) xr.start({ fr: S.fr }); return; }
  if (m !== 'viaje' && jui.active) jui.stop();
  if (m !== 'practica' && pui.active) prac?.stop();
  showcase.visible = m === 'exterior' || m === 'interior';
  layoutCompare();
  calibre.group.visible = m === 'calibre';
  bio.group.visible = m === 'biomaterial';
  mol.group.visible = m === 'molecular';
  const cm = m === 'complicaciones' || m === 'error';
  ins.group.visible = m === 'insercion' || m === 'practica' || m === 'tecnica' || cm;
  if (m !== 'tecnica' && pro.active) pro.stop();
  clinic.group.visible = cm;
  scene.background.set(m === 'molecular' ? 0x070b18 : (m === 'insercion' || m === 'practica' || cm) ? 0x0c1220 : 0x0a1020);
  if (!device) return;
  device.setClip(m === 'interior' ? [clipPlane] : null);
  const st = device.state;
  if (m === 'exterior') Object.assign(st, { inflate: 0, water: 0, urine: 0, irrigate: 0 });
  if (m === 'interior') Object.assign(st, interiorStates()[S.step] || {});
  controls.minDistance = 2; controls.maxDistance = 600; controls.enabled = true;
  if (keepCamera) return;
  if (m === 'exterior') flyTo([12, 70, 470], [8, 0, 0]);
  if (m === 'interior') { const c = interiorCam(S.step); flyTo(c[0], c[1]); }
  if (m === 'calibre') flyTo(calibre.camera.pos, calibre.camera.target);
  if (m === 'biomaterial') flyTo(bio.camera.pos, bio.camera.target);
  if (m === 'molecular') flyTo(mol.camera.pos, mol.camera.target);
}

function enterMode(id) {
  S.mode = id; S.step = 0; S.selected = null; clearHighlight();
  Object.assign(ins.st, { blad: 1, noUrine: 0, squash: 0, fr: S.fr });
  if (id === 'insercion' || id === 'tecnica') Object.assign(ins.st, insStateAt(0));
  applyModeState();
  if (fly) { camera.position.copy(fly.p1); controls.target.copy(fly.t1); fly = null; }
  if (id === 'insercion' || id === 'interior') goStep(0, true);
  if (id === 'complicaciones') clinicSet({ kind: S.comp, t: 0.6 });
  if (id === 'error') goStep(0, true);
  if (id === 'tecnica') startProcedure(0);
  if (id === 'viaje') startJourney();
  if (id === 'practica') startPractice();
  renderNav(); renderPanel(); renderTimeline(); renderSlider(); renderTags();
}
let transitioning = false;
function setMode(id) {
  if (transitioning || id === S.mode) return;
  const md = MODES.find(m => m.id === id);
  transitioning = true; S.playing = false; stepAnim = null;
  const ov = $('#transition');
  ov.querySelector('.t-scale').textContent = md.escala;
  ov.querySelector('.t-unit').textContent = md.unidad;
  ov.querySelector('.t-q').textContent = md.pregunta;
  ov.classList.add('show');
  setTimeout(() => {
    enterMode(id);
    setTimeout(() => { ov.classList.remove('show'); transitioning = false; }, 350);
  }, 650);
}

// ---------------------------------------------------------------------------
// Selección y resaltado
// ---------------------------------------------------------------------------
const raycaster = new THREE.Raycaster();
const highlightCache = new Map();
let highlighted = [];
function clearHighlight() { for (const m of highlighted) m.material = m.userData.origMat; highlighted = []; }
function highlight(k) {
  clearHighlight();
  if (!device || !k) return;
  device.root.traverse(o => {
    if (o.isMesh && o.userData.part === k) {
      o.userData.origMat = o.material;
      let hm = highlightCache.get(o.material);
      if (!hm) { hm = o.material.clone(); hm.emissive = new THREE.Color(0x14b8a6); hm.emissiveIntensity = 0.55; highlightCache.set(o.material, hm); }
      hm.clippingPlanes = o.material.clippingPlanes;
      o.material = hm; highlighted.push(o);
    }
  });
}
function selectPart(k) { S.selected = k; highlight(k); renderPanel(); renderTags(); }
let down = null;
canvas.addEventListener('pointerdown', e => { down = [e.clientX, e.clientY]; });
canvas.addEventListener('pointerup', e => {
  if (!down || Math.hypot(e.clientX - down[0], e.clientY - down[1]) > 5) return;
  if (!showcase.visible) return;
  const r = canvas.getBoundingClientRect();
  const v = new THREE.Vector2(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
  raycaster.setFromCamera(v, camera);
  const hits = raycaster.intersectObject(device.root, true).filter(h => h.object.visible && h.object.userData.part && (S.mode !== 'interior' || h.point.z <= 0.05));
  selectPart(hits.length ? hits[0].object.userData.part : null);
});

// ---------------------------------------------------------------------------
// Pines 3D
// ---------------------------------------------------------------------------
const tagsEl = $('#tags');
let tags = [];
function renderTags() {
  tagsEl.innerHTML = ''; tags = [];
  if (!device) return;
  if (S.mode === 'exterior' && deviceB) {
    for (const [d, k] of [[device, S.brand], [deviceB, S.cmp]]) { const t = labelAbove(d.outer, `<b>${esc(BRANDS[k].corto)}</b><small>${d === device ? S.fr : nearFr(BRANDS[k], S.fr)} Fr · ${esc(BRANDS[k].base === 'silicona' ? 'silicona' : 'látex')}</small>`); tagsEl.appendChild(t.el); tags.push(t); }
    return;
  }
  if (S.mode === 'exterior' || S.mode === 'interior') {
    const order = ['tip', 'eyes', 'balloon', 'shaft', 'xray', 'drain', 'inflation', 'funnel', 'valve', 'irrigation'];
    let n = 1;
    for (const k of order) {
      const a = device.anchors[k]; if (!a) continue;
      if (S.mode === 'exterior' && (k === 'drain' || k === 'inflation')) continue;
      const el = document.createElement('button');
      el.className = 'pin' + (S.selected === k ? ' active' : '');
      el.innerHTML = `<span class="n">${n++}</span><span class="l">${esc(PARTS[k].nombre)}</span>`;
      el.onclick = () => selectPart(k);
      tagsEl.appendChild(el); tags.push({ el, obj: a[0], off: a[1] });
    }
  }
  if (clinic.group.visible) {
    for (const [name, w] of clinic.labels()) {
      const el = document.createElement('div'); el.className = 'lane-tag anat';
      el.innerHTML = `<b>${esc(name)}</b>`;
      tagsEl.appendChild(el); tags.push({ el, world: w, name });
    }
  }
  if (S.mode === 'insercion' || S.mode === 'practica') {
    for (const [name, w] of ins.labels()) {
      const el = document.createElement('div'); el.className = 'lane-tag anat';
      el.innerHTML = `<b>${esc(name)}</b>`;
      tagsEl.appendChild(el); tags.push({ el, world: w });
    }
  }
  if (S.mode === 'biomaterial') {
    for (const ln of bio.lanes) {
      const el = document.createElement('div'); el.className = 'lane-tag ' + (ln.kind === 'silicona' ? 'pu' : 'fep');
      el.innerHTML = `<b>${esc(ln.label)}</b><small>16 Fr · mismo diámetro externo</small>`;
      tagsEl.appendChild(el); tags.push({ el, world: new THREE.Vector3(-40, ln.y + 11, 0) });
    }
  }
}
function refreshClinicTags() {
  const L = clinic.labels();
  const cur = tags.filter(t => t.name);
  if (L.length !== cur.length || L.some(([n], i) => n !== cur[i].name)) { renderTags(); return; }
  L.forEach(([, w], i) => cur[i].world.copy(w));
}
const pv = new THREE.Vector3();
function isVisible(o) { while (o) { if (!o.visible) return false; o = o.parent; } return true; }
function updateTags() {
  const r = canvas.getBoundingClientRect();
  for (const t of tags) {
    if (t.world) pv.copy(t.world); else { pv.copy(t.off); t.obj.localToWorld(pv); }
    const vis = t.obj ? isVisible(t.obj) : true;
    pv.project(camera);
    t.el.style.transform = `translate(${(pv.x * 0.5 + 0.5) * r.width}px, ${(-pv.y * 0.5 + 0.5) * r.height}px)`;
    t.el.style.display = pv.z < 1 && vis ? '' : 'none';
  }
}

// ---------------------------------------------------------------------------
// UI
// ---------------------------------------------------------------------------
function renderTop() {
  $('#brands').hidden = Object.keys(BRANDS).length < 2;
  $('#brands').innerHTML = Object.entries(BRANDS).map(([k, b]) => `<button class="chip ${k === S.brand ? 'active' : ''}" data-b="${k}">${esc(b.corto)}</button>`).join('');
  const avail = BRANDS[S.brand].calibres;
  $('#gauges').innerHTML = Object.entries(FR).map(([f, d]) => {
    const ok = avail.includes(+f);
    return `<button class="gchip ${+f === S.fr ? 'active' : ''}" ${ok ? '' : 'disabled title="No disponible en este modelo"'} data-g="${f}" style="--gc:${d.color}">${f}</button>`;
  }).join('') + '<span class="frlab">Fr</span>';
  document.querySelectorAll('#brands .chip').forEach(b => b.onclick = () => {
    S.brand = b.dataset.b;
    const cal = BRANDS[S.brand].calibres;
    if (!cal.includes(S.fr)) S.fr = cal.reduce((a, c) => Math.abs(c - S.fr) < Math.abs(a - S.fr) ? c : a, cal[0]);
    S.selected = null; rebuildDevice(); renderTop(); renderPanel(); renderTags(); renderTimeline();
    if (S.mode === 'interior' || S.mode === 'insercion') goStep(Math.min(S.step, (S.mode === 'interior' ? interiorSteps() : INSERTION_STEPS).length - 1), true);
    if (S.mode === 'tecnica') { pro.stop(); startProcedure(S.step); }
  });
  document.querySelectorAll('#gauges .gchip').forEach(b => b.onclick = () => {
    if (b.disabled) return; S.fr = +b.dataset.g; xr.setFr(S.fr); rebuildDevice(); renderTop(); renderPanel(); renderTags(); renderTimeline();
    if (S.mode === 'interior' || S.mode === 'insercion') goStep(Math.min(S.step, (S.mode === 'interior' ? interiorSteps() : INSERTION_STEPS).length - 1), true);
    if (S.mode === 'tecnica') { pro.stop(); startProcedure(S.step); }
  });
}
function renderNav() {
  $('#nav').innerHTML = MODES.map((m, i) => `
    <button class="mode ${m.id === S.mode ? 'active' : ''}" data-m="${m.id}">
      <span class="idx">${i + 1}</span>
      <span class="txt"><b>${esc(m.label)}</b><small>${esc(m.escala)} · ${esc(m.unidad)}</small><em>${esc(m.pregunta)}</em></span>
    </button>`).join('');
  document.querySelectorAll('#nav .mode').forEach(b => b.onclick = () => setMode(b.dataset.m));
}
function chainHTML(cadena, title = '¿Por qué? · cadena causal') {
  return `<div class="chain"><div class="chain-title">${esc(title)}</div><ol>${cadena.map(([k, v]) => `<li><span class="ck">${esc(k)}</span><p>${esc(v)}</p></li>`).join('')}</ol></div>`;
}
function partCard(k) {
  const p = PARTS[k]; if (!p) return '';
  const note = BRAND_PART_NOTES[S.brand]?.[k];
  return `<div class="card part"><div class="eyebrow">Pieza seleccionada</div><h3>${esc(p.nombre)}</h3><p>${esc(p.que)}</p>
    <p class="mat"><b>Material:</b> ${esc(p.material)}</p>${note ? `<p class="note"><b>En ${esc(BRANDS[S.brand].corto)}:</b> ${esc(note)}</p>` : ''}${chainHTML(p.cadena)}</div>`;
}
function foleyCompareCard() {
  const A = BRANDS[S.brand], Bb = S.cmp && BRANDS[S.cmp], fb = Bb && nearFr(Bb, S.fr);
  return compareCardHTML({ key: 'cmp', title: 'Comparar lado a lado', none: 'Solo esta', cur: S.cmp,
    opts: Object.keys(BRANDS).filter(k => k !== S.brand).map(k => [k, BRANDS[k].corto]),
    heads: Bb ? [A.corto, Bb.corto] : null,
    rows: Bb && [
      ['Calibre mostrado', `${S.fr} Fr`, `${fb} Fr${fb !== S.fr ? ' (más cercano)' : ''}`],
      ['Material', A.material, Bb.material],
      ['Contiene látex', A.latex ? 'sí' : 'no', Bb.latex ? 'sí' : 'no'],
      ['Balón', A.balon(S.fr, 2), Bb.balon(fb, 2)],
      ['Vías disponibles', A.vias.join(' y '), Bb.vias.join(' y ')],
      ['Calibres', A.calibres.join(' · ') + ' Fr', Bb.calibres.join(' · ') + ' Fr'],
      ['Permanencia declarada', A.permanencia, Bb.permanencia],
    ],
    note: 'Resaltado: lo que cambia. Datos de las fichas oficiales enlazadas abajo; la alergia al látex obliga a usar silicona.' });
}
function frBox() {
  const B = BRANDS[S.brand], f = FR[S.fr];
  return `<div class="gbox"><span class="dot" style="background:${f.color}"></span><div><b>${S.fr} Fr · ${frMM(S.fr).toFixed(2).replace('.', ',')} mm de diámetro externo</b> — embudo ${esc(f.nombre)}${S.vias === 3 ? ' · 3 vías' : ' · 2 vías'}<br>
    <small>Balón: ${esc(B.balon(S.fr, S.vias))}</small><br><small>Permanencia declarada: ${esc(B.permanencia)}</small>${B.latex ? '<br><small class="bad">Contiene látex</small>' : '<br><small class="ok">Sin látex</small>'}</div></div>`;
}
function viasToggle() {
  const B = BRANDS[S.brand];
  if (!B.vias.includes(3)) return '';
  const ok3 = B.vias3.includes(S.fr);
  return `<div class="seg" role="group" aria-label="Vías"><button data-v="2" class="${S.vias === 2 ? 'active' : ''}">2 vías</button><button data-v="3" class="${S.vias === 3 ? 'active' : ''}" ${ok3 ? '' : 'disabled title="3 vías: 16–26 Fr"'}>3 vías (irrigación)</button></div>`;
}

function renderPanel() {
  const B = BRANDS[S.brand];
  $('#panelHead').innerHTML = `<div class="eyebrow">${esc(B.fabricante)}</div><h2>${esc(B.corto)}</h2><p class="prod">${esc(B.producto)}</p>`;
  let h = '';
  const m = S.mode;
  if (m === 'rayosx') { $('#panelBody').innerHTML = xr.panelHTML(); $('#panelFoot').innerHTML = `<a href="${RCN_URL}" target="_blank" rel="noopener">RCN ↗</a><details class="note"><summary>Nota docente y verificación</summary>${verifHTML()}</details>`; return; }
  if (S.selected && (m === 'exterior' || m === 'interior')) h += partCard(S.selected);
  if (m === 'exterior') {
    h += frBox() + viasToggle();
    h += `<div class="card"><div class="eyebrow">Diseño · qué resuelve cada rasgo</div><ul class="feat">${B.rasgos.map(([a, b]) => `<li><b>${esc(a)}</b><span>${esc(b)}</span></li>`).join('')}</ul></div>`;
    h += foleyCompareCard();
    h += arCardHTML('Escala 1:1 en diámetro; el tubo está acortado respecto de una sonda real (~40 cm).');
    h += `<div class="card note">${esc(OPENFLO)}</div>`;
    h += `<p class="hint">Gira el modelo. Toca una pieza o un número para ver <b>por qué</b> está diseñada así. El tubo está acortado: una sonda adulta mide ~40 cm.</p>`;
  }
  if (m === 'interior') {
    const s = interiorSteps()[S.step];
    h += viasToggle();
    h += `<div class="card step"><div class="eyebrow">Paso ${S.step + 1} de ${interiorSteps().length}</div><h3>${esc(s.t)}</h3><p>${esc(s.d)}</p><p class="why"><b>Por qué importa:</b> ${esc(s.porque)}</p></div>`;
    h += `<div class="legend"><span><i style="background:#8fd3ff"></i>Agua estéril (inflado)</span><span><i style="background:#f2c230"></i>Orina</span>${S.vias === 3 ? '<span><i style="background:#bde8ff"></i>Suero de irrigación</span>' : ''}</div>`;
    h += `<p class="hint">Vista en corte longitudinal. Gira y acércate; toca una pieza para ver su porqué.</p>`;
  }
  if (m === 'calibre') {
    const mm = frMM(S.fr);
    h += frBox();
    h += `<div class="card"><div class="eyebrow">French (Charrière)</div><p><b>Fr = diámetro externo en mm × 3.</b> ${S.fr} Fr = ${mm.toFixed(2).replace('.', ',')} mm. El Fr no dice nada del lumen interno: dos sondas de ${S.fr} Fr pueden drenar distinto según el grosor de su pared.</p>
      <div class="bars">${Object.entries(FR).map(([k, d]) => `<div class="bar ${+k === S.fr ? 'cur' : ''}"><span style="width:${(+k / 24) * 100}%;background:${d.color}"></span><em>${k} Fr · ${(+k / 3).toFixed(1).replace('.', ',')} mm · ${esc(d.nombre)}</em></div>`).join('')}</div>
      <p class="small muted">Colores: convención habitual de la industria. Manda el número impreso en el embudo.</p></div>`;
    h += `<div class="card"><div class="eyebrow">Disponibilidad en ${S.fr} Fr</div><ul class="injl">${Object.values(BRANDS).map(b => `<li class="${b === B ? 'cur' : ''}"><b>${esc(b.corto)}</b><span class="inj ${b.calibres.includes(S.fr) ? 'ok' : 'na'}">${b.calibres.includes(S.fr) ? esc(b.balon(S.fr, 2)) : 'No se fabrica'}</span></li>`).join('')}</ul></div>`;
    h += chainHTML([
      ['Física', 'Más Fr = más diámetro externo. La sección crece con el cuadrado del radio: de 14 a 18 Fr la sonda ocupa ~65 % más área dentro de la uretra.'],
      ['Propiedad', 'La orina es poco viscosa y llega a pocos mL por minuto: drena bien por lúmenes pequeños. Coágulos y sedimento necesitan más lumen.'],
      ['Diseño', 'Para un mismo Fr, la silicona permite una pared más delgada y un lumen mayor. Las de 3 vías necesitan más Fr para un tercer lumen.'],
      ['Cuerpo', 'En la vista, la mucosa (rosada) se estira y enrojece y las glándulas periuretrales se comprimen al subir el Fr: más presión sobre la mucosa, más irritación y, a largo plazo, riesgo de estenosis.'],
      ['Clínica', 'CDC 2009: usar el menor calibre que asegure un buen drenaje, para reducir el trauma del cuello vesical y la uretra. Reservar calibres mayores para hematuria con coágulos o irrigación.'],
    ]);
    h += `<p class="hint">Cambia el Fr arriba. La sección de la sonda y la uretra están a la misma escala; los lúmenes internos son esquemáticos.</p>`;
  }
  if (m === 'biomaterial') {
    const t = bio.state.t;
    const stage = t < 0.08 ? ['Minutos–horas', 'Película condicionante: proteínas de la orina cubren la sonda, por dentro y por fuera.']
      : t < 0.22 ? ['Horas–días', 'Adhesión bacteriana: las bacterias (verde) se fijan a la película y empiezan a formar biofilm.']
      : t < 0.55 ? ['Días', 'Biofilm maduro con Proteus mirabilis: su ureasa alcaliniza la orina y empiezan a precipitar cristales.']
      : ['Días–semanas', 'Incrustación: estruvita y apatita crecen dentro del biofilm y estrechan los ojos y el lumen hasta taparlo.'];
    const lat = bio.lumen(bio.lanes[0]), sil = bio.lumen(bio.lanes[1]);
    h += `<div class="card"><div class="eyebrow">${esc(stage[0])}</div><p>${esc(stage[1])}</p>
      <div class="meter"><span>Lumen látex</span><i style="--v:${Math.round(lat * 100)}%"></i></div>
      <div class="meter"><span>Lumen silicona</span><i style="--v:${Math.round(sil * 100)}%"></i></div>
      <p class="small">La costra crece al mismo ritmo en ambos (ningún material resiste la incrustación). La silicona parte con un lumen mayor, por eso tarda más en taparse.</p></div>`;
    h += chainHTML([
      ['Molécula', 'Las proteínas de la orina se adsorben en cualquier superficie: forman la película donde se anclan las bacterias.'],
      ['Propiedad', 'El biofilm es una matriz que protege a las bacterias de los antibióticos y de la orina que fluye.'],
      ['Diseño', 'Recubrimientos con plata o hidrogel intentan retrasar la adhesión; el lumen ancho retrasa la obstrucción. Ninguno la evita.'],
      ['Cuerpo', 'Prácticamente toda sonda prolongada se coloniza. Con Proteus, la incrustación puede tapar la sonda: retención, orina alrededor de la sonda y pielonefritis.'],
      ['Clínica', 'Bacteriuria sin síntomas no se trata de rutina. Si la sonda se tapa a menudo, registrar cada cuánto ocurre y considerar silicona (CDC 2009). No cambiar la sonda a intervalos fijos sin motivo.'],
    ]);
    h += `<p class="hint">Mueve el control de tiempo. La escala de tiempo es ilustrativa: depende de la bacteria, la orina y el paciente.</p>`;
  }
  if (m === 'molecular') {
    const M = MOLECULES[S.molTab];
    h += `<div class="tabs">${Object.entries(MOLECULES).map(([k, v]) => `<button data-t="${k}" class="${k === S.molTab ? 'active' : ''}">${esc(v.nombre.split(' (')[0])}</button>`).join('')}</div>`;
    h += `<div class="card"><h3>${esc(M.nombre)}</h3><p class="small">${esc(M.sub)}</p></div>`;
    h += chainHTML(M.cadena);
    h += legendFor(S.molTab);
    h += `<p class="small muted">Modelo ilustrativo: posiciones esquemáticas y escala exagerada.</p>`;
  }
  if (m === 'complicaciones') {
    const c = COMPLICATIONS.find(x => x.id === S.comp);
    const extra = c.male ? `<p class="note">Escena en anatomía masculina: es donde ocurre con más frecuencia.</p>` : '';
    h += compPanelHTML(COMPLICATIONS, S.comp, extra, 'Fuentes: CDC/HICPAC 2009 (ITU-CA), RCN Catheter Care 2025, EAUN 2012, guías de inflado de fabricantes.');
  }
  if (m === 'error') h += errorPanelHTML(ERRORS, S.step, S.errAns, S.errFix);
  if (m === 'insercion') {
    const s = INSERTION_STEPS[S.step];
    h += `<div class="seg" role="group" aria-label="Anatomía"><button data-s="m" class="${S.sex === 'm' ? 'active' : ''}">Hombre</button><button data-s="f" class="${S.sex === 'f' ? 'active' : ''}">Mujer</button></div>`;
    h += `<div class="card step"><div class="eyebrow">Paso ${S.step + 1} de ${INSERTION_STEPS.length}</div><h3>${esc(bySex(s.t, S.sex))}</h3><p>${esc(bySex(s.d, S.sex))}</p><p class="why"><b>Por qué:</b> ${esc(bySex(s.porque, S.sex))}</p></div>`;
    if (S.step === 0) h += `<div class="card note">En esta simulación: uretra ${S.sex === 'm' ? 'masculina' : 'femenina'} esquemática de ~${Math.round(ins.Lint / 10)} cm, sonda ${esc(B.corto)} ${S.fr} Fr${B.latex ? ' (contiene látex: confirmar que no haya alergia)' : ''}.</div>`;
    if (phaseOf(S.step) === 8) h += `<div class="legend"><span><i style="background:#22c55e"></i>Vía extraluminal (por fuera)</span><span><i style="background:#a855f7"></i>Vía intraluminal (por dentro)</span></div>`;
    h += `<details class="card"><summary><b>Ver la lista completa (${S.sex === 'm' ? 'hombre' : 'mujer'})</b></summary><ol class="blist">${INSERTION_STEPS.map((x, k) => `<li class="${k === S.step ? 'cur' : ''}"><b>${esc(bySex(x.t, S.sex))}.</b> ${esc(bySex(x.d, S.sex))}</li>`).join('')}</ol><p class="small muted">Basado en RCN Catheter Care 2025 (Apéndice 3), CDC/HICPAC 2009 y guía BD/Bard. Seguir el protocolo local.</p></details>`;
    h += `<div class="card note"><b>Cada día cuenta:</b> revisar a diario si la sonda sigue siendo necesaria y retirarla cuanto antes (CDC 2009).</div>`;
  }
  if (m === 'tecnica') {
    h += `<div class="seg" role="group" aria-label="Anatomía"><button data-s="m" class="${S.sex === 'm' ? 'active' : ''}">Hombre</button><button data-s="f" class="${S.sex === 'f' ? 'active' : ''}">Mujer</button></div>`;
    const s = TSTEPS()[S.step];
    if (!s) h += `<div class="card note">Cargando la escena clínica…</div>`;
    else {
      h += `<div class="card step"><div class="eyebrow">Técnica · paso ${S.step + 1} de ${TSTEPS().length}</div><h3>${esc(s.t)}</h3><p>${esc(s.d)}</p><p class="why"><b>Por qué:</b> ${esc(s.porque)}</p></div>`;
      h += `<div class="card note">Simulador pélvico esquemático, como los de un centro de simulación. Arrastra para girar; la ventana superior muestra el mismo momento por dentro. Sonda ${esc(B.corto.toLowerCase())} ${S.fr} Fr${B.latex ? ' (contiene látex)' : ''}.</div>`;
    }
  }
  if (m === 'practica' && prac) h += prac.panelHTML();
  if (m === 'viaje') h += journeyPanelHTML(jui.J, { note: `Sonda ${S.fr} Fr (${(S.fr / 3).toFixed(1).replace('.', ',')} mm) en un corte esquemático de la uretra ${S.sex === 'm' ? 'masculina (~20 cm, con el pene sostenido a 90°)' : 'femenina (~4 cm)'}. El diámetro de la uretra se dibuja distendido y la orina se ve transparente para poder mirar.`, extra: `<div class="seg" id="jsex"><button type="button" data-s="m" class="${S.sex === 'm' ? 'active' : ''}">Hombre</button><button type="button" data-s="f" class="${S.sex === 'f' ? 'active' : ''}">Mujer</button></div>` });
  $('#panelBody').innerHTML = h;
  bindCompare((k, v) => setCompare(v));
  if (S.mode === 'exterior') bindAR(() => device.outer, 'Foley-' + S.brand + '-' + S.fr + 'Fr');
  if (m === 'practica') document.querySelectorAll('#psex button').forEach(b => b.onclick = () => { if (S.sex === b.dataset.s) return; S.sex = b.dataset.s; ins.setSex(S.sex); startPractice(); renderPanel(); });
  if (m === 'viaje') { bindJourneyPanel(jui.J); document.querySelectorAll('#jsex button').forEach(b => b.onclick = () => { if (S.sex === b.dataset.s) return; S.sex = b.dataset.s; ins.setSex?.(S.sex); startJourney(); renderPanel(); }); }
  $('#panelFoot').innerHTML = `<a href="${esc(B.source)}" target="_blank" rel="noopener">Fuente: ${esc(B.sourceLabel)} ↗</a>${(m === 'complicaciones' || m === 'error' || m === 'insercion' || m === 'practica' || m === 'tecnica') ? ` · <a href="${RCN_URL}" target="_blank" rel="noopener">RCN Catheter Care 2025 ↗</a>` : ''}<details class="note"><summary>Nota docente y verificación</summary><details class="note"><summary>Nota docente</summary><p>${esc(DISCLAIMER)}</p></details>${verifHTML()}</details>${linkButtonHTML()}`;
  bindLinkButton(); syncRoute();
  if (m === 'complicaciones') bindCompPanel(id => { S.comp = id; clinicSet({ kind: id, t: COMPLICATIONS.find(x => x.id === id).bag ? 0.85 : 0.6 }); renderPanel(); renderSlider(); renderTags(); });
  if (m === 'error') bindErrorPanel({
    onAnswer: k => { S.errAns = k; renderPanel(); },
    onFix: () => { S.errFix = !S.errFix; clinicSet(S.errFix ? ERRORS[S.step].correcto : ERRORS[S.step].escena); renderPanel(); renderTags(); },
    onRetry: () => { S.errAns = null; S.errFix = false; clinicSet(ERRORS[S.step].escena); renderPanel(); renderTags(); },
  });
  document.querySelectorAll('#panelBody .seg button[data-v]').forEach(b => b.onclick = () => {
    if (b.disabled) return; S.vias = +b.dataset.v; S.selected = null; rebuildDevice(); renderPanel(); renderTags(); renderTimeline();
    if (S.mode === 'interior') goStep(Math.min(S.step, interiorSteps().length - 1), true);
  });
  document.querySelectorAll('#panelBody .seg button[data-s]').forEach(b => b.onclick = () => {
    S.sex = b.dataset.s; ins.setSex(S.sex); S.playing = false; Object.assign(ins.st, insStateAt(0));
    if (S.mode === 'tecnica') { pro.stop(); startProcedure(0); return; }
    goStep(0, true); renderTags();
  });
  document.querySelectorAll('#panelBody .tabs button').forEach(b => b.onclick = () => { S.molTab = b.dataset.t; mol.build(S.molTab); renderPanel(); renderSlider(); });
}

function legendFor(kind) {
  const items = {
    latex: [['#6b7280', 'C'], ['#f1f5f9', 'H'], ['#facc15', 'S (puente)'], ['#fb923c', 'proteína de Hevea']],
    pdms: [['#e0b03a', 'Si'], ['#ef4444', 'O'], ['#6b7280', 'C (metilo)'], ['#f1f5f9', 'H']],
    hidrogel: [['#6b7280', 'C'], ['#ef4444', 'O'], ['#f1f5f9', 'H'], ['#ef4444', 'H₂O atrapada']],
    plata: [['#d9dde3', 'Ag'], ['#f5b82e', 'Au'], ['#8b95a5', 'Pd'], ['#e0f2fe', 'Ag⁺'], ['#22c55e', 'bacteria']],
    estruvita: [['#22c55e', 'Proteus (ureasa)'], ['#6b7280', 'C'], ['#3b82f6', 'N'], ['#ef4444', 'O'], ['#4ade80', 'Mg'], ['#f97316', 'P']],
  }[kind];
  return `<div class="legend">${items.map(([c, t]) => `<span><i style="background:${c}"></i>${esc(t)}</span>`).join('')}</div>`;
}

function renderTimeline() {
  const tl = $('#timeline');
  const steps = S.mode === 'interior' ? interiorSteps() : S.mode === 'insercion' ? INSERTION_STEPS : S.mode === 'error' ? ERRORS : S.mode === 'tecnica' ? TSTEPS() : null;
  tl.hidden = !steps;
  if (!steps) return;
  tl.querySelector('.steps').innerHTML = steps.map((s, i) => `<button class="${i === S.step ? 'active' : i < S.step ? 'done' : ''}" data-i="${i}" title="${esc(bySex(s.t, S.sex))}"><span>${i + 1}</span><em>${esc(bySex(s.t, S.sex))}</em></button>`).join('');
  tl.querySelectorAll('.steps button').forEach(b => b.onclick = () => { S.playing = false; goStep(+b.dataset.i); });
  $('#play').textContent = S.playing ? '❚❚' : '▶';
  $('#play').title = S.playing ? 'Pausar' : 'Reproducir el recorrido';
}
$('#prev').onclick = () => { S.playing = false; goStep(S.step - 1); };
$('#next').onclick = () => { S.playing = false; goStep(S.step + 1); };
$('#play').onclick = () => {
  S.playing = !S.playing;
  if (S.mode === 'error') { S.playing = false; goStep((S.step + 1) % ERRORS.length); return; }
  const n = (S.mode === 'interior' ? interiorSteps() : S.mode === 'tecnica' ? TSTEPS() : INSERTION_STEPS).length;
  if (S.mode === 'tecnica') { pro.setPlaying(S.playing); if (S.playing && pro.u >= 1) goStep(S.step >= n - 1 ? 0 : S.step + 1); else renderTimeline(); return; }
  if (S.playing) goStep(S.step >= n - 1 ? 0 : S.step + 1); else renderTimeline();
};

function renderSlider() {
  const box = $('#slider'), inp = $('#sliderInput'), lab = $('#sliderLabel'), val = $('#sliderVal');
  let cfg = null;
  if (S.mode === 'biomaterial') cfg = { label: 'Tiempo con la sonda (ilustrativo)', min: 0, max: 1, step: 0.005, v: bio.state.t, fmt: v => v < 0.08 ? 'minutos–horas' : v < 0.22 ? 'horas–días' : v < 0.55 ? 'días' : 'días–semanas', set: v => { bio.state.t = +v; } };
  if (S.mode === 'molecular') {
    const k = S.molTab;
    const lbl = { latex: 'Estiramiento', pdms: 'Estiramiento', hidrogel: 'Hidratación', plata: 'Tiempo en contacto con orina', estruvita: 'pH de la orina' }[k];
    const fmt = k === 'estruvita' ? (v => `pH ${(6 + 2.5 * v).toFixed(1).replace('.', ',')}${6 + 2.5 * v > 7.2 ? ' · precipita estruvita' : ''}`) : (v => `${Math.round(v * 100)} %`);
    cfg = { label: lbl, min: 0, max: 1, step: 0.01, v: mol.state.x, fmt, set: v => { mol.state.x = +v; } };
  }
  if (S.mode === 'complicaciones') {
    const c = COMPLICATIONS.find(x => x.id === S.comp);
    cfg = c.bag
      ? { label: 'Altura de la bolsa', min: 0, max: 1, step: 0.01, v: clinic.st.t, fmt: v => (-120 + v * 300) > ins.bladder.y ? 'sobre la vejiga' : 'bajo la vejiga', set: v => { clinic.st.t = +v; } }
      : { label: 'Evolución (' + c.tl.toLowerCase() + ')', min: 0, max: 1, step: 0.01, v: clinic.st.t, fmt: v => Math.round(v * 100) + ' %', set: v => { clinic.st.t = +v; } };
  }
  box.hidden = !cfg;
  if (!cfg) return;
  lab.textContent = cfg.label; inp.min = cfg.min; inp.max = cfg.max; inp.step = cfg.step; inp.value = cfg.v; val.textContent = cfg.fmt(cfg.v);
  inp.oninput = () => { cfg.set(inp.value); val.textContent = cfg.fmt(inp.value); if (S.mode === 'biomaterial') { const c = document.querySelector('#panelBody .card .eyebrow'); bioPanelT = 1; } };
}

// ---------------------------------------------------------------------------
// Bucle
// ---------------------------------------------------------------------------
const timer = new THREE.Timer();
let clinicTagT = 0;
let bioPanelT = 0, lastBioStage = -1, lastSize = '';
function resize() {
  const w = canvas.clientWidth, h = canvas.clientHeight;
  const sig = viewLayout(w, h).sig;
  if (sig === lastSize) return; lastSize = sig;
  renderer.setSize(w, h, false);
  fitCamera(camera, w, h);
}
function loop(ts) {
  timer.update(ts);
  const dtReal = Math.min(timer.getDelta(), 0.25), dt = Math.min(dtReal, 0.05), t = timer.getElapsed();
  resize();
  if (fly) {
    fly.t += dtReal; const e = ease(Math.min(1, fly.t / fly.dur));
    camera.position.lerpVectors(fly.p0, fly.p1, e); controls.target.lerpVectors(fly.t0, fly.t1, e);
    if (fly.t >= fly.dur) fly = null;
  }
  if (xr.active) { xr.render(renderer, dtReal, t); requestAnimationFrame(loop); return; }
  tickStep(dtReal);
  if (showcase.visible && device) {
    if (S.mode === 'exterior' && !S.selected) showcase.rotation.y = Math.sin(t * 0.25) * 0.2; else showcase.rotation.y *= 0.95;
    device.apply(dt, t);
    if (deviceB) deviceB.apply(dt, t);
  }
  if (bio.group.visible) {
    bio.update(dt, t); bioPanelT += dt;
    if (bioPanelT > 0.3) {
      bioPanelT = 0;
      const tt = bio.state.t, stg = tt < 0.08 ? 0 : tt < 0.22 ? 1 : tt < 0.55 ? 2 : 3;
      if (stg !== lastBioStage) { lastBioStage = stg; renderPanel(); }
      const ms = document.querySelectorAll('#panelBody .meter i');
      if (ms[0]) { ms[0].style.setProperty('--v', Math.round(bio.lumen(bio.lanes[0]) * 100) + '%'); ms[1].style.setProperty('--v', Math.round(bio.lumen(bio.lanes[1]) * 100) + '%'); }
    }
  }
  if (mol.group.visible) { mol.update(dt, t); mol.group.rotation.y = Math.sin(t * 0.15) * 0.35; }
  if (clinic.group.visible) { clinic.update(dt, t); clinicTagT += dt; if (clinicTagT > 0.3) { clinicTagT = 0; refreshClinicTags(); } }
  if (S.mode === 'practica' && prac) {
    prac.update(dtReal);
    if (!fly) { const d = prac.focus().sub(controls.target).multiplyScalar(Math.min(1, dtReal * 1.5)); controls.target.add(d); camera.position.add(d); }
  }
  if (ins.group.visible) ins.update(dt, t);
  if (jui.active) { jui.frame(renderer, dtReal, t); requestAnimationFrame(loop); return; }
  if (pro.active) { pro.render(renderer, dtReal, t, insetView); requestAnimationFrame(loop); return; }
  controls.update();
  renderer.render(scene, camera);
  updateTags();
  requestAnimationFrame(loop);
}


// ---------------------------------------------------------------------------
// Enlaces directos (#foley-modo-paso-marca-fr-[m|f][2|3])
// ---------------------------------------------------------------------------
let routeReady = false;
function syncRoute() {
  if (!routeReady) return;
  const stepish = S.mode === 'molecular' ? S.molTab : S.mode === 'complicaciones' ? S.comp : (S.mode === 'interior' || S.mode === 'insercion' || S.mode === 'error' || S.mode === 'tecnica') ? S.step + 1 : 0;
  writeRoute(['foley', S.mode, stepish, S.brand, S.fr, S.sex + S.vias]);
}
function applyRoute(r) {
  let dev = false;
  if (r.brand && BRANDS[r.brand] && r.brand !== S.brand) { S.brand = r.brand; dev = true; }
  const B = BRANDS[S.brand], cal = B.calibres;
  if (r.size && cal.includes(+r.size) && +r.size !== S.fr) { S.fr = +r.size; dev = true; }
  if (!cal.includes(S.fr)) { S.fr = cal[0]; dev = true; }
  const x = r.x || '';
  const sex = x[0] === 'f' ? 'f' : x[0] === 'm' ? 'm' : S.sex;
  const vias = x[1] === '3' && B.vias3 && B.vias3.includes(S.fr) ? 3 : x[1] === '2' ? 2 : S.vias;
  if (vias !== S.vias) { S.vias = vias; dev = true; }
  if (dev) { S.selected = null; rebuildDevice(); renderTop(); }
  if (sex !== S.sex) { S.sex = sex; ins.setSex(sex); Object.assign(ins.st, insStateAt(0)); }
  if (r.mode && MODES.some(m => m.id === r.mode) && r.mode !== S.mode) enterMode(r.mode);
  if (S.mode === 'molecular' && r.step && MOLECULES[r.step] && r.step !== S.molTab) { S.molTab = r.step; mol.build(S.molTab); }
  else if (S.mode === 'complicaciones' && r.step && COMPLICATIONS.some(c => c.id === r.step) && r.step !== S.comp) { S.comp = r.step; clinicSet({ kind: S.comp, t: COMPLICATIONS.find(x => x.id === r.step).bag ? 0.85 : 0.6 }); }
  else if ((S.mode === 'interior' || S.mode === 'insercion' || S.mode === 'error') && /^[1-9]\d*$/.test(r.step || '')) goStep(+r.step - 1, true);
  else if (S.mode === 'tecnica' && /^[1-9]\d*$/.test(r.step || '')) { if (proc && pro.active && procKey === [S.brand, S.fr, S.sex].join('|')) goStep(+r.step - 1, true); else { pro.stop(); startProcedure(+r.step - 1); } }
  renderNav(); renderPanel(); renderTimeline(); renderSlider(); renderTags();
}

rebuildDevice();
renderTop(); renderNav(); renderPanel(); renderTimeline(); renderSlider(); renderTags();
applyModeState();
if (fly) { camera.position.copy(fly.p1); controls.target.copy(fly.t1); fly = null; }
applyRoute(readRoute('foley'));
routeReady = true; syncRoute();
if (fly) { camera.position.copy(fly.p1); controls.target.copy(fly.t1); fly = null; }
$('#panelToggle').onclick = () => document.body.classList.toggle('panel-collapsed');
window.__atlas = { xr, pro, camera, controls, showcase, prac: () => prac, S, setMode, goStep, route: () => applyRoute(readRoute('foley')), setSex: (x) => { S.sex = x; ins.setSex(x); Object.assign(ins.st, insStateAt(0)); goStep(0, true); renderPanel(); renderTags(); }, ins, device: () => device, bio, mol };
requestAnimationFrame(ts => { $('#loading').classList.add('done'); loop(ts); });
