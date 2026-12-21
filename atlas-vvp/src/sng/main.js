import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { BRANDS, FR, frMM, PARTS, MODES, INTERIOR, INSERTION_STEPS, METHODS, MOLECULE_TABS, DISCLAIMER, SRC } from './data.js';
import { COMPLICATIONS, ERRORS } from './clinic-data.js';
import { buildTube } from './device.js';
import { createAnatomyScene, createInteriorScene } from './scenes.js';
import { createMoleculeScene as vvpMolecules } from '../vvp/scenes.js';
import { createMoleculeScene as foleyMolecules } from '../foley/scenes.js';
import { MATERIALS, LEGENDS } from '../materiales/data.js';
import { compPanelHTML, bindCompPanel, errorPanelHTML, bindErrorPanel } from '../clinic-ui.js';
import { readRoute, writeRoute, linkButtonHTML, bindLinkButton, verifHTML } from '../route.js';
import { createPracticeUI } from '../shared/practice-ui.js';
import { createSngPractice } from './practice.js';
import { createJourneyUI } from '../shared/journey-ui.js';
import { journeyPanelHTML, bindJourneyPanel } from '../shared/journey-panel.js';
import { fitCamera, viewLayout } from '../shared/layout.js';
import { sngJourney } from './journey.js';
import { arCardHTML, bindAR } from '../shared/ar.js';
import { createProcedureView } from '../shared/procedure.js';
import { buildSngProcedure } from './procedure.js';
import { stackPair, frame, labelAbove, compareCardHTML, bindCompare } from '../shared/compare.js';

const $ = s => document.querySelector(s);
const ease = t => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const cm = mm => Math.round(mm / 10);

// ---------------------------------------------------------------------------
// Motor
// ---------------------------------------------------------------------------
const canvas = $('#scene');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.05;
const scene = new THREE.Scene();
scene.background = new THREE.Color(0x0a1020);
const pmrem = new THREE.PMREMGenerator(renderer);
scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
const camera = new THREE.PerspectiveCamera(35, 1, 0.5, 6000);
const controls = new OrbitControls(camera, canvas);
controls.enableDamping = true; controls.dampingFactor = 0.08;
scene.add(new THREE.HemisphereLight(0xdfe8ff, 0x1a1420, 0.8));
const key = new THREE.DirectionalLight(0xffffff, 1.6); key.position.set(30, 60, 50); scene.add(key);
const rim = new THREE.DirectionalLight(0x7fd8ff, 0.8); rim.position.set(-50, 10, -40); scene.add(rim);

// ---------------------------------------------------------------------------
// Estado y escenas
// ---------------------------------------------------------------------------
const S = { brand: 'descompresion', fr: 16, mode: 'exterior', selected: null, step: 0, playing: false, molTab: 'pvc', comp: 'aerea', errAns: null, errFix: false, cs: null, vMethod: 'ph', vTip: 'stomach', cmp: null };
const canvasJ = document.querySelector('#scene');
const jui = createJourneyUI({ canvas: canvasJ });
const pui = createPracticeUI();
let prac = null;
function startJourney() { const B = BRANDS[S.brand]; jui.start(sngJourney({ route: S.jRoute || 'eso', fr: S.fr, color: B.material === 'pu' ? 0xf6f1e4 : 0xf3f6f8, clear: B.material !== 'pu' }), { title: 'Viaje en la punta de la sonda', mapLabel: S.jRoute === 'air' ? 'Ruta de error' : 'Narina → estómago', fmt: s => `${(Math.max(0, s - 35) / 10).toFixed(1).replace('.', ',')} cm desde la narina`, onZone: () => renderPanel() }); }
const showcase = new THREE.Group(); scene.add(showcase);
const pro = createProcedureView({ canvas });
let proc = null, procKey = '';
const TSTEPS = () => proc?.steps || [];
let procReq = 0;
async function startProcedure(step = 0) {
  const my = ++procReq;
  const k = S.brand + '|' + S.fr;
  if (!proc || procKey !== k) { proc = await buildSngProcedure({ fr: S.fr, tipo: B().tipo }); procKey = k; }
  if (my !== procReq) return;
  if (S.mode !== 'tecnica') return;
  pro.start(proc, { step, onDone: () => { if (S.playing) setTimeout(() => { if (!S.playing || S.mode !== 'tecnica') return; if (S.step < TSTEPS().length - 1) goStep(S.step + 1); else { S.playing = false; pro.setPlaying(false); renderTimeline(); } }, 1200); } });
  S.step = step; pro.setPlaying(S.playing);
  renderTimeline(); renderPanel();
}
let device = null, deviceB = null, cmpKey = '';
const nearFr = (Bb, f) => Bb.calibres.reduce((a, c) => Math.abs(c - f) < Math.abs(a - f) ? c : a, Bb.calibres[0]);
function layoutCompare() {
  if (!device) return;
  const key = [S.mode === 'exterior' && S.cmp, device.root.uuid].join('|'); if (key === cmpKey) return; cmpKey = key;
  if (deviceB) { showcase.remove(deviceB.root); deviceB = null; }
  device.root.position.set(0, 0, 0);
  if (S.mode !== 'exterior' || !S.cmp) return;
  deviceB = buildTube(S.cmp, nearFr(BRANDS[S.cmp], S.fr));
  showcase.add(deviceB.root); stackPair(device.root, deviceB.root, 1.3, 10);
}
function setCompare(v) {
  S.cmp = v; layoutCompare();
  if (S.cmp) { controls.maxDistance = 2500; const f = frame(showcase, 2.0, 2.1, 30); flyTo(f[0], f[1], 0.9); } else flyTo(...CAM.exterior, 0.9);
  renderPanel(); renderTags();
}
const an = createAnatomyScene(); scene.add(an.group);
const inter = createInteriorScene(); scene.add(inter.group);
const mols = { vvp: vvpMolecules(), foley: foleyMolecules() };
for (const m of Object.values(mols)) scene.add(m.group);
const MAT_ID = { pvc: 'pvc', pu: 'pu', pdms: 'silicona' };
const molMat = () => MATERIALS.find(m => m.id === MAT_ID[S.molTab]);
const molScene = () => mols[MOLECULE_TABS[S.molTab].src];
const B = () => BRANDS[S.brand];

