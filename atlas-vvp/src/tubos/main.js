// Módulo: toma de muestras de sangre venosa: orden de llenado, llenado y mezcla de los tubos (EFLM-COLABIOCLI 2018).
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { MODES, TUBES, CARRY, CARRY_CHIPS, KEY, STEPS, SRC, DISCLAIMER } from './data.js';
import { createLineupScene, createCarryScene, createFillScene, makeTube } from './tubes.js';
import { buildTubosProcedure, DRAW } from './procedure.js';
import { createConsequenceScene, ERRORS } from './consec.js';
import { createProcedureView } from '../shared/procedure.js';
import { readRoute, writeRoute, linkButtonHTML, bindLinkButton, verifHTML } from '../route.js';
import { fitCamera, viewLayout } from '../shared/layout.js';

const $ = s => document.querySelector(s);
const ease = t => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const n1 = v => String(Math.round(v * 10) / 10).replace('.', ',');
const TB = id => TUBES.find(t => t.id === id);

const canvas = $('#scene');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.05;
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
const scene = new THREE.Scene(); scene.background = new THREE.Color(0x0c1220);
const pmrem = new THREE.PMREMGenerator(renderer);
scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
const camera = new THREE.PerspectiveCamera(35, 1, 0.2, 3000);
const controls = new OrbitControls(camera, canvas);
controls.enableDamping = true; controls.dampingFactor = 0.08;
scene.add(new THREE.HemisphereLight(0xdfe8ff, 0x1a1420, 0.85));
const key = new THREE.DirectionalLight(0xffffff, 1.6); key.position.set(40, 120, 90); key.castShadow = true;
Object.assign(key.shadow.camera, { left: -60, right: 60, top: 60, bottom: -60, near: 10, far: 400 }); key.shadow.mapSize.set(2048, 2048);
scene.add(key);
const rim = new THREE.DirectionalLight(0x7fd8ff, 0.8); rim.position.set(-80, 30, -60); scene.add(rim);
const floor = new THREE.Mesh(new THREE.CircleGeometry(60, 64), new THREE.MeshStandardMaterial({ color: 0x182235, roughness: 0.95 })); floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; scene.add(floor);

const S = { err: 'coag', mode: 'tubos', sel: 'citrato', carry: 'edta', fill: 100, step: 0, playing: false };
const line = createLineupScene(); scene.add(line.group);
const carry = createCarryScene(); scene.add(carry.group);
const fillS = createFillScene(); scene.add(fillS.group); fillS.group.position.y = 7;
const cons = createConsequenceScene(); scene.add(cons.group);

// ventana de la técnica: gradilla con los tubos de esta toma y su llenado
const insetScene = new THREE.Scene(); insetScene.background = new THREE.Color(0x0c1220); insetScene.environment = scene.environment;
insetScene.add(new THREE.HemisphereLight(0xdfe8ff, 0x1a1420, 1));
{ const kl = new THREE.DirectionalLight(0xffffff, 1.4); kl.position.set(20, 60, 50); insetScene.add(kl); }
const mini = DRAW.map((id, i) => { const t = makeTube(TB(id)); t.group.position.set(-7.5 + i * 5, 0, 0); insetScene.add(t.group); return t; });
const ring = new THREE.Mesh(new THREE.TorusGeometry(1.4, 0.09, 8, 40), new THREE.MeshBasicMaterial({ color: 0x5eead4 })); ring.rotation.x = Math.PI / 2; insetScene.add(ring);

const pro = createProcedureView({ canvas });
let procP = null;
const PSTEPS = () => pro.P?.steps || [];
const isPro = () => S.mode === 'tecnica';
let procReq = 0;
async function startProcedure(step = 0) {
  const my = ++procReq;
  if (!procP) procP = buildTubosProcedure({ steps: STEPS });
  const P = await procP;
  if (my !== procReq || !isPro()) return;
  pro.start(P, { step, onDone: () => { if (S.playing) setTimeout(() => { if (!S.playing || !isPro()) return; if (S.step < PSTEPS().length - 1) goStep(S.step + 1); else { S.playing = false; pro.setPlaying(false); renderTimeline(); } }, 1200); } });
  S.step = step; pro.setPlaying(S.playing);
  renderTimeline(); renderPanel(); syncRoute();
}
function goStep(i, instant = false) {
  if (!isPro()) return;
  S.step = Math.max(0, Math.min(PSTEPS().length - 1, i));
  pro.go(S.step, instant); pro.unfreeze();
  renderTimeline(); renderPanel(); syncRoute();
}

