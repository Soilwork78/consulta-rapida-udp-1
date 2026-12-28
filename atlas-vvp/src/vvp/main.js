import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { BRANDS, GAUGES, PARTS, BRAND_PART_NOTES, MODES, INTERIOR_STEPS, INSERTION_STEPS, MOLECULES, DISCLAIMER } from './data.js';
import { buildDevice } from './device.js';
import { createClinicScene } from './clinic.js';
import { COMPLICATIONS, ERRORS, VIP, VIP_NOTE, INS_URL } from './clinic-data.js';
import { compPanelHTML, bindCompPanel, scaleHTML, errorPanelHTML, bindErrorPanel } from '../clinic-ui.js';
import { readRoute, writeRoute, linkButtonHTML, bindLinkButton, verifHTML } from '../route.js';
import { createCalibreScene, createBioScene, createMoleculeScene, createInsertionScene } from './scenes.js';
import { createJourneyUI } from '../shared/journey-ui.js';
import { vvpJourney } from './journey.js';
import { createPracticeUI } from '../shared/practice-ui.js';
import { createVvpPractice } from './practice.js';
import { arCardHTML, bindAR } from '../shared/ar.js';
import { journeyPanelHTML, bindJourneyPanel } from '../shared/journey-panel.js';
import { fitCamera, viewLayout, fitDistance } from '../shared/layout.js';
import { createProcedureView } from '../shared/procedure.js';
import { buildVvpProcedure } from './procedure.js';
import { createXray } from './xray.js';

const $ = s => document.querySelector(s);
const ease = t => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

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
const camera = new THREE.PerspectiveCamera(35, 1, 0.02, 3000);
const controls = new OrbitControls(camera, canvas);
controls.enableDamping = true; controls.dampingFactor = 0.08;
scene.add(new THREE.HemisphereLight(0xdfe8ff, 0x1a1420, 0.7));
const key = new THREE.DirectionalLight(0xffffff, 1.6); key.position.set(30, 60, 50); scene.add(key);
const rim = new THREE.DirectionalLight(0x7fd8ff, 0.8); rim.position.set(-50, 10, -40); scene.add(rim);

// ---------------------------------------------------------------------------
// Estado global
// ---------------------------------------------------------------------------
const S = { brand: 'generico', gauge: 20, mode: 'exterior', selected: null, step: 0, playing: false, molTab: 'pu', comp: 'mecanica', errAns: null, errFix: false, cmp: null, cmpG: null };

// Escenarios
const showcase = new THREE.Group(); scene.add(showcase);
let device = null, deviceB = null;
const calibre = createCalibreScene(); scene.add(calibre.group);
const calibreB = createCalibreScene(); scene.add(calibreB.group); calibreB.group.visible = false;
const bio = createBioScene(); scene.add(bio.group);
const mol = createMoleculeScene(); scene.add(mol.group);
const ins = createInsertionScene(); scene.add(ins.group);
const clinic = createClinicScene(); scene.add(clinic.group);
const clipPlane = new THREE.Plane(new THREE.Vector3(0, 0, -1), 0);
const jui = createJourneyUI({ canvas });
const xr = createXray({ canvas });
const pui = createPracticeUI();
const pro = createProcedureView({ canvas });
let proc = null, procKey = '', procLoading = false;
const TSTEPS = () => proc?.steps || [];
const isStepMode = m => m === 'interior' || m === 'insercion' || m === 'error' || m === 'tecnica';
let prac = null;
function startJourney() { jui.start(vvpJourney({ gauge: S.gauge }), { title: 'Viaje en la punta del catéter', mapLabel: 'Corte: piel → vena', fmt: s => `${s.toFixed(1).replace('.', ',')} mm`, onZone: () => renderPanel() }); }

// Comparación lado a lado: segundo modelo (exterior) o segundo calibre (calibre)
const nearestGauge = (B, g) => B.calibres.reduce((a, c) => Math.abs(c - g) < Math.abs(a - g) ? c : a, B.calibres[0]);
let cmpKey = '';
function layoutCompare() {
  if (!device) return;
  const key = [S.mode === 'exterior' && S.cmp, S.brand, S.gauge, device.outer.uuid].join('|');
  if (key !== cmpKey) {
  cmpKey = key;
  if (deviceB) { showcase.remove(deviceB.outer); deviceB = null; }
  device.outer.position.y = 0;
  if (S.cmp && S.mode === 'exterior') {
    deviceB = buildDevice(S.cmp, nearestGauge(BRANDS[S.cmp], S.gauge));
    const ba = new THREE.Box3().setFromObject(device.outer), bb = new THREE.Box3().setFromObject(deviceB.outer);
    const gap = Math.max(ba.max.y - ba.min.y, bb.max.y - bb.min.y) * 1.25 + 5;
    deviceB.outer.position.x = -(bb.min.x + bb.max.x) / 2 + deviceB.outer.position.x;
    device.outer.position.y = gap - (ba.min.y + ba.max.y) / 2;
    deviceB.outer.position.y = -gap - (bb.min.y + bb.max.y) / 2;
    showcase.add(deviceB.outer);
  }
  }
  const cg = S.mode === 'calibre' && S.cmpG;
  calibreB.group.visible = !!cg;
  calibre.group.position.y = cg ? 5.5 : 0; calibreB.group.position.y = -5.5;
  if (cg) { calibreB.setGauge(S.cmpG); calibreB.vein.D = calibre.vein.D; }
}
function setCompare(k, v) {
  S[k] = v; layoutCompare();
  if (S.mode === 'exterior') {
    if (S.cmp) { controls.maxDistance = 400; const bb = new THREE.Box3().setFromObject(showcase), c = bb.getCenter(new THREE.Vector3()), sz = bb.getSize(new THREE.Vector3()); flyTo([c.x + 6, c.y + 10, Math.max(sz.x * 1.3, sz.y * 2.4) + 24], [c.x, c.y, 0], 0.9); }
    else flyTo([8, 20, 92], [0, 0, 0], 0.9);
  }
  if (S.mode === 'calibre') flyTo(S.cmpG ? [16, 8, 62] : calibre.camera.pos, calibre.camera.target, 0.9);
  renderPanel(); renderTags();
}
function rebuildDevice() {
  if (S.cmp === S.brand) S.cmp = null;
  if (S.cmpG === S.gauge) S.cmpG = null;
  if (device) showcase.remove(device.outer);
  device = buildDevice(S.brand, S.gauge);
  const bb = new THREE.Box3().setFromObject(device.outer);
  device.outer.position.x = -(bb.min.x + bb.max.x) / 2;
  showcase.add(device.outer);
  layoutCompare();
  ins.setDevice(S.brand, S.gauge);
  if (S.mode === 'practica' && prac) prac.reset();
  calibre.setGauge(S.gauge);
  highlightCache.clear();
  if (S.mode === 'interior') device.setClip([clipPlane]);
  applyModeState(true);
}

// Encuadre: el dispositivo completo, centrado en el espacio libre de cualquier pantalla (solo cuenta lo visible).
function visibleBox(root) {
  const box = new THREE.Box3(), b = new THREE.Box3();
  root.updateWorldMatrix(true, true);
  (function walk(o) {
    if (!o.visible) return;
    if (o.isMesh && o.geometry && o.material.opacity !== 0) {
      if (!o.geometry.boundingBox) o.geometry.computeBoundingBox();
      box.union(b.copy(o.geometry.boundingBox).applyMatrix4(o.matrixWorld));
    }
    o.children.forEach(walk);
  })(root);
  return box;
}
function frameDevice(dir, min, dur) {
  const b = visibleBox(device.outer), c = b.getCenter(new THREE.Vector3()), size = b.getSize(new THREE.Vector3()).x;
  const d = Math.min(380, Math.max(min, fitDistance(camera, canvas.clientWidth, canvas.clientHeight, size)));
  flyTo([c.x + d * dir[0], c.y + d * dir[1], c.z + d * dir[2]], [c.x, c.y, c.z], dur);
}
const frameExterior = dur => frameDevice([0.085, 0.21, 0.97], 60, dur);
let despT = 0;
function frameDespiece(dur) {
  flyTo([0, 92, 84], [0, 0, 2], dur);
  clearTimeout(despT); // al terminar de separarse las piezas, ajusta para que quepan todas
  despT = setTimeout(() => { if (S.mode === 'despiece' && !S.selected) frameDevice([0, 0.74, 0.67], 90, 0.8); }, 1500);
}