function rebuildDevice() {
  if (device) showcase.remove(device.root);
  device = buildTube(S.brand, S.fr);
  showcase.add(device.root);
  if (S.cmp === S.brand) S.cmp = null;
  layoutCompare();
  an.st.fr = S.fr;
  highlightCache.clear();
}

let fly = null;
function flyTo(pos, target, dur = 1.4) {
  fly = { p0: camera.position.clone(), t0: controls.target.clone(), p1: new THREE.Vector3(...pos), t1: new THREE.Vector3(...target), t: 0, dur };
}
const CAM = {
  overview: [[30, -175, 1320], [20, -185, 0]],
  head: [[95, -30, 430], [40, -40, 0]],
  neck: [[50, -110, 700], [20, -130, 0]],
  nose: [[150, -25, 400], [85, -25, 0]],
  chest: [[40, -230, 900], [20, -250, 0]],
  flat: [[10, -200, 1450], [10, -230, 0]],
  exterior: [[-30, 60, 450], [-30, 0, 0]],
};

// ---------------------------------------------------------------------------
// Anatomía: estado base y escenas clínicas
// ---------------------------------------------------------------------------
const L = an.lens;
const BASE = () => ({ route: 'eso', d: L.eso, fr: S.fr, ext: 1, nex: 0, lube: 0, swallow: 0, xray: 0, whoosh: 0, angle: 90, reflux: 0, nose: 0, ptx: 0, secure: 1, tube: 1 });
// longitud con la punta en el esófago medio
const D_ESO = (() => { for (let s = L.eso; s > 0; s -= 5) if (an.regionAt('eso', s) === 'esófago') return s - 60; return L.eso * 0.6; })();

function anatomyFor(o) {
  const k = o.kind, t = o.t ?? 0.6, st = BASE();
  if (k === 'aerea') { st.route = 'air'; st.d = L.air * Math.min(1, 0.8 + 0.5 * t); st.ptx = t > 0.6 ? (t - 0.6) / 0.4 : 0; }
  if (k === 'nariz') st.nose = t;
  if (k === 'aspiracion') { st.angle = o.fixed ? 40 : Math.round(60 * (1 - t)); st.reflux = st.angle < 30 ? (30 - st.angle) / 30 : 0; }
  if (k === 'desplaza') { if (t > 0.5) { st.route = 'coil'; st.d = L.coil; } }
  st.whoosh = o.whoosh ? 1 : 0; st.xray = o.xray ? 1 : 0;
  return st;
}
function camFor(k) {
  return { aerea: CAM.chest, nariz: CAM.nose, aspiracion: CAM.flat, desplaza: CAM.neck }[k] || CAM.overview;
}
function clinicSet(o, noFly = false) {
  S.cs = { ...o };
  if (o.kind === 'oclusion') {
    if (inter.st.kind !== 'feed') inter.build('feed');
    Object.assign(inter.st, { stylet: o.stylet ? 1 : 0, flow: 1, clog: o.t ?? 0.6 });
    if (!noFly) flyTo(inter.camera.pos, inter.camera.target);
  } else {
    Object.assign(an.st, anatomyFor(o));
    if (!noFly) { const c = camFor(o.kind); flyTo(c[0], c[1]); }
  }
  applyVisibility();
}
function phResult(o) {
  if (!o?.ph) return '';
  const reg = an.regionAt(an.st.route, an.st.d);
  const val = typeof o.ph === 'number' ? o.ph : reg === 'estómago' ? null : 7;
  const ok = val !== null && val <= 5.5 || (val === null);
  const txt = val === null ? 'pH 1–5,5: en rango' : `pH ${String(val).replace('.', ',')}: fuera del rango 1–5,5`;
  return `<div class="card ${ok ? 'part' : 'warn'}"><div class="eyebrow">Tira de pH</div><div class="phstrip"><i style="--p:${((val ?? 3.5) - 1) / 13 * 100}%"></i></div><p><b>${esc(txt)}</b>${ok ? '' : ' → no usar la sonda y pedir radiografía.'}</p></div>`;
}