let fly = null;
function flyTo(pos, target, dur = 1.2) { fly = { p0: camera.position.clone(), t0: controls.target.clone(), p1: new THREE.Vector3(...pos), t1: new THREE.Vector3(...target), t: 0, dur }; }
const CAM = { tubos: [[2, 30, 58], [1, 6, 2]], arrastre: [[1, 4, 17], [1.5, 0, 0]], llenado: [[0, 9, 20], [0, 7, 0]], errores: [[0, 11, 27], [0, 5, 0]] };

function applyScene() {
  line.group.visible = S.mode === 'tubos';
  carry.group.visible = S.mode === 'arrastre';
  fillS.group.visible = S.mode === 'llenado';
  cons.group.visible = S.mode === 'errores';
  if (S.mode === 'errores') cons.setError(S.err);
  floor.visible = S.mode !== 'tecnica';
  if (S.mode === 'tubos') line.select(S.sel);
  if (S.mode === 'arrastre') { const c = CARRY[S.carry]; carry.st.a = c.a; carry.st.b = c.b; carry.st.t = 0; }
  if (S.mode === 'llenado') { fillS.st.fill = S.fill / 100; fillS.st.t = 0; }
}
function enterMode(id) {
  S.mode = id; S.step = 0;
  if (!isPro() && pro.active) pro.stop();
  controls.minDistance = 4; controls.maxDistance = 400;
  if (CAM[id]) { flyTo(...CAM[id], 0.01); camera.position.copy(fly.p1); controls.target.copy(fly.t1); fly = null; }
  applyScene();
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
// Etiquetas
const tagsEl = $('#tags'); let tags = [];
function currentLabels() {
  if (S.mode === 'tubos') return line.labels();
  if (S.mode === 'arrastre') return carry.labels();
  if (S.mode === 'llenado') return fillS.labels();
  if (S.mode === 'errores') return cons.labels();
  return [];
}
function renderTags() {
  tagsEl.innerHTML = ''; tags = [];
  for (const [name, w, cls] of currentLabels()) {
    const el = document.createElement('div'); el.className = 'lane-tag anat' + (cls === 'warn' ? ' warn' : cls === 'ok' ? ' ok' : ''); el.innerHTML = `<b>${esc(name)}</b>`;
    tagsEl.appendChild(el); tags.push({ el, world: w.clone(), name, cls });
  }
}
function refreshLabels() {
  const Ls = currentLabels();
  if (Ls.length !== tags.length || Ls.some(([n, , c], i) => n !== tags[i].name || (c || '') !== (tags[i].cls || ''))) { renderTags(); return; }
  Ls.forEach(([, w], i) => tags[i].world.copy(w));
}
const pv = new THREE.Vector3();
function updateTags() {
  const r = canvas.getBoundingClientRect();
  for (const t of tags) {
    pv.copy(t.world).project(camera);
    t.el.style.transform = `translate(${(pv.x * 0.5 + 0.5) * r.width}px, ${(-pv.y * 0.5 + 0.5) * r.height}px)`;
    t.el.style.display = pv.z < 1 ? '' : 'none';
  }
}

// selección de un tubo con clic (sin arrastre)
const ray = new THREE.Raycaster(), mouse = new THREE.Vector2(); let downAt = null;
canvas.addEventListener('pointerdown', e => { downAt = [e.clientX, e.clientY]; });
canvas.addEventListener('pointerup', e => {
  if (!downAt || S.mode !== 'tubos') return;
  if (Math.hypot(e.clientX - downAt[0], e.clientY - downAt[1]) > 5) return;
  const r = canvas.getBoundingClientRect();
  mouse.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
  ray.setFromCamera(mouse, camera);
  const hit = ray.intersectObject(line.group, true).find(h => h.object.userData.tube);
  if (hit) selectTube(hit.object.userData.tube);
});
function selectTube(id) { S.sel = id; line.select(id); renderPanel(); renderTags(); syncRoute(); }

// ---------------------------------------------------------------------------
// UI
function renderTop() {
  $('#gauges').innerHTML = '';
  const b = $('#brands');
  if (S.mode === 'arrastre') {
    b.hidden = false;
    b.innerHTML = CARRY_CHIPS.map(([k, l]) => `<button class="chip ${k === S.carry ? 'active' : ''}" data-c="${k}">${esc(l)}</button>`).join('');
    b.querySelectorAll('button').forEach(x => x.onclick = () => { S.carry = x.dataset.c; applyScene(); renderTop(); renderPanel(); renderTags(); syncRoute(); });
    return;
  }
  if (S.mode === 'errores') {
    b.hidden = false;
    b.innerHTML = Object.entries(ERRORS).map(([k, e]) => `<button class="chip ${k === S.err ? 'active' : ''}" data-e="${k}">${esc(e.chip)}</button>`).join('');
    b.querySelectorAll('button').forEach(x => x.onclick = () => { S.err = x.dataset.e; applyScene(); renderTop(); renderPanel(); renderTags(); syncRoute(); });
    return;
  }
  b.hidden = true;
  $('#gauges').innerHTML = `<span class="frlab">${S.mode === 'tecnica' ? 'Sistema cerrado al vacío · EFLM-COLABIOCLI 2018' : 'Colores de tapa habituales · verificar con el laboratorio local'}</span>`;
}
function renderNav() {
  $('#nav').innerHTML = MODES.map((m, i) => `
    <button class="mode ${m.id === S.mode ? 'active' : ''}" data-m="${m.id}">
      <span class="idx">${i + 1}</span>
      <span class="txt"><b>${esc(m.label)}</b><small>${esc(m.escala)} · ${esc(m.unidad)}</small><em>${esc(m.pregunta)}</em></span>
    </button>`).join('');
  document.querySelectorAll('#nav .mode').forEach(b => b.onclick = () => setMode(b.dataset.m));
}
const keyCard = () => `<div class="card"><div class="eyebrow">Números clave</div><ul class="feat">${KEY.map(([a, b]) => `<li><b>${esc(a)}</b><span>${esc(b)}</span></li>`).join('')}</ul></div>`;
const orderList = () => `<div class="card"><div class="eyebrow">Orden de llenado (EFLM)</div><ol class="order">${TUBES.filter((t, i, a) => a.findIndex(x => x.n === t.n) === i).map(t => {
  const same = TUBES.filter(x => x.n === t.n);
  return `<li>${same.map(x => `<button class="tb ${x.id === S.sel ? 'active' : ''}" data-t="${x.id}"><span class="sw" style="background:${x.cap}"></span>${esc(x.corto)}</button>`).join('')}</li>`;
}).join('')}</ol></div>`;
function fillCard() {
  const f = S.fill / 100, r = 9 * f, ok = f >= 0.9;
  return `<div class="card step"><div class="eyebrow">Tubo de citrato · llenado ${S.fill} %</div>
    <p class="big ${ok ? '' : 'bad'}"><b>${n1(r)} : 1</b> sangre : citrato ${ok ? '✓' : '✗'}</p>
    <p class="why"><b>Por qué:</b> ${ok ? 'Con el tubo lleno hasta la marca la proporción es 9:1: el citrato justo para atrapar el calcio de esa sangre. El laboratorio agrega luego una cantidad fija de calcio y mide el tiempo de coagulación.' : 'Con menos sangre sobra citrato: atrapa también el calcio que agrega el laboratorio y diluye el plasma. Resultado: TP y TTPa falsamente prolongados. La EFLM desaconseja tubos llenados a menos del 90 %.'}</p></div>`;
}
function gasCard() {
  return `<details class="card gas"><summary><b>¿Y la jeringa de gases?</b> No es parte de esta secuencia</summary>
    <ul class="feat"><li><b>Punción arterial</b><span>Se toma solo la jeringa heparinizada. Los demás exámenes van por punción venosa.</span></li>
    <li><b>Gases venosos con otros tubos</b><span>La jeringa al final, después de todos los tubos. Soltar la ligadura al primer reflujo, sin burbujas y analizar antes de 30 min. Algunos laboratorios usan tubo verde, en el lugar de la heparina: revisa tu centro.</span></li>
    <li><b>Con línea arterial</b><span>1) Descarte (≥ 3 veces el volumen muerto del catéter) · 2) tubos, coagulación primero · 3) jeringa de gases al final.</span></li></ul>
    <p class="why"><b>Por qué al final:</b> la jeringa trae heparina; si va antes, puede contaminar los tubos siguientes y alterar la coagulación.</p>
    <p class="hint">No hay norma internacional para este orden: sigue el protocolo de tu centro.</p></details>`;
}
function renderPanel() {
  const m = S.mode;
  $('#panelHead').innerHTML = `<div class="eyebrow">Procedimiento · toma de muestras</div><h2>Toma de muestras de sangre</h2><p class="prod">${m === 'tecnica' ? 'Punción venosa con sistema al vacío' : 'Tubos al vacío: orden, llenado y mezcla'}</p>`;
  let h = '';
  if (m === 'tubos') {
    const t = TB(S.sel);
    h += `<div class="card step"><div class="eyebrow">Posición ${t.n} · tapa ${esc(t.corto.toLowerCase())}</div><h3>${esc(t.nombre)}</h3>
      <ul class="feat"><li><b>Aditivo</b><span>${esc(t.aditivo)}</span></li><li><b>Cómo actúa</b><span>${esc(t.accion)}</span></li><li><b>Exámenes</b><span>${esc(t.usos)}</span></li></ul>
      <p class="why"><b>Por qué en este lugar:</b> ${esc(t.porque)}</p></div>`;
    h += orderList();
    h += gasCard();
    h += `<p class="hint">Toca un tubo en la escena o en la lista. Los colores de tapa son los habituales (OMS 2010), pero cambian según el fabricante: manda la etiqueta y el laboratorio local.</p>`;
  }
  if (m === 'arrastre') {
    const c = CARRY[S.carry];
    h += `<div class="card step"><div class="eyebrow">${c.ok ? 'Orden correcto' : 'Error de orden'} · ${esc(TB(c.a).corto)} → ${esc(TB(c.b).corto)}</div>
      ${c.res ? `<p class="big bad"><b>${esc(c.res)}</b> en el tubo de ${esc(TB(c.b).corto.toLowerCase())}</p>` : '<p class="big"><b>Sin efecto clínico</b> ✓</p>'}
      <p class="why"><b>Por qué:</b> ${esc(c.d)}</p></div>`;
    h += `<div class="card"><div class="eyebrow">Cómo ocurre</div><p>La aguja posterior del holder perfora el tapón de cada tubo. Al sacar un tubo puede quedar en ella una gota de sangre con aditivo, que entra al tubo siguiente. Por eso el orden pone primero los tubos más sensibles y al final los que más contaminan.</p>
      <p class="hint">La EFLM revisó los estudios y concluye que la contaminación sí ocurre cuando no se respeta el orden, sobre todo en condiciones no ideales.</p></div>`;
  }
  if (m === 'errores') {
    const E = ERRORS[S.err];
    h += `<div class="card step"><div class="eyebrow">Mismo tubo · ${esc(E.tiempo)}</div><h3>${esc(E.titulo)}</h3><p>${esc(E.que)}</p></div>`;
    h += `<div class="card"><div class="eyebrow">Lo que informaría el laboratorio</div><ul class="feat">${E.efecto.map(([a, f, d]) => `<li><b>${esc(f)} ${esc(a)}</b><span>${esc(d)}</span></li>`).join('')}</ul><p class="hint">Un resultado falso puede llevar a decisiones equivocadas, como tratar un potasio que en realidad es normal.</p></div>`;
    h += `<div class="card note"><b>Cómo evitarlo:</b> ${esc(E.evitar)}</div>`;
    h += `<p class="hint">Izquierda: técnica correcta. Derecha: con el error. Cambia el error arriba.</p>`;
  }
  if (m === 'llenado') {
    h += fillCard();
    h += `<div class="card"><div class="eyebrow">Mezcla por inversión</div><p>Una inversión = girar el tubo 180° y volver. EFLM: <b>1 inversión</b> apenas se saca cada tubo y <b>4 más</b> al terminar la toma: 5 en total, o lo que indique el fabricante. Siempre suave: agitar rompe glóbulos rojos (hemólisis).</p><p class="big">Inversiones en la animación: <b id="invCount">0</b> / 5</p></div>`;
    h += `<p class="hint">Mueve el control: simula un tubo que perdió vacío o la sangre que queda en el alargador de una mariposa.</p>`;
  }
  if (m === 'tecnica') {
    const s = PSTEPS()[S.step];
    if (s) h += `<div class="card step"><div class="eyebrow">Técnica · paso ${S.step + 1} de ${PSTEPS().length}</div><h3>${esc(s.t)}</h3><p>${esc(s.d)}</p><p class="why"><b>Por qué:</b> ${esc(s.porque)}</p></div>`;
    h += keyCard();
    h += `<p class="hint">Simulador esquemático. Arrastra para girar; la ventana superior muestra el orden de llenado de esta toma.</p>`;
  }
  $('#panelBody').innerHTML = h;
  document.querySelectorAll('#panelBody .tb').forEach(b => b.onclick = () => selectTube(b.dataset.t));
  $('#panelFoot').innerHTML = `<a href="${SRC.eflm}" target="_blank" rel="noopener">EFLM-COLABIOCLI 2018 ↗</a> · <a href="${SRC.orden}" target="_blank" rel="noopener">EFLM · orden de llenado ↗</a> · <a href="${SRC.oms}" target="_blank" rel="noopener">OMS 2010 ↗</a><details class="note"><summary>Sobre este modelo y sus fuentes</summary><p>${esc(DISCLAIMER)}</p>${verifHTML()}</details>${linkButtonHTML()}`;
  bindLinkButton(); syncRoute();
}
function renderTimeline() {
  const tl = $('#timeline');
  const steps = isPro() ? PSTEPS() : null;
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
  if (!isPro()) return;
  S.playing = !S.playing;
  const n = PSTEPS().length; pro.setPlaying(S.playing);
  if (S.playing && pro.u >= 1) goStep(S.step >= n - 1 ? 0 : S.step + 1); else renderTimeline();
};
function renderSlider() {
  const box = $('#slider'), inp = $('#sliderInput'), lab = $('#sliderLabel'), val = $('#sliderVal');
  box.hidden = S.mode !== 'llenado';
  if (box.hidden) return;
  lab.textContent = 'Llenado del tubo de citrato';
  inp.min = 50; inp.max = 100; inp.step = 5; inp.value = S.fill;
  const fmt = () => `${S.fill} % ${S.fill >= 90 ? '· aceptable' : '· insuficiente'}`;
  val.textContent = fmt();
  inp.oninput = () => { S.fill = +inp.value; fillS.st.fill = S.fill / 100; fillS.st.t = 0; val.textContent = fmt(); renderPanel(); };
}

// ---------------------------------------------------------------------------
const _ip = new THREE.Vector3(0, 9, 30), _it = new THREE.Vector3(0, 4.5, 0);
function insetView(k, dt) {
  const st = procP && pro.P?.state;
  if (st) mini.forEach((t, i) => { t.setBlood(st.fills[i]); });
  const cur = st ? st.cur : -1;
  ring.visible = cur >= 0; if (cur >= 0) ring.position.set(-7.5 + cur * 5, 0.05, 0);
  return { scene: insetScene, pos: _ip, tgt: _it, fov: 30 };
}

// ---------------------------------------------------------------------------
const timer = new THREE.Timer();
let labelT = 0, lastSize = '', panelT = 0, lastInv = -1, lastPhase = '';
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
  if (pro.active) { pro.render(renderer, dtReal, t, insetView); requestAnimationFrame(loop); return; }
  if (S.mode === 'arrastre') carry.update(dt);
  if (S.mode === 'errores') cons.update(dtReal);
  if (S.mode === 'llenado') {
    fillS.update(dt);
    if (fillS.st.inv !== lastInv || fillS.st.phase !== lastPhase) { lastInv = fillS.st.inv; lastPhase = fillS.st.phase; const el = $('#invCount'); if (el) el.textContent = lastInv; }
  }
  labelT += dt; if (labelT > 0.2) { labelT = 0; refreshLabels(); }
  controls.update();
  renderer.render(scene, camera);
  updateTags();
  requestAnimationFrame(loop);
}