// ---------------------------------------------------------------------------
// Cámara animada
// ---------------------------------------------------------------------------
let fly = null;
function flyTo(pos, target, dur = 1.4) {
  fly = { p0: camera.position.clone(), t0: controls.target.clone(), p1: new THREE.Vector3(...pos), t1: new THREE.Vector3(...target), t: 0, dur };
}

// ---------------------------------------------------------------------------
// Animación por pasos (interior / inserción)
// ---------------------------------------------------------------------------
const INTERIOR_STATES = () => {
  const spill = BRANDS[S.brand].controlSangre ? 0 : 1;
  return [
    { flash1: 0, flash2: 0, withdraw: 0, blood: 0, luer: 0, infuse: 0, spill: 0 },
    { flash1: 1, flash2: 0, withdraw: 0, blood: 0, luer: 0, infuse: 0, spill: 0 },
    { flash1: 1, flash2: 1, withdraw: 0, blood: 0, luer: 0, infuse: 0, spill: 0 },
    { flash1: 1, flash2: 1, withdraw: 1, blood: 1, luer: 0, infuse: 0, spill },
    { flash1: 1, flash2: 1, withdraw: 1, blood: 0, luer: 1, infuse: 1, spill: 0 }, // tras purgar con SF ya no queda sangre en el hub
  ];
};
const C = ins.C;
const INS_STATES = [
  { theta: 15, sN: -30, sC: -31.6, tq: 0, k: 1, chg: 0, dress: 0, flush: 0, endo: 0, withdraw: 0, connect: 0, cam: [-4, 20, 78], tgt: [-4, -2, 0] },
  { tq: 1, k: 1.19, cam: [16, 14, 66], tgt: [12, -3, 0] },
  { chg: 1, cam: [-5, 30, 22], tgt: [-5, 0, -5] },
  { chg: 0.18, sN: 10, sC: 8.4, cam: [0, 7, 44], tgt: [2, -2, 0] },
  { theta: 10, sN: 15, sC: 13.4, cam: [5, 5, 38], tgt: [5, -2.5, 0] },
  { sC: 25, cam: [6, 7, 48], tgt: [6, -2, 0] },
  { tq: 0, k: 1, withdraw: 1, sN: -64, cam: [-8, 12, 68], tgt: [-8, -2, 0] },
  { theta: 9, connect: 1, flush: 1, dress: 1, chg: 0, cam: [-6, 30, 74], tgt: [-6, -1, 0] },
  { endo: 1, flush: 1, cam: [31, C + 0.35, -0.45], tgt: [24, C - 0.35, -0.1] },
];
function insStateAt(i) { // acumula los cambios de los pasos previos
  const o = {};
  for (let k = 0; k <= i; k++) Object.assign(o, INS_STATES[k]);
  return o;
}
let stepAnim = null;
function goStep(i, instant = false) {
  if (S.mode === 'error') {
    S.step = Math.max(0, Math.min(ERRORS.length - 1, i)); S.errAns = null; S.errFix = false;
    clinic.set(ERRORS[S.step].escena); S.playing = false;
    renderTimeline(); renderPanel(); renderTags(); return;
  }
  if (S.mode === 'tecnica') {
    if (!proc) return;
    S.step = Math.max(0, Math.min(TSTEPS().length - 1, i));
    pro.go(S.step, instant); pro.setPlaying(S.playing);
    renderTimeline(); renderPanel(); return;
  }
  const steps = S.mode === 'interior' ? INTERIOR_STEPS : INSERTION_STEPS;
  i = Math.max(0, Math.min(steps.length - 1, i));
  S.step = i;
  if (S.mode === 'interior') {
    const to = INTERIOR_STATES()[i];
    const from = { ...device.state };
    stepAnim = { kind: 'interior', from, to, t: instant ? 1 : 0, dur: i === 3 ? 2.6 : 1.8 };
  } else if (S.mode === 'insercion') {
    const to = insStateAt(i);
    const from = { ...ins.st };
    if (i === 0 || instant) ins.st.flash = 0;
    if (i < 3) ins.st.flash = 0;
    stepAnim = { kind: 'ins', from, to, t: instant ? 1 : 0, dur: [1.2, 2, 1.8, 3.6, 2.4, 2.8, 3, 2.4, 2.6][i] };
    if (i === 8) { controls.minDistance = 0.1; }
    flyTo(to.cam, to.tgt, instant ? 0.01 : 1.6);
  }
  renderTimeline(); renderPanel();
}
function tickStep(dt) {
  if (!stepAnim) return;
  stepAnim.t = Math.min(1, stepAnim.t + dt / stepAnim.dur);
  const e = ease(stepAnim.t);
  const tgt = stepAnim.kind === 'interior' ? device.state : ins.st;
  for (const k in stepAnim.to) {
    if (k === 'cam' || k === 'tgt') continue;
    const a = stepAnim.from[k] ?? stepAnim.to[k];
    tgt[k] = a + (stepAnim.to[k] - a) * e;
  }
  if (stepAnim.t >= 1) {
    stepAnim = null;
    if (S.playing) {
      if (S.mode === 'error') { S.playing = false; goStep((S.step + 1) % ERRORS.length); return; }
  const n = (S.mode === 'interior' ? INTERIOR_STEPS : INSERTION_STEPS).length;
      if (S.step < n - 1) setTimeout(() => S.playing && goStep(S.step + 1), 1600);
      else { S.playing = false; renderTimeline(); }
    }
  }
}

// ---------------------------------------------------------------------------
// Modos (escalas)
// ---------------------------------------------------------------------------
function applyModeState(keepCamera = false) {
  const m = S.mode;
  showcase.visible = ['exterior', 'despiece', 'interior'].includes(m);
  calibre.group.visible = m === 'calibre';
  layoutCompare();
  bio.group.visible = m === 'biomaterial';
  mol.group.visible = m === 'molecular';
  ins.group.visible = m === 'insercion' || m === 'practica' || m === 'tecnica';
  if (m !== 'tecnica' && pro.active) { pro.stop(); controls.enabled = true; }
  if (m !== 'practica' && pui.active) prac?.stop();
  clinic.group.visible = m === 'complicaciones' || m === 'error';
  if (m !== 'viaje' && jui.active) jui.stop();
  if (m !== 'rayosx' && xr.active) xr.stop();
  if (m === 'rayosx') { controls.enabled = false; if (!xr.active) xr.start({ gauge: S.gauge }); return; }
  scene.background.set(m === 'molecular' ? 0x070b18 : (m === 'insercion' || m === 'tecnica') ? 0x0c1220 : 0x0a1020);
  if (clinic.group.visible) { controls.minDistance = 2; controls.maxDistance = 400; controls.enabled = true; if (!keepCamera) flyTo(clinic.camera.pos, clinic.camera.target); }
  if (!device) return;
  device.setClip(m === 'interior' ? [clipPlane] : null);
  // en el corte, la extensión de la Nexiva se gira al plano de corte para ver la sangre y la infusión por dentro
  device.setExtRot(m === 'interior' ? -Math.PI / 2 : 0);
  const st = device.state;
  if (m === 'exterior') Object.assign(st, { explode: 0, withdraw: 0, luer: 0, infuse: 0, flash1: 0, flash2: 0, blood: 0, spill: 0 });
  if (m === 'despiece') Object.assign(st, { withdraw: 0, luer: 0, infuse: 0, flash1: 0, flash2: 0, blood: 0, spill: 0 });
  if (m === 'interior') { st.explode = 0; Object.assign(st, INTERIOR_STATES()[S.step] || {}); }
  controls.minDistance = 2; controls.maxDistance = 400; controls.enabled = true;
  if (keepCamera) return;
  const ox = device.outer.position.x;
  if (m === 'exterior') frameExterior();
  if (m === 'despiece') frameDespiece();
  if (m === 'interior') {
    if (BRANDS[S.brand].extension) flyTo([ox - 26, 8, 98], [ox - 26, 6, 0]);
    else flyTo([ox - 6, 4, 46], [ox - 6, 0, 0]);
  }
  if (m === 'calibre') flyTo(calibre.camera.pos, calibre.camera.target);
  if (m === 'biomaterial') flyTo(bio.camera.pos, bio.camera.target);
  if (m === 'molecular') flyTo(mol.camera.pos, mol.camera.target);
}