// verificación
const TIPS = { stomach: 'Estómago', eso: 'Esófago', air: 'Bronquio' };
function verifState() {
  const st = BASE();
  if (S.vTip === 'air') { st.route = 'air'; st.d = L.air; }
  if (S.vTip === 'eso') st.d = D_ESO;
  st.whoosh = S.vMethod === 'whoosh' ? 1 : 0;
  st.xray = S.vMethod === 'rx' ? 1 : 0;
  return st;
}
function verifResult() {
  const tip = S.vTip, m = S.vMethod, reg = an.regionAt(verifState().route, verifState().d);
  const R = {
    ph: tip === 'stomach' ? ['ok', 'Aspirado con pH en rango (1–5,5). Se puede usar la sonda.'] : ['bad', 'pH sobre 5,5 o no sale aspirado. No usar: pedir radiografía.'],
    rx: [tip === 'stomach' ? 'ok' : 'bad', `La radiografía muestra la punta en: ${reg}.${tip === 'stomach' ? ' Se puede usar.' : ' No usar: reposicionar.'}`],
    whoosh: ['warn', 'Se escucha el aire en el epigastrio. Prueba las tres posiciones: el resultado es el mismo. Por eso no sirve.'],
    litmus: ['warn', 'El papel cambia de color, pero no entrega el valor de pH. No permite saber si está en 1–5,5.'],
    bubble: ['warn', 'Pueden aparecer burbujas o no, desde cualquiera de las tres posiciones. No indica dónde está la punta.'],
    distress: ['warn', tip === 'air' ? 'Paciente con compromiso de conciencia: sin tos ni distrés, aunque la punta está en el bronquio.' : 'El paciente está tranquilo. Eso no dice dónde está la punta.'],
    look: ['warn', 'El aspirado puede verse parecido desde el estómago o la vía aérea.'],
    mark: ['warn', 'La marca en la narina es la misma en las tres posiciones.'],
  }[m];
  return R;
}

// ---------------------------------------------------------------------------
// Pasos
// ---------------------------------------------------------------------------
const interiorSteps = () => INTERIOR[B().tipo];
function insStates() {
  const nexL = an.nexLength();
  return [
    { ...BASE(), d: 0, tube: 0, ext: 0, secure: 0, cam: CAM.head },
    { nex: 1, cam: CAM.overview },
    { nex: 0, cam: CAM.head },
    { lube: 1, d: 3, tube: 1, cam: CAM.nose },
    { lube: 0, d: 95, ext: 1, cam: CAM.head },
    { swallow: 1, d: L.eso, cam: CAM.overview, _nex: nexL },
    { swallow: 0, route: 'coil', d: L.coil, cam: CAM.neck },
    { route: 'eso', d: L.eso, secure: 1, cam: CAM.head },
    { xray: 1, cam: CAM.overview },
  ];
}
function insStateAt(i) { const o = {}; const s = insStates(); for (let k = 0; k <= i; k++) Object.assign(o, s[k]); return o; }

let stepAnim = null;
function goStep(i, instant = false) {
  if (S.mode === 'error') {
    S.step = Math.max(0, Math.min(ERRORS.length - 1, i)); S.errAns = null; S.errFix = false; S.playing = false;
    clinicSet(ERRORS[S.step].escena);
    renderTimeline(); renderPanel(); renderTags(); return;
  }
  if (S.mode === 'tecnica') {
    if (!pro.active) { startProcedure(i); return; }
    S.step = Math.max(0, Math.min(TSTEPS().length - 1, i));
    pro.go(S.step, instant); pro.setPlaying(S.playing);
    renderTimeline(); renderPanel(); syncRoute(); return;
  }
  const steps = S.mode === 'interior' ? interiorSteps() : INSERTION_STEPS;
  i = Math.max(0, Math.min(steps.length - 1, i));
  S.step = i;
  if (S.mode === 'interior') {
    stepAnim = { tgt: inter.st, from: { ...inter.st }, to: steps[i].st, t: instant ? 1 : 0, dur: 1.4 };
  } else {
    const to = insStateAt(i);
    if (to.route !== an.st.route) { an.st.route = to.route; an.st.d = Math.min(an.st.d, L[to.route]); }
    stepAnim = { tgt: an.st, from: { ...an.st }, to, t: instant ? 1 : 0, dur: [1, 1.4, 1, 1.2, 2.4, 3.6, 2.4, 2.4, 1.4][i] };
    flyTo(to.cam[0], to.cam[1], instant ? 0.01 : 1.6);
  }
  renderTimeline(); renderPanel(); renderTags();
}
function tickStep(dt) {
  if (!stepAnim) return;
  stepAnim.t = Math.min(1, stepAnim.t + dt / stepAnim.dur);
  const e = ease(stepAnim.t);
  for (const k in stepAnim.to) {
    const v = stepAnim.to[k];
    if (typeof v !== 'number' || k.startsWith('_')) { if (typeof v === 'string') stepAnim.tgt[k] = v; continue; }
    const a = stepAnim.from[k] ?? v;
    stepAnim.tgt[k] = a + (v - a) * e;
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
function applyVisibility() {
  const m = S.mode, cl = m === 'complicaciones' || m === 'error';
  const occl = cl && S.cs?.kind === 'oclusion';
  showcase.visible = m === 'exterior';
  layoutCompare();
  inter.group.visible = m === 'interior' || occl;
  an.group.visible = m === 'insercion' || m === 'tecnica' || m === 'verificacion' || m === 'practica' || (cl && !occl);
  mols.vvp.group.visible = m === 'molecular' && MOLECULE_TABS[S.molTab].src === 'vvp';
  mols.foley.group.visible = m === 'molecular' && MOLECULE_TABS[S.molTab].src === 'foley';
  scene.background.set(m === 'molecular' ? 0x070b18 : an.group.visible ? 0x0c1220 : 0x0a1020);
}
function enterMode(id) {
  S.mode = id; S.step = 0; S.selected = null; clearHighlight(); stepAnim = null;
  if (id !== 'viaje' && jui.active) jui.stop();
  if (id !== 'practica' && pui.active) prac?.stop();
  if (id !== 'tecnica' && pro.active) pro.stop();
  controls.minDistance = 2; controls.maxDistance = 2500;
  if (id === 'exterior') flyTo(...CAM.exterior);
  if (id === 'interior') { inter.build(B().tipo); Object.assign(inter.st, interiorSteps()[0].st); flyTo(inter.camera.pos, inter.camera.target); }
  if (id === 'molecular') { molScene().build(molMat().kind); flyTo(molScene().camera.pos, molScene().camera.target); }
  if (id === 'insercion') { Object.assign(an.st, insStateAt(0)); goStep(0, true); }
  if (id === 'verificacion') { Object.assign(an.st, verifState()); flyTo(...CAM.overview); }
  if (id === 'tecnica') { Object.assign(an.st, insStateAt(0)); startProcedure(0); }
  if (id === 'complicaciones') clinicSet({ kind: S.comp, t: 0.7 });
  if (id === 'error') goStep(0, true);
  applyVisibility();
  if (fly) { camera.position.copy(fly.p1); controls.target.copy(fly.t1); fly = null; }
  if (id === 'viaje') startJourney();
  if (id === 'practica') { prac = prac || createSngPractice({ an, ui: pui, L, onChange: () => renderPanel() }); prac.start(); controls.minDistance = 60; flyTo(...CAM.neck, 0.01); }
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
  setTimeout(() => { enterMode(id); setTimeout(() => { ov.classList.remove('show'); transitioning = false; }, 350); }, 650);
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
      o.material = hm; highlighted.push(o);
    }
  });
}
function selectPart(k) { S.selected = PARTS[k] ? k : null; highlight(S.selected); renderPanel(); renderTags(); }
let down = null;
canvas.addEventListener('pointerdown', e => { down = [e.clientX, e.clientY]; });
canvas.addEventListener('pointerup', e => {
  if (!down || Math.hypot(e.clientX - down[0], e.clientY - down[1]) > 5 || !showcase.visible) return;
  const r = canvas.getBoundingClientRect();
  raycaster.setFromCamera(new THREE.Vector2(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1), camera);
  const hits = raycaster.intersectObject(device.root, true).filter(h => h.object.userData.part);
  selectPart(hits.length ? hits[0].object.userData.part : null);
});

