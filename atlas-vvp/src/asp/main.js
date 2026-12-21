// Módulo: aspiración de secreciones por TET, sistema abierto, a cuatro manos.
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { MODES, ETT, FR_SIZES, maxFr, pickFr, occl, INSIDE, PRESION, SRC, DISCLAIMER, FUENTE, PRESION_NTS, NTS_CONTRA, DISCLAIMER_SINTET } from './data.js';
import { buildSinTetProcedure } from './sintet.js';
import { createAnatomyScene } from '../sng/scenes.js';
import { createAirwayScene } from './airway.js';
import { buildAspProcedure } from './procedure.js';
import { createProcedureView } from '../shared/procedure.js';
import { readRoute, writeRoute, linkButtonHTML, bindLinkButton, verifHTML } from '../route.js';
import { fitCamera, viewLayout } from '../shared/layout.js';

const $ = s => document.querySelector(s);
const ease = t => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const n1 = v => String(v).replace('.', ',');

// ---------------------------------------------------------------------------
const canvas = $('#scene');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.05;
const scene = new THREE.Scene();
scene.background = new THREE.Color(0x0c1220);
const pmrem = new THREE.PMREMGenerator(renderer);
scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
const camera = new THREE.PerspectiveCamera(35, 1, 0.5, 6000);
const controls = new OrbitControls(camera, canvas);
controls.enableDamping = true; controls.dampingFactor = 0.08;
scene.add(new THREE.HemisphereLight(0xdfe8ff, 0x1a1420, 0.8));
const key = new THREE.DirectionalLight(0xffffff, 1.6); key.position.set(60, 200, 160); scene.add(key);
const rim = new THREE.DirectionalLight(0x7fd8ff, 0.8); rim.position.set(-120, 40, -100); scene.add(rim);

const S = { mode: 'materiales', ett: 8.0, fr: 12, step: 0, playing: false };
const aw = createAirwayScene(); scene.add(aw.group);
const syncAw = () => { aw.st.ett = S.ett; aw.st.fr = S.fr; };
const pro = createProcedureView({ canvas });
const procs = {}; let procKey = '';
const PSTEPS = () => pro.P?.steps || [];
async function startProcedure(step = 0) {
  const kind = S.mode, k = kind === 'sintet' ? 'sintet' : kind + '|' + S.ett + '|' + S.fr;
  if (!procs[k]) procs[k] = kind === 'sintet' ? buildSinTetProcedure({ fr: 12 }) : buildAspProcedure({ kind, ett: S.ett, fr: S.fr });
  const P = await procs[k];
  if (S.mode !== kind) return;
  procKey = k;
  pro.start(P, { step, onDone: () => { if (S.playing) setTimeout(() => { if (!S.playing || !isPro()) return; if (S.step < PSTEPS().length - 1) goStep(S.step + 1); else { S.playing = false; pro.setPlaying(false); renderTimeline(); } }, 1200); } });
  S.step = step; pro.setPlaying(S.playing);
  renderTimeline(); renderPanel();
}
const isPro = () => S.mode === 'materiales' || S.mode === 'tecnica' || S.mode === 'sintet';

let fly = null;
function flyTo(pos, target, dur = 1.4) { fly = { p0: camera.position.clone(), t0: controls.target.clone(), p1: new THREE.Vector3(...pos), t1: new THREE.Vector3(...target), t: 0, dur }; }
const CAM = { dentro: [[-18, 42, 190], [-36, 2, 0]], calibre: [[0, 100, 46], [0, 100, 0]] };