let procWant = 0;
async function startProcedure(step = 0) {
  procWant = step;
  const k = S.gauge + '|' + S.brand;
  controls.enabled = false;
  if (!proc || procKey !== k) {
    if (procLoading) return; procLoading = true; renderPanel();
    proc = await buildVvpProcedure({ gauge: S.gauge, brand: S.brand }); procKey = k; procLoading = false;
  }
  step = procWant;
  if (S.mode !== 'tecnica') return;
  pro.start(proc, { step, onDone: () => { if (S.playing) setTimeout(() => { if (!S.playing || S.mode !== 'tecnica') return; if (S.step < TSTEPS().length - 1) goStep(S.step + 1); else { S.playing = false; pro.setPlaying(false); renderTimeline(); } }, 1200); } });
  S.step = step; pro.setPlaying(S.playing);
  renderTimeline(); renderPanel();
}
function enterMode(id) {
  S.mode = id; S.step = 0; S.selected = null; clearHighlight();
  if (id === 'insercion') { Object.assign(ins.st, insStateAt(0)); ins.st.flash = 0; }
  applyModeState();
  if (fly) { fly.t = fly.dur; camera.position.copy(fly.p1); controls.target.copy(fly.t1); fly = null; }
  if (id === 'insercion') goStep(0, true);
  if (id === 'interior') goStep(0, true);
  if (id === 'complicaciones') clinic.set({ kind: S.comp, t: 0.4 });
  if (id === 'error') goStep(0, true);
  if (id === 'viaje') startJourney();
  if (id === 'tecnica') startProcedure();
  if (id === 'practica') {
    prac = prac || createVvpPractice({ ins, ui: pui, brand: () => BRANDS[S.brand], onChange: () => renderPanel() });
    prac.start(); controls.minDistance = 4; flyTo([3, 7, 34], [3, -2.5, 0], 0.01);
    if (fly) { camera.position.copy(fly.p1); controls.target.copy(fly.t1); fly = null; }
  }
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
// Selección de piezas (raycast) y resaltado
// ---------------------------------------------------------------------------
const raycaster = new THREE.Raycaster();
const highlightCache = new Map();
let highlighted = [];
function clearHighlight() {
  for (const m of highlighted) m.material = m.userData.origMat;
  highlighted = [];
}
function highlight(key) {
  clearHighlight();
  if (!device || !key) return;
  device.root.traverse(o => {
    if (o.isMesh && o.userData.part === key) {
      o.userData.origMat = o.material;
      let hm = highlightCache.get(o.material);
      if (!hm) { hm = o.material.clone(); hm.emissive = new THREE.Color(0x14b8a6); hm.emissiveIntensity = 0.55; highlightCache.set(o.material, hm); }
      hm.clippingPlanes = o.material.clippingPlanes;
      o.material = hm; highlighted.push(o);
    }
  });
}
function selectPart(key) {
  S.selected = key; highlight(key); renderPanel(); renderTags();
}
let down = null;
canvas.addEventListener('pointerdown', e => { down = [e.clientX, e.clientY]; });
canvas.addEventListener('pointerup', e => {
  if (!down || Math.hypot(e.clientX - down[0], e.clientY - down[1]) > 5) return;
  if (!showcase.visible) return;
  const r = canvas.getBoundingClientRect();
  const v = new THREE.Vector2(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
  raycaster.setFromCamera(v, camera);
  const hits = raycaster.intersectObject(device.root, true).filter(h => h.object.visible && h.object.userData.part && (!h.object.material.clippingPlanes || h.point.z <= 0.05));
  selectPart(hits.length ? hits[0].object.userData.part : null);
});

// ---------------------------------------------------------------------------
// Etiquetas 3D (pines)
// ---------------------------------------------------------------------------
const tagsEl = $('#tags');
let tags = [];
function renderTags() {
  tagsEl.innerHTML = ''; tags = [];
  if (!device) return;
  if (S.mode === 'exterior' && deviceB) {
    for (const [d, k, g] of [[device, S.brand, S.gauge], [deviceB, S.cmp, nearestGauge(BRANDS[S.cmp], S.gauge)]]) {
      const el = document.createElement('div'); el.className = 'lane-tag cmp';
      el.innerHTML = `<b>${esc(BRANDS[k].corto)}</b><small>${g} G · ${esc(BRANDS[k].material)}</small>`;
      const an = d.anchors.housing || d.anchors.hub;
      showcase.updateMatrixWorld(true);
      const w = an[0].localToWorld(an[1].clone()); w.y += 7;
      tagsEl.appendChild(el); tags.push({ el, obj: d.outer, off: d.outer.worldToLocal(w) });
    }
    return;
  }
  if (S.mode === 'calibre' && S.cmpG) {
    for (const [g, y] of [[S.gauge, 5.5], [S.cmpG, -5.5]]) {
      const el = document.createElement('div'); el.className = 'lane-tag cmp';
      el.innerHTML = `<b>${g} G · ${GAUGES[g].nombre}</b><small>Ø ${GAUGES[g].od.toFixed(1)} mm · ~${GAUGES[g].flujo} mL/min</small>`;
      tagsEl.appendChild(el); tags.push({ el, world: new THREE.Vector3(-14, y + 3.4, 0) });
    }
  }
  if (S.mode === 'exterior' || S.mode === 'despiece' || S.mode === 'interior') {
    const order = ['tip', 'bevel', 'cannula', 'hub', 'wings', 'tab', 'septum', 'actuator', 'safety', 'extension', 'housing', 'vent'];
    let n = 1;
    for (const k of order) {
      const a = device.anchors[k]; if (!a) continue;
      if (S.mode === 'exterior' && ['septum', 'actuator', 'bevel'].includes(k)) continue;
      const el = document.createElement('button');
      el.className = 'pin' + (S.selected === k ? ' active' : '');
      el.innerHTML = `<span class="n">${n++}</span><span class="l">${esc(PARTS[k].nombre)}</span>`;
      el.onclick = () => selectPart(k);
      tagsEl.appendChild(el); tags.push({ el, obj: a[0], off: a[1] });
    }
  }
  if (S.mode === 'molecular') {
    for (const [name, w, r] of mol.labels()) {
      const el = document.createElement('div'); el.className = 'lane-tag mol' + (r ? ' r' : '');
      el.innerHTML = `<b>${esc(name)}</b>`;
      tagsEl.appendChild(el); tags.push({ el, world: w, name });
    }
  }
  if (clinic.group.visible) {
    for (const [name, w] of clinic.labels()) {
      const el = document.createElement('div'); el.className = 'lane-tag anat';
      el.innerHTML = `<b>${esc(name)}</b>`;
      tagsEl.appendChild(el); tags.push({ el, world: w, name });
    }
  }
  if (S.mode === 'biomaterial') {
    for (const [i, ln] of bio.lanes.entries()) {
      const el = document.createElement('div'); el.className = 'lane-tag ' + ln.kind;
      el.innerHTML = ln.kind === 'pu' ? `<b>Poliuretano</b><small>${esc(BRANDS[S.brand].material)}</small>` : '<b>FEP (fluoropolímero)</b><small>referencia rígida</small>';
      tagsEl.appendChild(el); tags.push({ el, world: new THREE.Vector3(-14, ln.y + 3.6, 0) });
    }
  }
}
function refreshClinicTags() {
  const L = clinic.labels();
  const cur = tags.filter(t => t.name);
  if (L.length !== cur.length || L.some(([n], i) => n !== cur[i].name)) { renderTags(); return; }
  L.forEach(([, w], i) => cur[i].world.copy(w));
}
// "Estás aquí": ubica en el catéter la molécula que se está mirando
const LOC_AT = { cannula: [104, 41], needle: [30, 46], septum: [212, 46], blood: [48, 41] };
function molLocSVG() {
  const M = MOLECULES[S.molTab], k = M.parte, [cx, cy] = LOC_AT[k];
  const hi = c => k === c ? '#7dd3fc' : 'rgba(232,238,248,.55)';
  return `<div class="molloc"><small>Estás aquí · × 10 000 000</small>
  <svg viewBox="0 0 300 92" aria-hidden="true">
    ${k === 'blood' ? '<rect x="4" y="30" width="150" height="22" rx="11" fill="rgba(179,18,31,.35)"/>' : ''}
    <line x1="18" y1="46" x2="250" y2="46" stroke="${hi('needle')}" stroke-width="${k === 'needle' ? 2.6 : 1.6}"/>
    <path d="M18 46 L30 43 L30 49 Z" fill="${hi('needle')}"/>
    <rect x="32" y="40" width="140" height="12" rx="3" fill="${k === 'cannula' || k === 'blood' ? 'rgba(125,211,252,.28)' : 'rgba(255,255,255,.08)'}" stroke="${hi(k === 'blood' ? 'blood' : 'cannula')}" stroke-width="1.6"/>
    <path d="M172 34 L200 30 L270 30 Q282 30 282 42 L282 50 Q282 62 270 62 L200 62 L172 58 Z" fill="rgba(255,255,255,.06)" stroke="rgba(232,238,248,.55)" stroke-width="1.4"/>
    <rect x="206" y="37" width="12" height="18" rx="2" fill="${k === 'septum' ? 'rgba(125,211,252,.45)' : 'rgba(255,255,255,.12)'}" stroke="${hi('septum')}" stroke-width="1.4"/>
    <circle cx="${cx}" cy="${cy}" r="11" fill="none" stroke="#ffd166" stroke-width="2"/>
    <line x1="${cx}" y1="${cy + 11}" x2="${cx}" y2="84" stroke="#ffd166" stroke-width="1.4" stroke-dasharray="3 3"/>
    <text x="${Math.min(Math.max(cx, 40), 250)}" y="90" fill="#ffd166" font-size="9" text-anchor="middle" font-family="Inter,system-ui,sans-serif">lo que ves abajo</text>
    <text x="32" y="22" fill="rgba(232,238,248,.75)" font-size="9" font-family="Inter,system-ui,sans-serif">cánula</text>
    <text x="4" y="22" fill="rgba(232,238,248,.75)" font-size="9" font-family="Inter,system-ui,sans-serif"></text>
    <text x="200" y="22" fill="rgba(232,238,248,.75)" font-size="9" font-family="Inter,system-ui,sans-serif">conector · septum</text>
    <text x="236" y="80" fill="rgba(232,238,248,.6)" font-size="9" font-family="Inter,system-ui,sans-serif">aguja →</text>
  </svg></div>`;
}
const pv = new THREE.Vector3();
function updateTags() {
  const r = canvas.getBoundingClientRect();
  for (const t of tags) {
    if (t.world) pv.copy(t.world); else { pv.copy(t.off); t.obj.localToWorld(pv); }
    const vis = t.obj ? isVisible(t.obj) : true;
    pv.project(camera);
    const x = (pv.x * 0.5 + 0.5) * r.width, y = (-pv.y * 0.5 + 0.5) * r.height;
    t.el.style.transform = `translate(${x}px, ${y}px)`;
    t.el.style.display = pv.z < 1 && vis ? '' : 'none';
  }
}
function isVisible(o) { while (o) { if (!o.visible) return false; o = o.parent; } return true; }

// ---------------------------------------------------------------------------
// UI: barra superior, navegación, panel, línea de tiempo, control deslizante
// ---------------------------------------------------------------------------
function renderTop() {
  $('#brands').hidden = Object.keys(BRANDS).length < 2;
  $('#brands').innerHTML = Object.entries(BRANDS).map(([k, b]) => `<button class="chip ${k === S.brand ? 'active' : ''}" data-b="${k}">${esc(b.corto)}</button>`).join('');
  const avail = BRANDS[S.brand].calibres;
  $('#gauges').innerHTML = Object.entries(GAUGES).map(([g, d]) => {
    const ok = avail.includes(+g);
    return `<button class="gchip ${+g === S.gauge ? 'active' : ''}" ${ok ? '' : 'disabled title="No disponible en este modelo"'} data-g="${g}" style="--gc:${d.color}">${g}G</button>`;
  }).join('');
  document.querySelectorAll('#brands .chip').forEach(b => b.onclick = () => {
    S.brand = b.dataset.b;
    const cal = BRANDS[S.brand].calibres;
    if (!cal.includes(S.gauge)) S.gauge = cal.reduce((a, c) => Math.abs(c - S.gauge) < Math.abs(a - S.gauge) ? c : a, cal[0]);
    S.selected = null; rebuildDevice(); renderTop(); renderPanel(); renderTags(); renderTimeline();
    if (S.mode === 'interior' || S.mode === 'insercion') goStep(S.step, true);
    if (S.mode === 'tecnica') { pro.stop(); startProcedure(S.step); }
  });
  document.querySelectorAll('#gauges .gchip').forEach(b => b.onclick = () => {
    if (b.disabled) return; S.gauge = +b.dataset.g; xr.setGauge(S.gauge); rebuildDevice(); renderTop(); if (S.mode === 'viaje') startJourney(); renderPanel(); renderTags();
    if (S.mode === 'interior' || S.mode === 'insercion') goStep(S.step, true);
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

function partCard(key) {
  const p = PARTS[key]; if (!p) return '';
  const note = BRAND_PART_NOTES[S.brand]?.[key];
  return `<div class="card part">
    <div class="eyebrow">Pieza seleccionada</div>
    <h3>${esc(p.nombre)}</h3>
    <p>${esc(p.que)}</p>
    <p class="mat"><b>Material:</b> ${esc(p.material)}</p>
    ${note ? `<p class="note"><b>En ${esc(BRANDS[S.brand].corto)}:</b> ${esc(note)}</p>` : ''}
    ${chainHTML(p.cadena)}
  </div>`;
}

// flujo: dato del fabricante si lo publica; si no, referencia general
function flowFor(B, gauge) {
  const v = B.flujos?.[gauge];
  return v != null ? { v, src: B.flujoNota } : { v: GAUGES[gauge].flujo, src: null };
}
// inyector de alta presión (TC): lo que declara el fabricante, sin extrapolar
function injFor(B, gauge) {
  const i = B.inyector;
  if (i?.generico) return { cls: 'na', txt: 'solo si el catéter lo declara (habitual 300–325 psi)' };
  if (!i || i.psi == null) return { cls: 'na', txt: 'No declarado por el fabricante' };
  if (i.noApto?.includes(gauge)) return { cls: 'bad', txt: `${gauge} G: no apto para inyector` };
  if (i.noIndicado?.includes(gauge)) return { cls: 'bad', txt: `${gauge} G: sin indicación para inyector` };
  const bar = (i.psi * 0.0689476).toFixed(1).replace('.', ',');
  const q = B.flujoInyector?.[gauge];
  return { cls: 'ok', txt: `Hasta ${i.psi} psi (≈ ${bar} bar)${q ? ` · máx. ${q} mL/s` : ''}` };
}
function gaugeBox() {
  const g = GAUGES[S.gauge], B = BRANDS[S.brand], f = flowFor(B, S.gauge), inj = injFor(B, S.gauge);
  return `<div class="gbox"><span class="dot" style="background:${g.color}"></span><div><b>${S.gauge} G · ${g.nombre}</b> — Ø ext ${g.od.toFixed(1)} mm · ${f.src ? '' : '~'}${f.v} mL/min por gravedad${f.src ? '' : ' (referencia)'}<br><small>Inyector: <span class="inj ${inj.cls}">${esc(inj.txt)}</span></small><br><small>${esc(g.usos)}</small></div></div>`;
}
const yes = v => v ? 'sí' : 'no';
function compareBrandCard() {
  const opts = Object.keys(BRANDS).filter(k => k !== S.brand);
  let h = `<div class="card cmpcard"><div class="eyebrow">Comparar lado a lado</div><div class="chips" data-cmp="cmp"><button data-v="" class="${!S.cmp ? 'active' : ''}">Solo este</button>${opts.map(k => `<button data-v="${k}" class="${S.cmp === k ? 'active' : ''}">${esc(BRANDS[k].corto)}</button>`).join('')}</div>`;
  if (S.cmp && BRANDS[S.cmp]) {
    const A = BRANDS[S.brand], Bb = BRANDS[S.cmp], gA = S.gauge, gB = nearestGauge(Bb, S.gauge);
    const fa = flowFor(A, gA), fb = flowFor(Bb, gB), ia = injFor(A, gA), ib = injFor(Bb, gB);
    const rows = [
      ['Calibre mostrado', `${gA} G`, `${gB} G${gB !== gA ? ' (más cercano)' : ''}`],
      ['Material del catéter', A.material, Bb.material],
      ['Flujo por gravedad', `${fa.src ? '' : '~'}${fa.v} mL/min`, `${fb.src ? '' : '~'}${fb.v} mL/min`],
      ['Control de sangre', yes(A.controlSangre), yes(Bb.controlSangre)],
      ['Extensión integrada', yes(A.extension), yes(Bb.extension)],
      ['Inyector (TC)', ia.txt, ib.txt],
      ['Calibres', A.calibres.join(' · ') + ' G', Bb.calibres.join(' · ') + ' G'],
    ];
    h += `<table class="cmpt"><thead><tr><th></th><th>${esc(A.corto)}</th><th>${esc(Bb.corto)}</th></tr></thead><tbody>${rows.map(([k, a, b]) => `<tr class="${a !== b ? 'diff' : ''}"><th>${esc(k)}</th><td>${esc(a)}</td><td>${esc(b)}</td></tr>`).join('')}</tbody></table>
      <p class="small">Resaltado: lo que cambia entre ambos. Flujos con «~» son la referencia general del calibre, no un dato del fabricante.</p>`;
  }
  return h + '</div>';
}
function compareGaugeCard(mt) {
  const opts = Object.keys(GAUGES).map(Number).filter(g => g !== S.gauge);
  let h = `<div class="card cmpcard"><div class="eyebrow">Comparar dos calibres en la misma vena</div><div class="chips" data-cmp="cmpG"><button data-v="" class="${!S.cmpG ? 'active' : ''}">Solo ${S.gauge} G</button>${opts.map(g => `<button data-v="${g}" class="${S.cmpG === g ? 'active' : ''}"><i style="background:${GAUGES[g].color}"></i>${g} G</button>`).join('')}</div>`;
  if (S.cmpG) {
    const a = GAUGES[S.gauge], b = GAUGES[S.cmpG], D = calibre.vein.D;
    const ra = a.od / D, rb = b.od / D;
    const r4 = Math.pow(b.od / a.od, 4);
    const rows = [
      ['Diámetro externo', `${a.od.toFixed(1)} mm`, `${b.od.toFixed(1)} mm`],
      ['Ocupa de la vena', `${Math.round(ra * 100)} %`, `${Math.round(rb * 100)} %`],
      ['Flujo de referencia', `${a.flujo} mL/min`, `${b.flujo} mL/min`],
      ['Largo típico', `${a.len} mm`, `${b.len} mm`],
    ];
    h += `<table class="cmpt"><thead><tr><th></th><th>${S.gauge} G (arriba)</th><th>${S.cmpG} G (abajo)</th></tr></thead><tbody>${rows.map(([k, x, y]) => `<tr class="diff"><th>${esc(k)}</th><td>${esc(x)}</td><td>${esc(y)}</td></tr>`).join('')}</tbody></table>
      <p class="small">Solo por el diámetro externo, Poiseuille predice ×${r4.toFixed(2).replace('.', ',')} de flujo (r⁴); la tabla de referencia da ×${(b.flujo / a.flujo).toFixed(2).replace('.', ',')}, porque el lumen interno y el largo también cambian. Mira cuánta sangre pasa alrededor de cada uno.</p>`;
  }
  return h + '</div>';
}
function injectorCard() {
  return `<div class="card"><div class="eyebrow">Inyección con presión (contraste en TC) · ${S.gauge} G</div>
    <p>${esc(BRANDS[S.brand].inyector.nota)}</p>
    <p class="small">El valor en psi es el límite de presión que se programa en el inyector, no la presión dentro de la vena. Superarlo puede romper el catéter o la conexión y provocar extravasación de contraste. Antes de inyectar: comprobar retorno venoso, lavar con SF y verificar las instrucciones del catéter.</p></div>`;
}

function renderPanel() {
  const B = BRANDS[S.brand];
  $('#panelHead').innerHTML = `<div class="eyebrow">${esc(B.fabricante)}</div><h2>${esc(B.corto)}</h2><p class="prod">${esc(B.producto)}</p>`;
  let h = '';
  const m = S.mode;
  if (m === 'rayosx') { $('#panelBody').innerHTML = xr.panelHTML(); $('#panelFoot').innerHTML = `<a href="${INS_URL}" target="_blank" rel="noopener">INS 2024 ↗</a><details class="note"><summary>Nota docente y verificación</summary>${verifHTML()}</details>`; return; }
  if (S.selected && ['exterior', 'despiece', 'interior'].includes(m)) h += partCard(S.selected);
  if (m === 'exterior') {
    h += gaugeBox();
    if (B.flujoNota && B.flujos?.[S.gauge] != null) h += `<p class="small src">Flujo: ${esc(B.flujoNota)}.</p>`;
    h += `<div class="card"><div class="eyebrow">Diseño · qué resuelve cada rasgo</div><ul class="feat">${B.rasgos.map(([a, b]) => `<li><b>${esc(a)}</b><span>${esc(b)}</span></li>`).join('')}</ul></div>`;
    h += `<p class="hint">Gira el modelo con el mouse o el dedo. Toca una pieza o un número para ver <b>por qué</b> está diseñada así.</p>`;
    h += arCardHTML('El catéter aparece a escala 1:1. La aguja se ve como el resto del modelo: no es una réplica exacta del producto.');
  }
  if (m === 'despiece') {
    if (!S.selected) h += `<p class="hint">Cada componente responde a un problema clínico. Toca una pieza para ver su cadena: <b>molécula → propiedad → diseño → vena → clínica</b>.</p>`;
    const keys = Object.keys(device.anchors).filter(k => PARTS[k]);
    h += `<div class="card"><div class="eyebrow">Componentes de este modelo</div><div class="plist">${keys.map(k => `<button data-p="${k}" class="${S.selected === k ? 'active' : ''}">${esc(PARTS[k].nombre)}</button>`).join('')}</div></div>`;
  }
  if (m === 'interior') {
    let s = INTERIOR_STEPS[S.step];
    if (S.step === 3 && !B.controlSangre) s = { t: 'Retiro de la aguja', d: 'Al retirar la aguja no hay septum que contenga la sangre: sale libremente por el hub hasta conectar algo. Tampoco hay protector: la aguja queda expuesta.', porque: 'Compara con los modelos con control de sangre y seguridad pasiva: ese es el problema que esas tecnologías resuelven.' };
    h += `<div class="card step"><div class="eyebrow">Paso ${S.step + 1} de ${INTERIOR_STEPS.length}</div><h3>${esc(s.t)}</h3><p>${esc(s.d)}</p><p class="why"><b>Por qué importa:</b> ${esc(s.porque)}</p></div>`;
    if (S.step === 3 && !B.controlSangre) h += `<div class="card warn"><b>Este modelo no tiene control de sangre.</b> Al retirar la aguja la sangre sale por el hub: hay que comprimir la vena por sobre la punta del catéter y, como no hay protector, desechar de inmediato la aguja expuesta.</div>`;
    h += `<p class="hint">Vista en corte. Puedes girar y acercarte; toca una pieza para ver su porqué.</p>`;
  }
  if (m === 'calibre') {
    const mt = calibre.metrics();
    const pct = Math.round(mt.ratio * 100);
    const ok = mt.ratio <= 0.45;
    const g = GAUGES[S.gauge];
    const rel = (GAUGES[S.gauge].flujo / GAUGES[20].flujo);
    const D = calibre.vein.D;
    const svgR = 70, cr = svgR * Math.min(1, mt.ratio);
    h += `<div class="card"><div class="eyebrow">Relación catéter / vena</div>
      <div class="ratio">
        <svg viewBox="-80 -80 160 160" width="140" height="140"><circle r="${svgR + 6}" fill="#7a3346"/><circle r="${svgR}" fill="#7d0f1c"/><circle r="${cr}" fill="#f4f6fa" stroke="${g.color}" stroke-width="3"/></svg>
        <div><div class="big ${ok ? 'ok' : 'bad'}">${pct}%</div><small>${g.od.toFixed(1)} mm de catéter en una vena de ${D.toFixed(1)} mm</small>
        <p class="${ok ? 'ok' : 'bad'}">${ok ? '✓ Dentro de lo recomendado (≤ 45 %)' : '✗ Sobre 45 %: poca sangre circula alrededor del catéter'}</p></div>
      </div></div>`;
    h += `<div class="card"><div class="eyebrow">Ley de Poiseuille · Q = π·ΔP·r⁴ / (8·η·L)</div>
      <div class="bars">${Object.entries(GAUGES).map(([k, d]) => `<div class="bar ${+k === S.gauge ? 'cur' : ''}"><span style="width:${(d.flujo / 360) * 100}%;background:${d.color}"></span><em>${k}G · ${d.flujo} mL/min</em></div>`).join('')}</div>
      <p class="small">Flujos de referencia por gravedad publicados por fabricantes. ${S.gauge} G entrega ×${rel.toFixed(2)} lo de un 20 G. El producto y el largo del catéter cambian el valor exacto.</p></div>`;
    h += compareGaugeCard(mt);
    h += injectorCard();
    h += chainHTML([
      ['Física', 'El flujo depende del radio a la cuarta potencia: si el radio se reduce a la mitad, el flujo cae a 1/16. Un catéter más largo y un líquido más viscoso (sangre, coloides) reducen el flujo.'],
      ['Diseño', 'Para un mismo calibre externo, una pared más delgada (posible con PU) da un lumen mayor y más flujo. El largo varía según el calibre y el objetivo.'],
      ['Vaso', 'El catéter ocupa parte del lumen. La sangre que pasa ALREDEDOR diluye lo que se infunde y mantiene el flujo (menos estasis).'],
      ['Clínica', 'Usar el calibre más pequeño que cumpla con la terapia; elegir calibres grandes (14–18 G) para volumen y transfusión rápida; idealmente que el catéter ocupe ≤ 45 % de la vena (Sharp 2015; NIVAS 2024). La infusión periférica debería ser isotónica y de pH fisiológico: INS 2024 aclara que no hay un límite de pH u osmolaridad bien definido, así que se evitan los extremos y se privilegia la dilución.'],
    ]);
    h += `<p class="hint">Cambia el calibre arriba y el diámetro de la vena abajo. Observa cómo se diluye el infusato (azul) según la sangre que pasa alrededor.</p>`;
  }
  if (m === 'biomaterial') {
    const c = bio.contact();
    h += `<div class="card"><div class="eyebrow">Experimento</div><p>Dos catéteres del mismo calibre en una vena que se curva con el movimiento del brazo. Arriba poliuretano; abajo FEP. El rojo en la pared indica dónde el catéter presiona el endotelio.</p>
      <div class="meter"><span>Contacto PU</span><i style="--v:${Math.round(c.pu * 100)}%"></i></div>
      <div class="meter"><span>Contacto FEP</span><i style="--v:${Math.round(c.fep * 100)}%"></i></div></div>`;
    h += chainHTML([
      ['Molécula', 'Los segmentos blandos del PU ganan movilidad con el calor corporal y el agua absorbida; el FEP es una hélice de C–F rígida que no cambia a 37 °C.'],
      ['Propiedad', 'El PU se ablanda dentro de la vena (según los fabricantes, hasta ~70 % en algunos poliuretanos); el FEP conserva su rigidez.'],
      ['Diseño', 'Rígido para atravesar la piel, blando para quedarse. Sin necesidad de dos materiales.'],
      ['Vaso', 'Cada flexión del brazo hace que un catéter rígido "palanquee" contra la íntima: microtrauma endotelial → inflamación → flebitis mecánica → trombosis.'],
      ['Clínica', 'Menos flebitis mecánica y mayor permanencia con PU. Igual se debe evitar puncionar en zonas de flexión y estabilizar el catéter.'],
    ]);
    h += `<p class="hint">Mueve el control: <b>tiempo dentro de la vena</b> (20 °C → 37 °C e hidratación).</p>`;
  }
  if (m === 'molecular') {
    const M = MOLECULES[S.molTab];
    h += `<div class="tabs">${Object.entries(MOLECULES).map(([k, v]) => `<button data-t="${k}" class="${k === S.molTab ? 'active' : ''}">${esc(v.corto)}</button>`).join('')}</div>`;
    h += `<div class="card step mol-why"><div class="eyebrow">Por qué mirar esto · ${esc(M.nombre)}</div><h3>${esc(M.pregunta)}</h3><p>${esc(M.respuesta)}</p><p class="small"><b>Dónde está:</b> ${esc(M.donde)}</p>${molLocSVG()}</div>`;
    h += chainHTML(M.cadena, 'De la molécula a la clínica');
    h += legendFor(S.molTab);
    h += `<p class="small muted">Modelo ilustrativo: posiciones esquemáticas y escala exagerada.</p>`;
  }
  if (m === 'complicaciones') {
    const c = COMPLICATIONS.find(x => x.id === S.comp);
    const extra = c.vip ? scaleHTML('Escala VIP (Jackson 1998)', VIP, clinic.st.vip, VIP_NOTE) : '';
    const ratio = Math.round(GAUGES[S.gauge].od / 4 * 100);
    h += `<p class="note">En la escena: vena de 4 mm y catéter ${S.gauge} G (${GAUGES[S.gauge].od} mm), que ocupa ${ratio} % del diámetro. Cambia el calibre arriba para comparar.</p>`;
    h += compPanelHTML(COMPLICATIONS, S.comp, extra, 'Fuente: INS Infusion Therapy Standards of Practice, 9.ª ed. (2024). Entre paréntesis, el nivel de evidencia que asigna INS (I = más alto, V = opinión de expertos).');
  }
  if (m === 'error') h += errorPanelHTML(ERRORS, S.step, S.errAns, S.errFix);
  if (m === 'practica' && prac) h += prac.panelHTML();
  if (m === 'viaje') h += journeyPanelHTML(jui.J, { note: `Catéter ${S.gauge} G (${GAUGES[S.gauge].od} mm) en una vena de ${(1.6 * 2 * 1.19).toFixed(1).replace('.', ',')} mm con ligadura, a 4 mm de profundidad: las mismas medidas de la escena de inserción. Los glóbulos rojos están aumentados unas 30 veces y la sangre se dibuja transparente para poder ver; en la realidad es opaca.` });
  if (m === 'tecnica') {
    if (!proc || procLoading) h += `<div class="card"><p>Preparando la escena clínica…</p></div>`;
    else {
      const s = TSTEPS()[S.step];
      h += `<div class="card step"><div class="eyebrow">Técnica · paso ${S.step + 1} de ${TSTEPS().length}</div><h3>${esc(s.t)}</h3><p>${esc(s.d)}</p><p class="why"><b>Por qué:</b> ${esc(s.porque)}</p></div>`;
      h += `<div class="card note">Escena 1:1 con catéter ${S.gauge} G. Arrastra para girar la cámara. ${s.inset != null ? 'La ventana superior muestra lo mismo por dentro del brazo.' : ''}</div>`;
    }
  }
  if (m === 'insercion') {
    const s = INSERTION_STEPS[S.step];
    h += `<div class="card step"><div class="eyebrow">Paso ${S.step + 1} de ${INSERTION_STEPS.length}</div><h3>${esc(s.t)}</h3><p>${esc(s.d)}</p><p class="why"><b>Por qué:</b> ${esc(s.porque)}</p></div>`;
    if (S.step === 0) {
      const ratio = GAUGES[S.gauge].od / (ins.R0 * 2.38);
      h += `<div class="card"><div class="eyebrow">En esta simulación</div><p>Vena de ${(ins.R0 * 2).toFixed(1)} mm (${(ins.R0 * 2.38).toFixed(1)} mm con ligadura) a ~${Math.abs(C).toFixed(0)} mm de profundidad. Con ${S.gauge} G, la relación catéter/vena es ${Math.round(ratio * 100)} % con ligadura.</p></div>`;
    }
    if (S.step === 6 && !BRANDS[S.brand].controlSangre) h += `<div class="card warn">Modelo sin control de sangre: comprimir la vena por sobre la punta del catéter al retirar la aguja.</div>`;
    h += `<div class="card note"><b>INS 2024:</b> máximo 2 intentos por profesional y 4 en total; ante acceso venoso difícil, ecografía o derivar al equipo de accesos vasculares.</div>`;
  }
  $('#panelBody').innerHTML = h;
  $('#panelFoot').innerHTML = `<a href="${esc(B.source)}" target="_blank" rel="noopener">Fuente: ${esc(B.sourceLabel)} ↗</a>${(m === 'complicaciones' || m === 'error') ? ` · <a href="${INS_URL}" target="_blank" rel="noopener">INS 2024 ↗</a>` : ''}<details class="note"><summary>Nota docente y verificación</summary><details class="note"><summary>Nota docente</summary><p>${esc(DISCLAIMER)}</p></details>${verifHTML()}</details>${linkButtonHTML()}`;
  bindLinkButton(); syncRoute();
  if (m === 'complicaciones') bindCompPanel(id => { S.comp = id; clinic.set({ kind: id, t: 0.4 }); renderPanel(); renderSlider(); renderTags(); });
  if (m === 'error') bindErrorPanel({
    onAnswer: k => { S.errAns = k; renderPanel(); },
    onFix: () => { S.errFix = !S.errFix; clinic.set(S.errFix ? ERRORS[S.step].correcto : ERRORS[S.step].escena); renderPanel(); renderTags(); },
    onRetry: () => { S.errAns = null; S.errFix = false; clinic.set(ERRORS[S.step].escena); renderPanel(); renderTags(); },
  });
  if (m === 'viaje') bindJourneyPanel(jui.J);
  document.querySelectorAll('#panelBody .plist button').forEach(b => b.onclick = () => selectPart(b.dataset.p));
  if (S.mode === 'exterior') bindAR(() => device.outer, 'VVP-' + S.brand + '-' + S.gauge + 'G');
  document.querySelectorAll('#panelBody [data-cmp] button').forEach(b => b.onclick = () => { const k = b.closest('[data-cmp]').dataset.cmp; const v = b.dataset.v; setCompare(k, v === '' ? null : k === 'cmpG' ? +v : v); });
  document.querySelectorAll('#panelBody .tabs button').forEach(b => b.onclick = () => {
    const wasBlood = S.molTab === 'sangre';
    S.molTab = b.dataset.t; mol.build(S.molTab); renderPanel(); renderSlider(); renderTags();
    if (S.molTab === 'sangre') flyTo([0, 26, 50], [0, 3, 0]); else if (wasBlood) flyTo(mol.camera.pos, mol.camera.target);
  });
}

function legendFor(kind) {
  const items = {
    pu: [['#6b7280', 'C'], ['#ef4444', 'O'], ['#3b82f6', 'N'], ['#f1f5f9', 'H'], ['#7dd3fc', '··· puente de H'], ['#ef4444', 'H₂O (37 °C)']],
    fep: [['#6b7280', 'C'], ['#7ee2a8', 'F']],
    steel: [['#9ca3af', 'Fe'], ['#5fa58c', 'Cr'], ['#d8d4c8', 'Ni'], ['#ef4444', 'O (capa Cr₂O₃)']],
    pdms: [['#e0b03a', 'Si'], ['#ef4444', 'O'], ['#6b7280', 'C (metilo)'], ['#f1f5f9', 'H']],
    sangre: [['#60a5fa', 'Albúmina'], ['#facc15', 'Fibrinógeno'], ['#c084fc', 'Plaqueta'], ['#fef3c7', 'Fibrina'], ['#b3121f', 'Eritrocito']],
  }[kind];
  return `<div class="legend">${items.map(([c, t]) => `<span><i style="background:${c}"></i>${esc(t)}</span>`).join('')}</div>`;
}

function renderTimeline() {
  const tl = $('#timeline');
  const steps = S.mode === 'interior' ? INTERIOR_STEPS : S.mode === 'insercion' ? INSERTION_STEPS : S.mode === 'error' ? ERRORS : S.mode === 'tecnica' ? TSTEPS() : null;
  tl.hidden = !steps;
  if (!steps) return;
  tl.querySelector('.steps').innerHTML = steps.map((s, i) => `<button class="${i === S.step ? 'active' : i < S.step ? 'done' : ''}" data-i="${i}" title="${esc(s.t)}"><span>${i + 1}</span><em>${esc(s.t)}</em></button>`).join('');
  tl.querySelectorAll('.steps button').forEach(b => b.onclick = () => { S.playing = false; goStep(+b.dataset.i); });
  $('#play').textContent = S.playing ? '❚❚' : '▶';
  $('#play').title = S.playing ? 'Pausar' : 'Reproducir el recorrido';
}
$('#prev').onclick = () => { S.playing = false; goStep(S.step - 1); };
$('#next').onclick = () => { S.playing = false; goStep(S.step + 1); };
$('#play').onclick = () => {
  S.playing = !S.playing;
  const n = (S.mode === 'interior' ? INTERIOR_STEPS : S.mode === 'tecnica' ? TSTEPS() : INSERTION_STEPS).length;
  pro.setPlaying(S.playing);
  if (S.playing) goStep(S.step >= n - 1 ? 0 : S.step + 1); else renderTimeline();
};

function renderSlider() {
  const box = $('#slider'), inp = $('#sliderInput'), lab = $('#sliderLabel'), val = $('#sliderVal');
  let cfg = null;
  if (S.mode === 'calibre') cfg = { label: 'Diámetro de la vena', min: 1.6, max: 8, step: 0.1, v: calibre.vein.D, fmt: v => `${(+v).toFixed(1)} mm`, set: v => { calibre.vein.D = +v; renderPanel(); } };
  if (S.mode === 'biomaterial') cfg = { label: 'Tiempo dentro de la vena', min: 0, max: 1, step: 0.01, v: bio.state.t, fmt: v => `${Math.round(v * 30)} min · ${(20 + 17 * Math.min(1, v * 1.6)).toFixed(0)} °C`, set: v => { bio.state.t = +v; } };
  if (S.mode === 'molecular' && S.molTab !== 'sangre') cfg = { label: 'Temperatura', min: 20, max: 37, step: 0.5, v: mol.state.T, fmt: v => `${(+v).toFixed(1)} °C ${+v >= 36 ? '(cuerpo)' : +v <= 22 ? '(ambiente)' : ''}`, set: v => { mol.state.T = +v; } };
  if (S.mode === 'molecular' && S.molTab === 'sangre') cfg = { label: 'Tiempo de contacto con la sangre', min: 0, max: 1, step: 0.005, v: mol.state.t, fmt: v => v < 0.2 ? 'segundos: llega la albúmina' : v < 0.45 ? 'minutos: el fibrinógeno la desplaza (Vroman)' : v < 0.7 ? 'minutos–horas: las plaquetas se adhieren y activan' : 'horas: vaina de fibrina', set: v => { mol.state.t = +v; } };
  if (S.mode === 'complicaciones') {
    const c = COMPLICATIONS.find(x => x.id === S.comp);
    cfg = { label: 'Evolución en el tiempo (' + c.tl.toLowerCase() + ')', min: 0, max: 1, step: 0.01, v: clinic.st.t, fmt: v => c.vip ? 'VIP ' + Math.min(5, Math.floor(v * 6)) : Math.round(v * 100) + ' %', set: v => { const o = clinic.st.vip; clinic.st.t = +v; clinic.update(0, 0); if (c.vip && clinic.st.vip !== o) { renderPanel(); document.querySelector('#panelBody .vip li.on')?.scrollIntoView({ block: 'nearest' }); } } };
  }
  box.hidden = !cfg;
  if (!cfg) return;
  lab.textContent = cfg.label; inp.min = cfg.min; inp.max = cfg.max; inp.step = cfg.step; inp.value = cfg.v; val.textContent = cfg.fmt(cfg.v);
  inp.oninput = () => { cfg.set(inp.value); val.textContent = cfg.fmt(inp.value); };
}

// despiece: control de explosión animado
let explodeTarget = 0;

// ---------------------------------------------------------------------------
// Bucle principal
// ---------------------------------------------------------------------------
const timer = new THREE.Timer();
let bioPanelT = 0, clinicTagT = 0;
let lastSize = '';
function resize() {
  const w = canvas.clientWidth, h = canvas.clientHeight;
  const sig = viewLayout(w, h).sig;
  if (sig === lastSize) return; lastSize = sig;
  renderer.setSize(w, h, false);
  fitCamera(camera, w, h);
  if (device && !S.selected && !S.cmp) { if (S.mode === 'exterior') frameExterior(0.5); if (S.mode === 'despiece') frameDespiece(0.5); }
}
const _iv = { pos: new THREE.Vector3(), tgt: new THREE.Vector3() };
function insetView(k, dt) {
  const to = insStateAt(k);
  const a = Math.min(1, dt * 2.2);
  for (const key in to) { if (key === 'cam' || key === 'tgt') continue; const c = ins.st[key] ?? to[key]; ins.st[key] = c + (to[key] - c) * a; }
  if (k >= 4) ins.st.flash = Math.min(1, (ins.st.flash || 0) + dt);
  _iv.pos.lerp(new THREE.Vector3(...to.cam), _iv.init ? a : 1); _iv.tgt.lerp(new THREE.Vector3(...to.tgt), _iv.init ? a : 1); _iv.init = true;
  return { scene, pos: _iv.pos, tgt: _iv.tgt, fov: 35 };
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
  tickStep(dtReal);
  if (S.mode === 'despiece' && device) {
    explodeTarget = 1;
    device.state.explode += (explodeTarget - device.state.explode) * Math.min(1, dtReal * 2.5);
  }
  if (showcase.visible && device) {
    if (S.mode === 'exterior' && !S.selected) showcase.rotation.y = Math.sin(t * 0.25) * 0.25; else showcase.rotation.y *= 0.95;
    device.apply(dt, t);
  }
  if (calibre.group.visible) calibre.update(dt, t);
  if (calibreB.group.visible) { calibreB.vein.D = calibre.vein.D; calibreB.update(dt, t); }
  if (deviceB && showcase.visible) deviceB.apply(dt, t);
  if (bio.group.visible) { bio.update(dt, t); bioPanelT += dt; if (bioPanelT > 0.4) { bioPanelT = 0; const c = bio.contact(); const ms = document.querySelectorAll('#panelBody .meter i'); if (ms[0]) { ms[0].style.setProperty('--v', Math.round(c.pu * 100) + '%'); ms[1].style.setProperty('--v', Math.round(c.fep * 100) + '%'); } } }
  if (mol.group.visible) { mol.update(dt, t); mol.group.rotation.y = Math.sin(t * 0.15) * 0.35; }
  if (S.mode === 'practica' && prac) {
    prac.update(dtReal);
    if (!fly) { const d = prac.focus().sub(controls.target).multiplyScalar(Math.min(1, dtReal * 2)); controls.target.add(d); camera.position.add(d); }
  }
  if (ins.group.visible) ins.update(dt, t);
  if (clinic.group.visible) { if (S.mode === 'complicaciones') clinic.st.ratio = GAUGES[S.gauge].od / 4; clinic.update(dt, t); clinicTagT += dt; if (clinicTagT > 0.3) { clinicTagT = 0; refreshClinicTags(); } }
  if (xr.active) { xr.render(renderer, dtReal, t); requestAnimationFrame(loop); return; }
  if (jui.active) { jui.frame(renderer, dtReal, t); requestAnimationFrame(loop); return; }
  if (pro.active) { pro.render(renderer, dtReal, t, insetView); requestAnimationFrame(loop); return; }
  controls.update();
  renderer.render(scene, camera);
  updateTags();
  requestAnimationFrame(loop);
}


// ---------------------------------------------------------------------------
// Enlaces directos (#vvp-modo-paso-marca-calibre)
// ---------------------------------------------------------------------------
let routeReady = false;
function syncRoute() {
  if (!routeReady) return;
  const stepish = S.mode === 'molecular' ? S.molTab : S.mode === 'complicaciones' ? S.comp : isStepMode(S.mode) ? S.step + 1 : 0;
  writeRoute(['vvp', S.mode, stepish, S.brand, S.gauge]);
}
function applyRoute(r) {
  let dev = false;
  if (r.brand && BRANDS[r.brand] && r.brand !== S.brand) { S.brand = r.brand; dev = true; }
  const cal = BRANDS[S.brand].calibres;
  if (r.size && cal.includes(+r.size) && +r.size !== S.gauge) { S.gauge = +r.size; dev = true; }
  if (!cal.includes(S.gauge)) { S.gauge = cal[0]; dev = true; }
  if (dev) { S.selected = null; rebuildDevice(); renderTop(); }
  if (r.mode && MODES.some(m => m.id === r.mode) && r.mode !== S.mode) enterMode(r.mode);
  if (S.mode === 'molecular' && r.step && MOLECULES[r.step] && r.step !== S.molTab) {
    S.molTab = r.step; mol.build(S.molTab); if (S.molTab === 'sangre') flyTo([0, 26, 50], [0, 3, 0]);
  } else if (S.mode === 'complicaciones' && r.step && COMPLICATIONS.some(c => c.id === r.step) && r.step !== S.comp) { S.comp = r.step; clinic.set({ kind: S.comp, t: 0.4 }); }
  else if (S.mode === 'tecnica' && /^[1-9]\d*$/.test(r.step || '')) { if (proc && pro.active) goStep(+r.step - 1, true); else startProcedure(+r.step - 1); }
  else if ((S.mode === 'interior' || S.mode === 'insercion' || S.mode === 'error') && /^[1-9]\d*$/.test(r.step || '')) goStep(+r.step - 1, true);
  renderNav(); renderPanel(); renderTimeline(); renderSlider(); renderTags();
}

// ---------------------------------------------------------------------------
// Inicio
// ---------------------------------------------------------------------------
rebuildDevice();
renderTop(); renderNav(); renderPanel(); renderTimeline(); renderSlider(); renderTags();
applyModeState();
if (fly) { camera.position.copy(fly.p1); controls.target.copy(fly.t1); fly = null; }
applyRoute(readRoute('vvp'));
routeReady = true; syncRoute();
if (fly) { camera.position.copy(fly.p1); controls.target.copy(fly.t1); fly = null; }
$('#panelToggle').onclick = () => document.body.classList.toggle('panel-collapsed');
window.__atlas = { xr, pro, S, setMode, goStep, route: () => applyRoute(readRoute("vvp")), ins, device: () => device, prac: () => prac, camera, controls, showcase };
requestAnimationFrame(ts => { $('#loading').classList.add('done'); loop(ts); });