// ---------------------------------------------------------------------------
// Pines y etiquetas
// ---------------------------------------------------------------------------
const tagsEl = $('#tags');
let tags = [];
function sceneLabels() {
  if (S.mode === 'tecnica') return [];
  if (an.group.visible) { an.group.updateMatrixWorld(true); return an.labels(); }
  if (inter.group.visible) return inter.labels();
  return [];
}
function renderTags() {
  tagsEl.innerHTML = ''; tags = [];
  if (S.mode === 'exterior' && deviceB) {
    for (const [d, k] of [[device, S.brand], [deviceB, S.cmp]]) { const t = labelAbove(d.root, `<b>${esc(BRANDS[k].corto)}</b><small>${d === device ? S.fr : nearFr(BRANDS[k], S.fr)} Fr · ${BRANDS[k].material === 'pu' ? 'poliuretano' : 'PVC'}</small>`); tagsEl.appendChild(t.el); tags.push(t); }
  } else if (S.mode === 'exterior' && device) {
    let n = 1;
    for (const k of ['tip', 'eyes', 'xray', 'marks', 'vent', 'connector', 'stylet']) {
      const a = device.anchors[k]; if (!a) continue;
      const el = document.createElement('button');
      el.className = 'pin' + (S.selected === k ? ' active' : '');
      el.innerHTML = `<span class="n">${n++}</span><span class="l">${esc(PARTS[k].nombre)}</span>`;
      el.onclick = () => selectPart(k);
      tagsEl.appendChild(el); tags.push({ el, obj: a[0], off: a[1] });
    }
  }
  for (const [name, w] of sceneLabels()) {
    const el = document.createElement('div'); el.className = 'lane-tag anat';
    el.innerHTML = `<b>${esc(name)}</b>`;
    tagsEl.appendChild(el); tags.push({ el, world: w, name });
  }
}
function refreshLabels() {
  const Ls = sceneLabels(), cur = tags.filter(t => t.name);
  if (Ls.length !== cur.length || Ls.some(([n], i) => n !== cur[i].name)) { renderTags(); return; }
  Ls.forEach(([, w], i) => cur[i].world.copy(w));
}
const pv = new THREE.Vector3();
function updateTags() {
  const r = canvas.getBoundingClientRect();
  for (const t of tags) {
    if (t.world) pv.copy(t.world); else { pv.copy(t.off); t.obj.localToWorld(pv); }
    pv.project(camera);
    t.el.style.transform = `translate(${(pv.x * 0.5 + 0.5) * r.width}px, ${(-pv.y * 0.5 + 0.5) * r.height}px)`;
    t.el.style.display = pv.z < 1 ? '' : 'none';
  }
}