// paso del modo "Dentro": anima hacia el estado del paso
let stepT = 0;
function goStep(i, instant = false) {
  const steps = isPro() ? PSTEPS() : S.mode === 'dentro' ? INSIDE : null;
  if (!steps) return;
  S.step = Math.max(0, Math.min(steps.length - 1, i));
  if (isPro()) { pro.go(S.step, instant); pro.unfreeze(); }
  if (S.mode === 'dentro') { stepT = 0; if (instant) Object.assign(aw.st, INSIDE[S.step].st, { gap: INSIDE[S.step].st.gap || 0 }); }
  renderTimeline(); renderPanel(); syncRoute();
}
function tickDentro(dt) {
  if (S.mode !== 'dentro') return;
  stepT += dt;
  const to = INSIDE[S.step].st, a = Math.min(1, dt * 1.2);
  aw.st.mode = to.mode; aw.st.gap = to.gap || 0;
  for (const k of ['depth', 'suck', 'sec']) aw.st[k] += (to[k] - aw.st[k]) * a;
  if (S.playing && stepT > 6) { if (S.step < INSIDE.length - 1) goStep(S.step + 1); else { S.playing = false; renderTimeline(); } }
}

function applyVisibility() {
  aw.group.rotation.z = S.mode === 'calibre' ? 0 : Math.PI / 2;
  aw.group.visible = S.mode === 'dentro' || S.mode === 'calibre';
  aw.setCross(S.mode === 'calibre');
}
function enterMode(id) {
  S.mode = id; S.step = 0; stepT = 0;
  if (!isPro() && pro.active) pro.stop();
  controls.minDistance = 10; controls.maxDistance = 1200;
  syncAw();
  if (id === 'dentro') { Object.assign(aw.st, INSIDE[0].st, { gap: 0 }); flyTo(...CAM.dentro, 0.01); }
  if (id === 'calibre') { flyTo(...CAM.calibre, 0.01); controls.minDistance = 15; controls.maxDistance = 200; }
  applyVisibility();
  if (fly) { camera.position.copy(fly.p1); controls.target.copy(fly.t1); fly = null; }
  if (isPro()) { pro.stop(); startProcedure(0); }
  renderNav(); renderTop(); renderPanel(); renderTimeline(); renderSlider(); renderTags();
}
let transitioning = false;
function setMode(id) {
  if (transitioning || id === S.mode) return;
  const md = MODES.find(m => m.id === id);
  transitioning = true; S.playing = false;
  const ov = $('#transition');
  ov.querySelector('.t-scale').textContent = md.escala;
  ov.querySelector('.t-unit').textContent = md.unidad;
  ov.querySelector('.t-q').textContent = md.pregunta;
  ov.classList.add('show');
  setTimeout(() => { enterMode(id); setTimeout(() => { ov.classList.remove('show'); transitioning = false; }, 350); }, 650);
}

// ---------------------------------------------------------------------------
// Etiquetas de la vía aérea
const tagsEl = $('#tags'); let tags = [];
function renderTags() {
  tagsEl.innerHTML = ''; tags = [];
  if (S.mode !== 'dentro') return;
  for (const [name, w] of aw.labels()) {
    const el = document.createElement('div'); el.className = 'lane-tag anat'; el.innerHTML = `<b>${esc(name)}</b>`;
    tagsEl.appendChild(el); tags.push({ el, world: w.clone(), name });
  }
}
function refreshLabels() {
  if (S.mode !== 'dentro') return;
  const Ls = aw.labels();
  if (Ls.length !== tags.length || Ls.some(([n], i) => n !== tags[i].name)) { renderTags(); return; }
  Ls.forEach(([, w], i) => tags[i].world.copy(w));
}
const pv = new THREE.Vector3();
function updateTags() {
  const r = canvas.getBoundingClientRect();
  for (const t of tags) {
    pv.copy(t.world).applyMatrix4(aw.group.matrixWorld).project(camera);
    t.el.style.transform = `translate(${(pv.x * 0.5 + 0.5) * r.width}px, ${(-pv.y * 0.5 + 0.5) * r.height}px)`;
    t.el.style.display = pv.z < 1 ? '' : 'none';
  }
}