// ---------------------------------------------------------------------------
// Enlaces directos: #tubos-modo-paso-tubo|escenario-llenado
let routeReady = false;
function syncRoute() {
  if (!routeReady) return;
  const x = S.mode === 'tubos' ? S.sel : S.mode === 'arrastre' ? S.carry : S.mode === 'errores' ? S.err : '';
  writeRoute(['tubos', S.mode, isPro() ? S.step + 1 : 0, x, S.mode === 'llenado' ? S.fill : '']);
}
function applyRoute(rt) {
  const mode = MODES.some(m => m.id === rt.mode) ? rt.mode : S.mode;
  if (rt.brand && TUBES.some(t => t.id === rt.brand)) S.sel = rt.brand;
  if (rt.brand && CARRY[rt.brand]) S.carry = rt.brand;
  if (rt.brand && ERRORS[rt.brand]) S.err = rt.brand;
  if (/^\d+$/.test(rt.size || '') && +rt.size >= 50 && +rt.size <= 100) S.fill = Math.round(+rt.size / 5) * 5;
  enterMode(mode);
  const st = /^[1-9]\d*$/.test(rt.step || '') ? +rt.step - 1 : 0;
  if (isPro() && st) startProcedure(st);
}

enterMode('tubos');
applyRoute(readRoute('tubos'));
routeReady = true; syncRoute();
$('#panelToggle').onclick = () => document.body.classList.toggle('panel-collapsed');
window.__atlas = { pro, S, setMode, goStep, route: () => applyRoute(readRoute('tubos')), line, carry, fillS, cons };
requestAnimationFrame(ts => { $('#loading').classList.add('done'); loop(ts); });