// ---------------------------------------------------------------------------
// UI
// ---------------------------------------------------------------------------
function renderTop() {
  $('#brands').hidden = Object.keys(BRANDS).length < 2;
  $('#brands').innerHTML = Object.entries(BRANDS).map(([k, b]) => `<button class="chip ${k === S.brand ? 'active' : ''}" data-b="${k}">${esc(b.corto)}</button>`).join('');
  const avail = B().calibres;
  $('#gauges').innerHTML = Object.entries(FR).map(([f, d]) => {
    const ok = avail.includes(+f);
    return `<button class="gchip ${+f === S.fr ? 'active' : ''}" ${ok ? '' : 'disabled title="No disponible en este modelo"'} data-g="${f}" style="--gc:${d.color}">${f}</button>`;
  }).join('') + '<span class="frlab">Fr</span>';
  document.querySelectorAll('#brands .chip').forEach(b => b.onclick = () => {
    S.brand = b.dataset.b;
    const cal = B().calibres;
    if (!cal.includes(S.fr)) S.fr = cal.reduce((a, c) => Math.abs(c - S.fr) < Math.abs(a - S.fr) ? c : a, cal[0]);
    S.selected = null; rebuildDevice(); renderTop();
    if (S.mode === 'tecnica') { pro.stop(); startProcedure(S.step); }
    if (S.mode === 'interior') enterMode('interior'); else { renderPanel(); renderTags(); }
  });
  document.querySelectorAll('#gauges .gchip').forEach(b => b.onclick = () => {
    if (b.disabled) return; S.fr = +b.dataset.g; rebuildDevice(); renderTop(); renderPanel(); renderTags(); if (S.mode === 'tecnica') { pro.stop(); startProcedure(S.step); }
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
function sngCompareCard() {
  const A = BRANDS[S.brand], Bb = S.cmp && BRANDS[S.cmp], fb = Bb && nearFr(Bb, S.fr);
  const mat = x => x.material === 'pu' ? 'Poliuretano' : 'PVC';
  return compareCardHTML({ key: 'cmp', title: 'Comparar lado a lado', none: 'Solo esta', cur: S.cmp,
    opts: Object.keys(BRANDS).filter(k => k !== S.brand).map(k => [k, BRANDS[k].corto]),
    heads: Bb ? [A.corto, Bb.corto] : null,
    rows: Bb && [
      ['Calibre mostrado', `${S.fr} Fr`, `${fb} Fr${fb !== S.fr ? ' (más cercano)' : ''}`],
      ['Familia', A.tipo === 'sump' ? 'Descompresión (doble lumen)' : 'Alimentación', Bb.tipo === 'sump' ? 'Descompresión (doble lumen)' : 'Alimentación'],
      ['Material', mat(A), mat(Bb)],
      ['Uso', A.uso, Bb.uso],
      ['Calibres', A.calibres.join(' · ') + ' Fr', Bb.calibres.join(' · ') + ' Fr'],
      ['Largo', A.largo, Bb.largo],
    ],
    note: 'Resaltado: lo que cambia. Datos de las fichas oficiales enlazadas abajo.' });
}
function frBox() {
  const f = FR[S.fr];
  return `<div class="gbox"><span class="dot" style="background:${f.color}"></span><div><b>${S.fr} Fr · ${frMM(S.fr).toFixed(2).replace('.', ',')} mm de diámetro externo</b><br>
    <small>${esc(B().uso)}</small><br><small>Largo: ${esc(B().largo)}</small><br><small>Calibres: ${B().calibres.join(', ')} Fr</small></div></div>`;
}
const MOL_NOTE = {
  pvc: 'En la SNG: las sondas de descompresión (doble lumen y Levin) suelen ser de PVC. Es firme y barato, bueno para aspirar y para uso corto. Si el fabricante no indica otra cosa, el RCH recomienda cambiar una sonda de PVC a las 4 semanas como máximo.',
  pu: 'En la SNG: las sondas finas de alimentación son de poliuretano. Su pared delgada deja un lumen mayor para el mismo Fr y se ablandan a 37 °C. El RCH indica cambiarlas a las 8 semanas si el fabricante no da otro plazo.',
  pdms: 'En la SNG: existen sondas de descompresión de silicona. Son muy blandas y no tienen plastificante, pero su pared es más gruesa para el mismo Fr.',
};

function renderPanel() {
  const b = B(), m = S.mode;
  $('#panelHead').innerHTML = m === 'molecular'
    ? `<div class="eyebrow">Material de la sonda</div><h2>${esc(molMat().mol.nombre)}</h2><p class="prod">${esc(molMat().mol.sub)}</p>`
    : `<div class="eyebrow">${esc(b.fabricante)}</div><h2>${esc(b.corto)}</h2><p class="prod">${esc(b.producto)}</p>`;
  let h = '';
  if (m === 'exterior') {
    if (S.selected) { const p = PARTS[S.selected]; h += `<div class="card part"><div class="eyebrow">Pieza seleccionada</div><h3>${esc(p.nombre)}</h3><p>${esc(p.que)}</p><p class="mat"><b>Material:</b> ${esc(p.material)}</p>${chainHTML(p.cadena)}</div>`; }
    h += frBox();
    h += `<div class="card"><div class="eyebrow">Diseño · qué resuelve cada rasgo</div><ul class="feat">${b.rasgos.map(([x, y]) => `<li><b>${esc(x)}</b><span>${esc(y)}</span></li>`).join('')}</ul></div>`;
    h += sngCompareCard();
    h += arCardHTML('Escala 1:1 en diámetro; el tubo está acortado respecto de una SNG real (90–120 cm).');
    h += `<div class="card note"><b>Dos familias de SNG:</b> las de <b>descompresión</b> (doble lumen, PVC, 12–18 Fr) sacan aire y líquido del estómago; las de <b>alimentación</b> (poliuretano, 8–12 Fr) son finas y blandas para quedarse semanas. Cambia de tipo arriba para compararlas.</div>`;
    h += `<p class="hint">Gira el modelo. Toca una pieza o un número para ver <b>por qué</b> está diseñada así. El tubo está acortado: una SNG adulta mide 90–120 cm.</p>`;
  }
  if (m === 'interior') {
    const s = interiorSteps()[S.step];
    h += `<div class="card step"><div class="eyebrow">Paso ${S.step + 1} de ${interiorSteps().length} · ${b.tipo === 'sump' ? 'sonda de descompresión' : 'sonda de alimentación'}</div><h3>${esc(s.t)}</h3><p>${esc(s.d)}</p><p class="why"><b>Por qué importa:</b> ${esc(s.porque)}</p></div>`;
    h += b.tipo === 'sump'
      ? `<div class="legend"><span><i style="background:#d9c25a"></i>Contenido gástrico</span><span><i style="background:#bae6fd"></i>Aire (ventilación)</span><span><i style="background:#d46a7e"></i>Mucosa gástrica</span></div>`
      : `<div class="legend"><span><i style="background:#f5e6c8"></i>Fórmula</span><span><i style="background:#cbd5e1"></i>Estilete</span></div>`;
    h += `<p class="hint">Corte longitudinal del extremo distal, ampliado. Cambia de tipo arriba para ver ${b.tipo === 'sump' ? 'una sonda de alimentación' : 'la sonda de doble lumen'}.</p>`;
  }
  if (m === 'molecular') {
    const M = molMat();
    h += `<div class="tabs">${Object.entries(MOLECULE_TABS).map(([k, v]) => `<button data-t="${k}" class="${k === S.molTab ? 'active' : ''}">${esc(v.label)}</button>`).join('')}</div>`;
    h += `<div class="card note">${esc(MOL_NOTE[S.molTab])}</div>`;
    h += chainHTML(M.mol.cadena);
    const items = LEGENDS[M.kind] || [];
    h += `<div class="legend">${items.map(([c, t]) => `<span><i style="background:${c}"></i>${esc(t)}</span>`).join('')}</div>`;
    h += `<p class="small muted">Modelo ilustrativo: posiciones esquemáticas y escala exagerada.</p>`;
  }
  if (m === 'insercion') {
    const s = INSERTION_STEPS[S.step];
    h += `<div class="card step"><div class="eyebrow">Paso ${S.step + 1} de ${INSERTION_STEPS.length}</div><h3>${esc(s.t)}</h3><p>${esc(s.d)}</p><p class="why"><b>Por qué:</b> ${esc(s.porque)}</p></div>`;
    if (S.step === 1) {
      const nx = an.nexLength(), reg = an.regionAt('eso', nx);
      h += `<div class="card warn"><div class="eyebrow">En este modelo esquemático</div><p>NEX ≈ ${cm(nx)} cm; trayecto de la narina al cuerpo del estómago ≈ ${cm(L.eso)} cm. Con solo el largo NEX, la punta queda en <b>${esc(reg)}</b>, a pocos centímetros del esófago: cualquier diferencia entre personas la deja más arriba. Taylor et al. 2020 concluyó que NEX es demasiado corta. Ninguna medida externa confirma la posición.</p></div>`;
    }
    if (S.step === 6) h += `<div class="card warn"><p>En la vista, la sonda se enrolló en la faringe y la punta volvió hacia arriba. Afuera no se nota.</p></div>`;
    if (S.step === 8) h += `<div class="card note">En la vista: radiografía con la punta en el estómago, bajo el diafragma. Revisa todos los métodos en <b>Verificar posición</b>.</div>`;
    h += `<p class="small muted">Corte sagital esquemático. Tubo de ${esc(b.corto)} ${S.fr} Fr.</p>`;
  }
  if (m === 'tecnica') {
    const s = TSTEPS()[S.step];
    if (!s) h += `<div class="card note">Cargando la escena clínica…</div>`;
    else {
      h += `<div class="card step"><div class="eyebrow">Técnica · paso ${S.step + 1} de ${TSTEPS().length}</div><h3>${esc(s.t)}</h3><p>${esc(s.d)}</p><p class="why"><b>Por qué:</b> ${esc(s.porque)}</p></div>`;
      h += `<div class="card note">Arrastra para girar la escena. La ventana superior muestra el mismo momento dentro del cuerpo. Maniquí de simulación; sonda de ${S.fr} Fr (${esc(B().corto.toLowerCase())}).</div>`;
    }
  }
  if (m === 'verificacion') {
    const [cls, txt] = verifResult();
    h += `<div class="card"><div class="eyebrow">1 · ¿Dónde quedó la punta? (en la vida real no lo sabes)</div><div class="seg" role="group" aria-label="Posición de la punta">${Object.entries(TIPS).map(([k, v]) => `<button data-tip="${k}" class="${k === S.vTip ? 'active' : ''}">${v}</button>`).join('')}</div></div>`;
    h += `<div class="card"><div class="eyebrow">2 · Elige un método</div><div class="opts">${METHODS.map(x => `<button data-me="${x.id}" class="${x.id === S.vMethod ? (x.ok ? 'ok' : 'bad') : ''}">${x.ok ? '✓' : '✗'} ${esc(x.t)}</button>`).join('')}</div></div>`;
    const me = METHODS.find(x => x.id === S.vMethod);
    h += `<div class="card ${cls === 'ok' ? 'part' : 'warn'}"><div class="eyebrow">Resultado</div><p><b>${esc(txt)}</b></p><p>${esc(me.d)}</p><p class="small"><b>Límite:</b> ${esc(me.lim)}</p></div>`;
    h += `<div class="card note">NHS England: para la posición inicial, solo el pH del aspirado (1–5,5) o la radiografía son aceptables. Revisar también antes de cada uso y tras tos, vómitos o sospecha de desplazamiento.</div>`;
  }
  if (m === 'complicaciones') {
    h += compPanelHTML(COMPLICATIONS, S.comp, '', 'Fuentes: NHS England 2016 y 2019, BAPEN, RCH 2024, AACN, ASPEN, ESPEN, ficha BD.');
  }
  if (m === 'error') {
    h += errorPanelHTML(ERRORS, S.step, S.errAns, S.errFix);
    const o = S.cs;
    h += phResult(o);
    if (o?.xray && an.group.visible) h += `<div class="card note">Radiografía: la punta está en <b>${esc(an.regionAt(an.st.route, an.st.d))}</b>.</div>`;
  }
  if (m === 'practica' && prac) h += prac.panelHTML();
  if (m === 'viaje') h += journeyPanelHTML(jui.J, { note: `Sonda ${S.fr} Fr (${(S.fr / 3).toFixed(1).replace('.', ',')} mm) en un corte sagital esquemático; las distancias son aproximadas. La mucosa se ilumina como en una endoscopía.`, extra: `<div class="seg" id="jroute"><button type="button" data-r="eso" class="${(S.jRoute || 'eso') === 'eso' ? 'active' : ''}">Ruta correcta: esófago</button><button type="button" data-r="air" class="${S.jRoute === 'air' ? 'active' : ''}">Desvío: vía aérea</button></div>` });
  $('#panelBody').innerHTML = h;
  bindCompare((k, v) => setCompare(v));
  if (S.mode === 'exterior') bindAR(() => device.root, 'SNG-' + S.brand + '-' + S.fr + 'Fr');
  if (m === 'viaje') { bindJourneyPanel(jui.J); document.querySelectorAll('#jroute button').forEach(b => b.onclick = () => { if ((S.jRoute || 'eso') === b.dataset.r) return; S.jRoute = b.dataset.r; startJourney(); renderPanel(); }); }
  $('#panelFoot').innerHTML = `<a href="${SRC.nhs}" target="_blank" rel="noopener">NHS England: verificación inicial ↗</a> · <a href="${SRC.rch}" target="_blank" rel="noopener">Guía RCH 2024 ↗</a> · <a href="${SRC.bapen}" target="_blank" rel="noopener">BAPEN ↗</a><details class="note"><summary>Nota docente y verificación</summary><details class="note"><summary>Nota docente</summary><p>${esc(DISCLAIMER)}</p></details>${verifHTML()}</details>${linkButtonHTML()}`;
  bindLinkButton(); syncRoute();
  if (m === 'complicaciones') bindCompPanel(id => { S.comp = id; clinicSet({ kind: id, t: 0.7 }); renderPanel(); renderSlider(); renderTags(); });
  if (m === 'error') bindErrorPanel({
    onAnswer: k => { S.errAns = k; renderPanel(); },
    onFix: () => { S.errFix = !S.errFix; clinicSet(S.errFix ? ERRORS[S.step].correcto : ERRORS[S.step].escena); renderPanel(); renderTags(); },
    onRetry: () => { S.errAns = null; S.errFix = false; clinicSet(ERRORS[S.step].escena); renderPanel(); renderTags(); },
  });
  document.querySelectorAll('#panelBody .tabs button').forEach(x => x.onclick = () => { S.molTab = x.dataset.t; molScene().build(molMat().kind); applyVisibility(); flyTo(molScene().camera.pos, molScene().camera.target); renderPanel(); renderSlider(); });
  document.querySelectorAll('#panelBody [data-tip]').forEach(x => x.onclick = () => { S.vTip = x.dataset.tip; Object.assign(an.st, verifState()); renderPanel(); renderTags(); });
  document.querySelectorAll('#panelBody [data-me]').forEach(x => x.onclick = () => { S.vMethod = x.dataset.me; Object.assign(an.st, verifState()); renderPanel(); renderTags(); });
}

function renderTimeline() {
  const tl = $('#timeline');
  const steps = S.mode === 'interior' ? interiorSteps() : S.mode === 'insercion' ? INSERTION_STEPS : S.mode === 'error' ? ERRORS : S.mode === 'tecnica' ? TSTEPS() : null;
  tl.hidden = !steps;
  if (!steps) return;
  tl.querySelector('.steps').innerHTML = steps.map((s, i) => `<button class="${i === S.step ? 'active' : i < S.step ? 'done' : ''}" data-i="${i}" title="${esc(s.t)}"><span>${i + 1}</span><em>${esc(s.t)}</em></button>`).join('');
  tl.querySelectorAll('.steps button').forEach(x => x.onclick = () => { S.playing = false; goStep(+x.dataset.i); });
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
  if (S.mode === 'molecular') {
    const ms = molScene(), k = molMat().kind;
    cfg = MOLECULE_TABS[S.molTab].src === 'vvp'
      ? { label: 'Temperatura', min: 20, max: 37, step: 0.5, v: ms.state.T, fmt: v => `${(+v).toFixed(1)} °C ${+v >= 36 ? '(cuerpo)' : +v <= 22 ? '(ambiente)' : ''}`, set: v => { ms.state.T = +v; } }
      : { label: k === 'pvc' ? 'Tiempo de uso (ilustrativo)' : 'Estiramiento', min: 0, max: 1, step: 0.01, v: ms.state.x, fmt: k === 'pvc' ? (v => v < 0.15 ? 'tubo nuevo: flexible' : v < 0.6 ? 'días: migra el plastificante' : 'se endurece') : (v => `${Math.round(v * 100)} %`), set: v => { ms.state.x = +v; } };
  }
  if (S.mode === 'complicaciones') {
    const c = COMPLICATIONS.find(x => x.id === S.comp);
    cfg = c.id === 'aspiracion'
      ? { label: 'Ángulo de la cabecera', min: 0, max: 1, step: 0.01, v: S.cs.t, fmt: v => `${Math.round(60 * (1 - v))}°${60 * (1 - v) >= 30 ? ' · recomendado 30–45°' : ' · riesgo de reflujo'}`, set: v => clinicSet({ kind: c.id, t: +v }, true) }
      : { label: 'Evolución (' + c.tl.toLowerCase() + ')', min: 0, max: 1, step: 0.01, v: S.cs.t, fmt: v => Math.round(v * 100) + ' %', set: v => clinicSet({ kind: c.id, t: +v }, true) };
  }
  box.hidden = !cfg;
  if (!cfg) return;
  lab.textContent = cfg.label; inp.min = cfg.min; inp.max = cfg.max; inp.step = cfg.step; inp.value = cfg.v; val.textContent = cfg.fmt(cfg.v);
  inp.oninput = () => { cfg.set(inp.value); val.textContent = cfg.fmt(inp.value); };
}

// ---------------------------------------------------------------------------
// Bucle
// ---------------------------------------------------------------------------
const timer = new THREE.Timer();
let labelT = 0, lastSize = '';
function resize() {
  const w = canvas.clientWidth, h = canvas.clientHeight;
  const sig = viewLayout(w, h).sig;
  if (sig === lastSize) return; lastSize = sig;
  renderer.setSize(w, h, false);
  fitCamera(camera, w, h);
}
const _iv = { pos: new THREE.Vector3(), tgt: new THREE.Vector3(), init: false };
function insetView(k, dt) {
  const to = insStateAt(k);
  const a = Math.min(1, dt * 1.6);
  if (to.route !== an.st.route) { an.st.route = to.route; an.st.d = Math.min(an.st.d, L[to.route]); }
  for (const key in to) { const v = to[key]; if (typeof v !== 'number' || key.startsWith('_')) continue; const c = an.st[key] ?? v; an.st[key] = c + (v - c) * a; }
  _iv.pos.lerp(new THREE.Vector3(...to.cam[0]), _iv.init ? a : 1); _iv.tgt.lerp(new THREE.Vector3(...to.cam[1]), _iv.init ? a : 1); _iv.init = true;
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
  if (showcase.visible) showcase.rotation.y = S.selected ? showcase.rotation.y * 0.95 : Math.sin(t * 0.25) * 0.25;
  if (S.mode === 'practica' && prac) {
    prac.update(dtReal);
    if (!fly) { const d = prac.focus().sub(controls.target).multiplyScalar(Math.min(1, dtReal * 1.2)); controls.target.add(d); camera.position.add(d); }
  }
  if (an.group.visible) an.update(dt, t);
  if (inter.group.visible) inter.update(dt, t);
  for (const m of Object.values(mols)) if (m.group.visible) { m.update(dt, t); m.group.rotation.y = Math.sin(t * 0.15) * 0.35; }
  labelT += dt; if (labelT > 0.25) { labelT = 0; refreshLabels(); }
  if (jui.active) { jui.frame(renderer, dtReal, t); requestAnimationFrame(loop); return; }
  if (pro.active) { pro.render(renderer, dtReal, t, insetView); requestAnimationFrame(loop); return; }
  controls.update();
  renderer.render(scene, camera);
  updateTags();
  requestAnimationFrame(loop);
}

// ---------------------------------------------------------------------------
// Enlaces directos (#sng-modo-paso-marca-fr-[punta])
// ---------------------------------------------------------------------------
let routeReady = false;
function syncRoute() {
  if (!routeReady) return;
  const stepish = S.mode === 'molecular' ? S.molTab : S.mode === 'complicaciones' ? S.comp : S.mode === 'verificacion' ? S.vMethod : (S.mode === 'interior' || S.mode === 'insercion' || S.mode === 'error' || S.mode === 'tecnica') ? S.step + 1 : 0;
  writeRoute(['sng', S.mode, stepish, S.brand, S.fr, S.mode === 'verificacion' ? S.vTip : '']);
}
function applyRoute(r) {
  let dev = false;
  if (r.brand && BRANDS[r.brand] && r.brand !== S.brand) { S.brand = r.brand; dev = true; }
  const cal = B().calibres;
  if (r.size && cal.includes(+r.size) && +r.size !== S.fr) { S.fr = +r.size; dev = true; }
  if (!cal.includes(S.fr)) { S.fr = cal[cal.length - 1]; dev = true; }
  if (dev) { S.selected = null; rebuildDevice(); renderTop(); }
  if (r.mode === 'verificacion') {
    if (METHODS.some(x => x.id === r.step)) S.vMethod = r.step;
    if (TIPS[r.x]) S.vTip = r.x;
  }
  if (r.mode === 'molecular' && MOLECULE_TABS[r.step]) S.molTab = r.step;
  if (r.mode === 'complicaciones' && COMPLICATIONS.some(c => c.id === r.step)) S.comp = r.step;
  const mode = MODES.some(m => m.id === r.mode) ? r.mode : S.mode;
  if (mode !== S.mode || dev || r.mode) enterMode(mode);
  if ((S.mode === 'interior' || S.mode === 'insercion' || S.mode === 'error') && /^[1-9]\d*$/.test(r.step || '')) goStep(+r.step - 1, true);
  if (S.mode === 'tecnica' && /^[1-9]\d*$/.test(r.step || '')) { if (proc && pro.active) goStep(+r.step - 1, true); else startProcedure(+r.step - 1); }
  if (fly) { camera.position.copy(fly.p1); controls.target.copy(fly.t1); fly = null; }
}

rebuildDevice();
renderTop();
enterMode('exterior');
applyRoute(readRoute('sng'));
routeReady = true; syncRoute();
$('#panelToggle').onclick = () => document.body.classList.toggle('panel-collapsed');
window.__atlas = { pro, prac: () => prac, S, setMode, goStep, route: () => applyRoute(readRoute('sng')), an, inter, device: () => device, clinicSet };
requestAnimationFrame(ts => { $('#loading').classList.add('done'); loop(ts); });