// ---------------------------------------------------------------------------
// UI
function renderTop() {
  $('#brands').hidden = true;
  if (S.mode === 'sintet') { $('#gauges').innerHTML = '<span class="frlab">Sin vía aérea artificial · sonda 12 Fr</span>'; return; }
  $('#gauges').innerHTML = '<span class="frlab">TET</span>' + ETT.map(m => `<button class="gchip ett ${m === S.ett ? 'active' : ''}" data-g="${m}" title="Tubo endotraqueal de ${n1(m.toFixed(1))} mm de diámetro interno" style="--gc:#7dd3fc">${n1(m.toFixed(1))}</button>`).join('') + '<span class="frlab">mm</span>';
  document.querySelectorAll('#gauges .gchip').forEach(b => b.onclick = () => {
    S.ett = +b.dataset.g; S.fr = pickFr(S.ett); syncAw(); renderTop(); renderPanel(); renderSlider();
    if (isPro()) { pro.stop(); startProcedure(S.step); }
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
function sizeCard() {
  const lim = maxFr(S.ett), oc = occl(S.fr, S.ett), dd = (S.fr / 3) / S.ett, ok = S.fr <= lim;
  return `<div class="card"><div class="eyebrow">Sonda para un TET ${n1(S.ett.toFixed(1))} mm</div>
    <p class="big ${ok ? '' : 'bad'}"><b>${S.fr} Fr</b> · ${n1((S.fr / 3).toFixed(1))} mm de diámetro externo</p>
    <ul class="feat">
      <li><b>Regla de bolsillo</b><span>Fr máx. = DI del TET (mm) × 3 ÷ 2 = <b>${lim} Fr</b>. Así el diámetro de la sonda es como máximo la mitad del lumen.</span></li>
      <li><b>Diámetro ocupado</b><span>${Math.round(dd * 100)} % del diámetro interno ${ok ? '✓' : '✗ excede el 50 %'}</span></li>
      <li><b>Área ocupada</b><span>${Math.round(oc * 100)} % de la sección del lumen: queda ${Math.round((1 - oc) * 100)} % para que entre aire mientras aspira.</span></li>
    </ul>
    <p class="why"><b>Por qué:</b> la AARC 2022 indica que en adultos y niños la sonda ocluya menos del 50 % del lumen del TET (menos del 70 % en neonatos). Si la sonda casi llena el tubo, el vacío se transmite al pulmón: cae la capacidad residual funcional, se colapsan alvéolos y baja la SpO₂.</p></div>`;
}
function renderPanel() {
  const m = S.mode;
  const sin = m === 'sintet';
  $('#panelHead').innerHTML = sin
    ? `<div class="eyebrow">Procedimiento · sin vía aérea artificial</div><h2>Aspiración oral y nasofaríngea</h2><p class="prod">Adulto consciente · un operador · Yankauer y sonda estéril 12 Fr</p>`
    : `<div class="eyebrow">Procedimiento · sistema abierto</div><h2>Aspiración por TET</h2><p class="prod">Adulto intubado · técnica a cuatro manos · TET ${n1(S.ett.toFixed(1))} mm, sonda ${S.fr} Fr</p>`;
  let h = '';
  if (isPro()) {
    const s = PSTEPS()[S.step];
    if (s) h += `<div class="card step"><div class="eyebrow">${m === 'tecnica' ? 'Técnica' : m === 'sintet' ? 'Sin TET' : 'Materiales'} · paso ${S.step + 1} de ${PSTEPS().length}${s.who ? ' · <span class="who">' + esc(s.who) + '</span>' : ''}</div><h3>${esc(s.t)}</h3><p>${esc(s.d)}</p><p class="why"><b>Por qué:</b> ${esc(s.porque)}</p></div>`;
    if (m === 'tecnica') h += `<div class="card note"><b>Cuatro manos:</b> <span class="sw a"></span> operador <b>A</b>, guantes estériles: solo toca la sonda. <span class="sw b"></span> operador <b>B</b>, guantes de procedimiento: circuito, ventilador, vacío y monitor. Arrastra para girar; la ventana superior muestra lo que ocurre dentro del tubo.</div>`;
    if (sin) {
      h += `<div class="card"><div class="eyebrow">Presión de aspiración · AARC 2004</div><ul class="feat">${PRESION_NTS.map(([a, b]) => `<li><b>${a}</b><span>${b} mmHg</span></li>`).join('')}</ul><p class="why">Nunca más de 150 mmHg; succión máx. 15 s por pase y solo al retirar.</p></div>`;
      h += `<div class="card"><div class="eyebrow">Contraindicaciones de la vía nasal</div><p><b>Absoluta:</b> ${esc(NTS_CONTRA.absoluta)}.</p><p><b>Relativas:</b> ${esc(NTS_CONTRA.relativas)}</p></div>`;
      h += `<div class="card note"><b>Orden:</b> boca primero con Yankauer; nariz con sonda estéril solo si la boca no basta. La sonda que pasó por la boca no vuelve a la nariz.<br><b>Nasotraqueal:</b> llevar la sonda hasta la tráquea es otro procedimiento, a ciegas y con más riesgos (hipoxemia, arritmias, laringoespasmo). La AARC lo reserva para personal entrenado y recomienda una cánula nasofaríngea si se repite con frecuencia.</div>`;
    }
    if (m === 'materiales') h += `<div class="card note">Recorre el carro de procedimiento: cada insumo explica <b>por qué</b> está ahí. Cambia el TET arriba para ver qué sonda corresponde.</div>`;
  }
  if (m === 'calibre') {
    h += sizeCard();
    h += `<div class="legend"><span><i style="background:#8fd3ff"></i>Pared del TET</span><span><i style="background:#ffffff"></i>Sonda</span><span><i style="background:#fbbf24"></i>Límite: mitad del diámetro</span></div>`;
    h += `<p class="hint">Corte transversal ampliado. Elige el TET arriba y prueba otros calibres con el control deslizante.</p>`;
  }
  if (m === 'dentro') {
    const s = INSIDE[S.step];
    h += `<div class="card step"><div class="eyebrow">Paso ${S.step + 1} de ${INSIDE.length}</div><h3>${esc(s.t)}</h3><p>${esc(s.d)}</p></div>`;
    h += `<div class="card"><div class="eyebrow">Números clave · AARC 2022 (adultos)</div><ul class="feat">
      <li><b>Presión</b><span>menos de ${PRESION.adulto} mmHg (niños y neonatos: menos de ${PRESION.pediatrico})</span></li>
      <li><b>Duración</b><span>máximo 15 s de succión por procedimiento</span></li>
      <li><b>Sonda</b><span>ocluye menos del 50 % del lumen del TET</span></li>
      <li><b>Profundidad</b><span>superficial primero; profunda solo si la superficial no basta</span></li>
      <li><b>Suero fisiológico</b><span>en general, no instilar</span></li></ul></div>`;
    h += `<div class="legend"><span><i style="background:#e6d27a"></i>Secreciones</span><span><i style="background:#9fe8ff"></i>Aire que entra alrededor de la sonda</span><span><i style="background:#e8909a"></i>Mucosa traqueal</span></div>`;
  }
  if (!sin) h += `<div class="card note"><b>Sistema cerrado:</b> la sonda queda dentro de una funda conectada al circuito y no se desconecta el ventilador. La AARC 2022 considera seguros y eficaces ambos sistemas en adultos; el cerrado evita la pérdida de PEEP al desconectar.</div>`;
  $('#panelBody').innerHTML = h;
  $('#panelFoot').innerHTML = (sin
    ? `<a href="${SRC.nts}" target="_blank" rel="noopener">AARC 2004 · Respir Care 49(9):1080 ↗</a> · <a href="${SRC.openrn}" target="_blank" rel="noopener">Open RN Nursing Skills, cap. 22 ↗</a><details class="note"><summary>Nota docente</summary><p>${esc(DISCLAIMER_SINTET)}</p></details>`
    : `<a href="${SRC.aarc}" target="_blank" rel="noopener">AARC 2022 · Respir Care 67(2):258 ↗</a> · <a href="${SRC.aarc2010}" target="_blank" rel="noopener">AARC 2010 ↗</a><details class="note"><summary>Nota docente</summary><p>${esc(DISCLAIMER)}</p></details>`) + `${verifHTML()}${linkButtonHTML()}`;
  bindLinkButton(); syncRoute();
}
function renderTimeline() {
  const tl = $('#timeline');
  const steps = isPro() ? PSTEPS() : S.mode === 'dentro' ? INSIDE : null;
  tl.hidden = !steps || !steps.length;
  if (tl.hidden) return;
  tl.querySelector('.steps').innerHTML = steps.map((s, i) => `<button class="${i === S.step ? 'active' : i < S.step ? 'done' : ''}" data-i="${i}" title="${esc(s.t)}"><span>${i + 1}</span><em>${esc(s.t)}</em></button>`).join('');
  tl.querySelectorAll('.steps button').forEach(x => x.onclick = () => { S.playing = false; pro.setPlaying(false); goStep(+x.dataset.i); });
  $('#play').textContent = S.playing ? '❚❚' : '▶';
  $('#play').title = S.playing ? 'Pausar' : 'Reproducir el recorrido';
}
$('#prev').onclick = () => { S.playing = false; pro.setPlaying(false); goStep(S.step - 1); };
$('#next').onclick = () => { S.playing = false; pro.setPlaying(false); goStep(S.step + 1); };
$('#play').onclick = () => {
  S.playing = !S.playing;
  if (isPro()) { const n = PSTEPS().length; pro.setPlaying(S.playing); if (S.playing && pro.u >= 1) goStep(S.step >= n - 1 ? 0 : S.step + 1); else renderTimeline(); return; }
  if (S.playing && S.step >= INSIDE.length - 1) goStep(0); else renderTimeline();
};
function renderSlider() {
  const box = $('#slider'), inp = $('#sliderInput'), lab = $('#sliderLabel'), val = $('#sliderVal');
  box.hidden = S.mode !== 'calibre';
  if (box.hidden) return;
  lab.textContent = 'Calibre de la sonda';
  inp.min = 0; inp.max = FR_SIZES.length - 1; inp.step = 1; inp.value = Math.max(0, FR_SIZES.indexOf(S.fr));
  const fmt = () => `${S.fr} Fr ${S.fr <= maxFr(S.ett) ? '· adecuado' : '· demasiado grande'}`;
  val.textContent = fmt();
  inp.oninput = () => { S.fr = FR_SIZES[+inp.value]; syncAw(); val.textContent = fmt(); renderPanel(); };
}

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
const _iv = { pos: new THREE.Vector3(-70, 30, 170), tgt: new THREE.Vector3(-62, 0, 0) };
// Inset de la técnica sin TET: corte sagital de cabeza y cuello (mm), con Yankauer o sonda nasal.
let nas = null;
function nasal() {
  if (nas) return nas;
  const sc = new THREE.Scene(); sc.background = new THREE.Color(0x0c1220); sc.environment = scene.environment;
  sc.add(new THREE.HemisphereLight(0xdfe8ff, 0x1a1420, 0.9));
  const kl = new THREE.DirectionalLight(0xffffff, 1.6); kl.position.set(60, 200, 160); sc.add(kl);
  const an = createAnatomyScene(); sc.add(an.group);
  Object.assign(an.st, { route: 'air', ext: 0, nex: 0, tube: 1, fr: 12, angle: 90, d: 0 });
  // longitud hasta la orofaringe en el trayecto nasal
  let dph = 0; const tmp = new THREE.Vector3();
  for (let s = 0; s < an.lens.air; s += 1) { an.pointAt('air', s, tmp); if (tmp.y < -66) { dph = s; break; } }
  const yM = new THREE.MeshPhysicalMaterial({ color: 0xf2fbff, roughness: 0.1, clearcoat: 0.8 });
  const yc = new THREE.CatmullRomCurve3([[150, -46], [118, -36], [96, -28], [66, -19], [38, -19], [16, -30], [6, -50]].map(p => new THREE.Vector3(p[0], p[1], 4)));
  const yk = new THREE.Mesh(new THREE.TubeGeometry(yc, 80, 3.2, 12), yM); an.body.add(yk);
  nas = { sc, an, dph, yk };
  return nas;
}
function insetSinTet(k, dt, t, u) {
  const { sc, an, dph, yk } = nasal();
  yk.visible = k === 5;
  an.st.tube = k === 8 || k === 9 ? 1 : 0;
  if (k === 8) an.st.d = dph * Math.min(1, u * 1.1);
  if (k === 9) an.st.d = dph * (1 - u);
  if (k === 5) yk.position.x = u < 0.15 ? 60 * (1 - u / 0.15) : u > 0.85 ? 60 * (u - 0.85) / 0.15 : 0;
  an.update(dt, t); an.group.updateMatrixWorld(true);
  return { scene: sc, pos: new THREE.Vector3(46, -24, 330), tgt: new THREE.Vector3(46, -24, 0), fov: 30 };
}
function insetView(k, dt, t, u) {
  if (S.mode === 'sintet') return insetSinTet(k, dt, t, u);
  // estado de la vía aérea según el paso de la técnica
  syncAw();
  const st = aw.st; st.gap = 0; st.mode = 'sup';
  if (k === 0) Object.assign(st, { depth: 0, suck: 0, sec: 1 });
  if (k === 6) Object.assign(st, { depth: Math.min(1, u * 1.1), suck: 0, sec: 1 });
  if (k === 7) Object.assign(st, { depth: 1 - u, suck: Math.min(1, u * 3), sec: 1 - 0.85 * u });
  if (k === 8) Object.assign(st, { depth: 0, suck: 0, sec: 0.15 });
  aw.group.visible = true; aw.setCross(false); aw.group.rotation.z = Math.PI / 2;
  aw.update(dt, t); aw.group.updateMatrixWorld(true);
  return { scene, pos: _iv.pos, tgt: _iv.tgt, fov: 30 };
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
  if (pro.active) { pro.render(renderer, dtReal, t, insetView); requestAnimationFrame(loop); return; }
  tickDentro(dtReal);
  if (aw.group.visible) aw.update(dt, t);
  labelT += dt; if (labelT > 0.25) { labelT = 0; refreshLabels(); }
  controls.update();
  renderer.render(scene, camera);
  updateTags();
  requestAnimationFrame(loop);
}

// ---------------------------------------------------------------------------
// Enlaces directos: #asp-modo-paso-ett(×10)-fr
let routeReady = false;
function syncRoute() {
  if (!routeReady) return;
  const stepish = isPro() || S.mode === 'dentro' ? S.step + 1 : 0;
  writeRoute(['asp', S.mode, stepish, Math.round(S.ett * 10), S.fr]);
}
function applyRoute(r) {
  if (r.brand && ETT.includes(+r.brand / 10)) S.ett = +r.brand / 10;
  if (r.size && FR_SIZES.includes(+r.size)) S.fr = +r.size; else if (r.brand) S.fr = pickFr(S.ett);
  syncAw(); renderTop();
  const mode = MODES.some(m => m.id === r.mode) ? r.mode : S.mode;
  enterMode(mode);
  const st = /^[1-9]\d*$/.test(r.step || '') ? +r.step - 1 : 0;
  if (isPro() && st) startProcedure(st);
  else if (S.mode === 'dentro' && st) goStep(st, true);
}

S.fr = pickFr(S.ett); syncAw();
renderTop();
enterMode('materiales');
applyRoute(readRoute('asp'));
routeReady = true; syncRoute();
$('#panelToggle').onclick = () => document.body.classList.toggle('panel-collapsed');
window.__atlas = { pro, S, setMode, goStep, route: () => applyRoute(readRoute('asp')), aw };
requestAnimationFrame(ts => { $('#loading').classList.add('done'); loop(ts); });
