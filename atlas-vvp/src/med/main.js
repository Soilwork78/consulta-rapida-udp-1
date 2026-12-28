// Módulo: administración de medicamentos por vía subcutánea, intramuscular y endovenosa.
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { MODES, NEEDLES, ROUTE_CHIPS, ROUTE_GEOM, ROUTES, KEY, ABSORB, SRC, DISCLAIMER } from './data.js';
import { createTissueScene } from './tissue.js';
import { createKitScene } from './kit.js';
import { createSyringeScene, PARTS, TYPES } from './syringe.js';
import { buildMedProcedure } from './procedure.js';
import { createMedConsequenceScene, MED_ERRORS, MED_SRC, boloChart } from './consec.js';
import { createProcedureView, seg } from '../shared/procedure.js';
import { readRoute, writeRoute, linkButtonHTML, bindLinkButton, verifHTML } from '../route.js';
import { fitCamera, viewLayout } from '../shared/layout.js';

const $ = s => document.querySelector(s);
const ease = t => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const n1 = v => String(Math.round(v * 10) / 10).replace('.', ',');

const canvas = $('#scene');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.05;
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
const scene = new THREE.Scene(); scene.background = new THREE.Color(0x0c1220);
const pmrem = new THREE.PMREMGenerator(renderer);
scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
const camera = new THREE.PerspectiveCamera(35, 1, 0.5, 6000);
const controls = new OrbitControls(camera, canvas);
controls.enableDamping = true; controls.dampingFactor = 0.08;
scene.add(new THREE.HemisphereLight(0xdfe8ff, 0x1a1420, 0.8));
const key = new THREE.DirectionalLight(0xffffff, 1.6); key.position.set(60, 200, 160); key.castShadow = true;
Object.assign(key.shadow.camera, { left: -160, right: 160, top: 160, bottom: -160, near: 10, far: 600 }); key.shadow.mapSize.set(2048, 2048);
scene.add(key);
const rim = new THREE.DirectionalLight(0x7fd8ff, 0.8); rim.position.set(-120, 40, -100); scene.add(rim);

const S = { err: 'imcorta', kitView: 'partes', vol: 0.5, ex: 0, mode: 'jeringa', capRoute: 'sc90', abRoute: 'im', tecRoute: 'sc', fat: 14, step: 0, playing: false };
const kit = createKitScene(); scene.add(kit.group);
const syr = createSyringeScene(); scene.add(syr.group);
const tis = createTissueScene(); scene.add(tis.group);
const cons = createMedConsequenceScene(); scene.add(cons.group); cons.group.visible = false;
// segunda instancia del tejido para la ventana "dentro del cuerpo" de la técnica
const insetScene = new THREE.Scene(); insetScene.background = new THREE.Color(0x0c1220); insetScene.environment = scene.environment;
insetScene.add(new THREE.HemisphereLight(0xdfe8ff, 0x1a1420, 0.9));
{ const kl = new THREE.DirectionalLight(0xffffff, 1.6); kl.position.set(60, 200, 160); insetScene.add(kl); }
const tin = createTissueScene(); insetScene.add(tin.group);

const pro = createProcedureView({ canvas });
const procs = {};
const PSTEPS = () => pro.P?.steps || [];
const isPro = () => S.mode === 'tecnica';
let procReq = 0;
async function startProcedure(step = 0) {
  const my = ++procReq, r = S.tecRoute;
  if (!procs[r]) procs[r] = buildMedProcedure({ route: r, steps: ROUTES[r].steps });
  const P = await procs[r];
  if (my !== procReq || !isPro()) return;
  pro.start(P, { step, onDone: () => { if (S.playing) setTimeout(() => { if (!S.playing || !isPro()) return; if (S.step < PSTEPS().length - 1) goStep(S.step + 1); else { S.playing = false; pro.setPlaying(false); renderTimeline(); } }, 1200); } });
  S.step = step; pro.setPlaying(S.playing);
  renderTimeline(); renderPanel(); syncRoute();
}

let fly = null;
function flyTo(pos, target, dur = 1.4) { fly = { p0: camera.position.clone(), t0: controls.target.clone(), p1: new THREE.Vector3(...pos), t1: new THREE.Vector3(...target), t: 0, dur }; }
const KITCAM = { partes: [[-8, 185, 150], [-8, 0, 8]], tipos: [[38, 600, 60], [38, 0, 2]], agujas: [[0, 215, 175], [6, 0, -6]] };
const CAM = { jeringa: KITCAM.partes, capas: [[0, -8, 118], [0, -12, 0]], absorcion: [[0, -8, 118], [0, -12, 0]], errores: [[9, 4, 138], [9, -8, 0]] };
ROUTE_CHIPS.errores = Object.entries(MED_ERRORS).map(([k, e]) => [k, e.chip]);

function goStep(i, instant = false) {
  if (!isPro()) return;
  S.step = Math.max(0, Math.min(PSTEPS().length - 1, i));
  pro.go(S.step, instant); pro.unfreeze();
  renderTimeline(); renderPanel(); syncRoute();
}

function applyScene() {
  kit.group.visible = S.mode === 'jeringa' && S.kitView === 'agujas';
  syr.group.visible = S.mode === 'jeringa' && S.kitView !== 'agujas';
  if (syr.group.visible) syr.setView(S.kitView);
  tis.group.visible = S.mode === 'capas' || S.mode === 'absorcion';
  cons.group.visible = S.mode === 'errores' && (S.err !== 'imcorta' || clipShut); // IM con aguja corta: se muestra el video en lugar del 3D
  if (S.mode === 'errores') cons.setError(S.err);
  if (S.mode === 'capas') Object.assign(tis.st, { route: S.capRoute, fat: S.fat, ins: 1, dose: 0.7, zt: 0, track: 0, absorb: false, show: true, showAngle: true, syr: true });
  if (S.mode === 'absorcion') { Object.assign(tis.st, { route: S.abRoute, fat: 14, ins: 1, dose: S.abRoute === 'ev' ? 0 : 0.8, zt: 0, track: 0, absorb: true, show: true, showAngle: false, syr: false }); tis.resetAbsorb(); abT = 0; }
}
function enterMode(id) {
  S.mode = id; S.step = 0;
  if (!isPro() && pro.active) pro.stop();
  controls.minDistance = 10; controls.maxDistance = 1200;
  const cm = id === 'jeringa' ? KITCAM[S.kitView] : CAM[id];
  if (cm) { flyTo(...cm, 0.01); if (fly) { camera.position.copy(fly.p1); controls.target.copy(fly.t1); fly = null; } }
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
  if (S.mode === 'jeringa') return S.kitView === 'agujas' ? kit.labels() : syr.labels();
  if (S.mode === 'errores') return S.err === 'imcorta' && !clipShut ? [] : cons.labels();
  if (S.mode === 'capas' || S.mode === 'absorcion') {
    const L = tis.labels();
    if (S.mode === 'capas') { const ti = tis.tipInfo(); L.push([(ti.ok ? '✓ ' : '✗ ') + 'Punta: ' + ti.nombre, tis.tipPos().add(new THREE.Vector3(3, -1, 0)), ti.ok ? 'ok' : 'warn']); }
    return L;
  }
  return [];
}
function renderTags() {
  tagsEl.innerHTML = ''; tags = [];
  for (const [name, w, cls] of currentLabels()) {
    const el = document.createElement('div'); el.className = 'lane-tag anat' + (cls === 'warn' ? ' warn' : cls === 'ok' ? ' ok' : ''); el.innerHTML = `<b>${esc(name)}</b>`;
    tagsEl.appendChild(el); tags.push({ el, world: w.clone(), name });
  }
}
function refreshLabels() {
  const Ls = currentLabels();
  if (Ls.length !== tags.length || Ls.some(([n], i) => n !== tags[i].name)) { renderTags(); return; }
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

// ---------------------------------------------------------------------------
// UI
function renderTop() {
  $('#gauges').innerHTML = '';
  const chips = ROUTE_CHIPS[S.mode];
  const b = $('#brands');
  if (!chips) { b.hidden = true; $('#gauges').innerHTML = '<span class="frlab">Escala 1:1 · colores de cono ISO 6009</span>'; return; }
  b.hidden = false;
  const cur = S.mode === 'errores' ? S.err : S.mode === 'jeringa' ? S.kitView : S.mode === 'capas' ? S.capRoute : S.mode === 'absorcion' ? S.abRoute : S.tecRoute;
  b.innerHTML = chips.map(([k, l]) => `<button class="chip ${k === cur ? 'active' : ''}" data-r="${k}">${esc(l)}</button>`).join('');
  b.querySelectorAll('button').forEach(x => x.onclick = () => {
    const r = x.dataset.r;
    if (S.mode === 'errores') S.err = r; else if (S.mode === 'jeringa') { S.kitView = r; const c = KITCAM[r]; flyTo(c[0], c[1], 1.1); } else if (S.mode === 'capas') S.capRoute = r; else if (S.mode === 'absorcion') S.abRoute = r; else S.tecRoute = r;
    applyScene(); renderTop(); renderPanel(); renderSlider(); renderTags();
    if (isPro()) { S.playing = false; pro.stop(); startProcedure(0); }
    syncRoute();
  });
}
const VIAS = [['im', 'Intramuscular', 'ventroglúteo · técnica en Z'], ['sc', 'Subcutánea', 'abdomen · pliegue'], ['ev', 'Endovenosa', 'bolo por VVP']];
function renderNav() {
  let i = 0, h = '';
  for (const m of MODES) {
    if (m.id !== 'tecnica') {
      h += `<button class="mode ${m.id === S.mode ? 'active' : ''}" data-m="${m.id}"><span class="idx">${++i}</span><span class="txt"><b>${esc(m.label)}</b><small>${esc(m.escala)} · ${esc(m.unidad)}</small><em>${esc(m.pregunta)}</em></span></button>`;
      continue;
    }
    h += `<div class="navgroup">Vías de administración</div>`;
    for (const [r, l, sub] of VIAS) {
      const on = S.mode === 'tecnica' && S.tecRoute === r;
      h += `<button class="mode sub ${on ? 'active' : ''}" data-m="tecnica" data-r="${r}"><span class="idx">${++i}</span><span class="txt"><b>${esc(l)}</b><small>${esc(sub)}</small><em>¿Cómo se administra correctamente?</em></span></button>`;
    }
  }
  $('#nav').innerHTML = h;
  document.querySelectorAll('#nav .mode').forEach(b => b.onclick = () => {
    const r = b.dataset.r;
    if (!r) return setMode(b.dataset.m);
    if (S.mode === 'tecnica') { if (r === S.tecRoute) return; S.tecRoute = r; S.playing = false; pro.stop(); renderNav(); renderTop(); startProcedure(0); return; }
    S.tecRoute = r; setMode('tecnica');
  });
}
const keyCard = r => `<div class="card"><div class="eyebrow">Números clave · ${esc(ROUTES[r].nombre)}</div><ul class="feat">${KEY[r].map(([a, b]) => `<li><b>${esc(a)}</b><span>${esc(b)}</span></li>`).join('')}</ul></div>`;
function capasCard() {
  const ti = tis.tipInfo(), g = ti.g, r = S.capRoute;
  let why = '';
  if (r === 'ev') why = 'La cánula queda dentro de la luz de la vena: el fármaco entra directo a la circulación, sin fase de absorción.';
  else if (ti.ok && r === 'im') why = 'La aguja atravesó la grasa y la fascia: el fármaco queda en el músculo, muy irrigado.';
  else if (ti.ok) why = 'La punta quedó en la grasa: absorción lenta y sostenida, como se busca en la vía SC.';
  else if (r === 'im') why = `La aguja de ${g.len} mm no alcanza el músculo: el fármaco queda en la grasa, se absorbe distinto e irrita. Con más tejido subcutáneo se necesita una aguja más larga (38 mm en ventroglúteo; en deltoides, 25–38 mm sobre 70 kg, CDC).`;
  else if (ti.layer === 'mus' || ti.layer === 'fas') why = 'La punta llegó al músculo: absorción más rápida e impredecible y más dolor. Con poca grasa se usa 45° y pliegue cutáneo.';
  else why = 'La punta quedó demasiado superficial (dermis): el fármaco forma una pápula y se absorbe mal.';
  return `<div class="card step"><div class="eyebrow">${esc(g.nombre)} · aguja ${g.g} G de ${g.len} mm</div>
    <p class="big ${ti.ok ? '' : 'bad'}"><b>${r === 'ev' ? 'En la vena' : n1(ti.depth) + ' mm'}</b> · ${esc(ti.nombre)} ${ti.ok ? '✓' : '✗'}</p>
    ${r !== 'ev' ? `<p class="hint">Profundidad de la punta = largo × seno del ángulo = ${g.len} × sen ${g.ang}° = ${n1(ti.depth)} mm.</p>` : ''}
    <p class="why"><b>Por qué:</b> ${esc(why)}</p></div>`;
}
// curvas ilustrativas de concentración plasmática (modelo de un compartimento)
function chartSVG(tNow) {
  const W = 300, H = 150, T = 12, ke = 0.25;
  const curve = ka => { const pts = []; for (let i = 0; i <= 60; i++) { const t = i / 60 * T; const c = ka > 20 ? Math.exp(-ke * t) : (ka / (ka - ke)) * (Math.exp(-ke * t) - Math.exp(-ka * t)); pts.push([30 + t / T * (W - 40), H - 22 - c * (H - 40)]); } return pts.map((p, i) => (i ? 'L' : 'M') + p[0].toFixed(1) + ' ' + p[1].toFixed(1)).join(' '); };
  const col = { ev: '#ff6b7a', im: '#7dd3fc', sc90: '#ffd166' };
  const ka = { ev: 99, im: 1.6, sc90: 0.45 };
  const x = 30 + Math.min(T, tNow) / T * (W - 40);
  return `<svg viewBox="0 0 ${W} ${H}" class="abchart" role="img" aria-label="Curvas ilustrativas de concentración en sangre según la vía">
    <line x1="30" y1="${H - 22}" x2="${W - 8}" y2="${H - 22}" stroke="#4b5b72"/><line x1="30" y1="10" x2="30" y2="${H - 22}" stroke="#4b5b72"/>
    <text x="34" y="18" fill="#9fb0c6" font-size="9">concentración en sangre</text><text x="${W - 10}" y="${H - 8}" fill="#9fb0c6" font-size="9" text-anchor="end">tiempo →</text>
    ${['sc90', 'im', 'ev'].map(r => `<path d="${curve(ka[r])}" fill="none" stroke="${col[r]}" stroke-width="${r === S.abRoute ? 3 : 1.4}" opacity="${r === S.abRoute ? 1 : 0.45}"/>`).join('')}
    <line x1="${x}" y1="10" x2="${x}" y2="${H - 22}" stroke="#ffffff" stroke-dasharray="3 3" opacity="0.7"/>
  </svg><div class="legend"><span><i style="background:#ff6b7a"></i>EV</span><span><i style="background:#7dd3fc"></i>IM</span><span><i style="background:#ffd166"></i>SC</span></div>`;
}
// Video de introducción flotante (IM con aguja corta): se ve con el panel abierto o cerrado
let clipEl = null, clipShut = false;
function updateClip() {
  const want = S.mode === 'errores' && S.err === 'imcorta' && !clipShut;
  if (!want) { if (clipEl) clipEl.hidden = true; return; }
  if (!clipEl) {
    clipEl = document.createElement('div'); clipEl.id = 'vclipFloat';
    clipEl.innerHTML = `<video src="assets/video/im-aguja-corta.mp4" poster="assets/video/im-aguja-corta.jpg" muted playsinline preload="auto" title="Toca para repetir"></video><p>✓ Aguja larga: llega al músculo · ✗ Aguja corta: queda en la grasa <small>Ilustración esquemática generada con IA · toca para repetir</small></p>`;
    document.body.appendChild(clipEl);
    const v = clipEl.querySelector('video');
    v.onerror = () => { clipShut = true; clipEl.hidden = true; applyScene(); renderTags(); }; // sin video (versión sin conexión): vuelve el 3D
    v.onended = () => { if (+v.dataset.n < 3) { v.dataset.n = +v.dataset.n + 1; v.currentTime = 0; v.play().catch(() => {}); } };
    v.onclick = () => playClip();
  }
  if (clipEl.hidden !== false || !clipEl.dataset.on) { clipEl.hidden = false; clipEl.dataset.on = '1'; playClip(); }
}
function playClip() { const v = clipEl.querySelector('video'); v.dataset.n = 1; v.currentTime = 0; v.play().catch(() => {}); }
function renderPanel() {
  const m = S.mode;
  $('#panelHead').innerHTML = `<div class="eyebrow">Procedimiento · vías parenterales</div><h2>Administración de medicamentos</h2><p class="prod">${m === 'tecnica' ? esc(ROUTES[S.tecRoute].nombre + ' · ' + ROUTES[S.tecRoute].sitio) : 'Subcutánea · intramuscular · endovenosa'}</p>`;
  let h = '';
  if (m === 'jeringa' && S.kitView === 'partes') {
    h += `<div class="card step"><div class="eyebrow">Jeringa de 10 mL Luer-lock · aguja 21 G</div><h3>¿Qué hace cada parte?</h3><ul class="feat">${PARTS.map(p => `<li><b>${esc(p.n)}</b><span>${esc(p.f)}</span></li>`).join('')}</ul></div>`;
    h += `<div class="card note"><b>No tocar:</b> el cono, la aguja y la parte del émbolo que entra al cilindro; deben seguir estériles.</div>`;
    h += `<p class="hint">Mueve el control «Despiece» para separar las piezas. Arrastra para girar y acércate al bisel.</p>`;
  }
  if (m === 'jeringa' && S.kitView === 'tipos') {
    h += `<div class="card step"><div class="eyebrow">Mismo volumen, distinta jeringa</div><h3>¿Por qué existen tantas?</h3><p>Con el mismo volumen, un cilindro delgado lo reparte en más milímetros de escala: mide con más precisión. Uno ancho carga más, pero mide en pasos mayores. Mueve «Volumen cargado» y compara.</p></div>`;
    h += `<div class="card"><div class="eyebrow">Tipos habituales</div><ul class="feat">${TYPES.map(t => `<li><b>${esc(t.nombre)}</b><span><i>${esc(t.uso)}.</i> ${esc(t.esc)} ${esc(t.d2)}</span></li>`).join('')}</ul></div>`;
    h += `<p class="hint">Escala real en milímetros. Los largos salen del volumen y del diámetro interno aproximado de cada jeringa.</p>`;
  }
  if (m === 'jeringa' && S.kitView === 'agujas') {
    h += `<div class="card step"><div class="eyebrow">Por qué mirar esto</div><h3>¿Por qué cada vía usa una aguja distinta?</h3><p>La aguja define dónde queda el fármaco. La vía SC busca la grasa: aguja corta y fina. La IM debe cruzar la grasa: aguja más larga. La vía EV no usa aguja: se accede por el catéter con un conector sin aguja.</p></div>`;
    h += `<div class="card"><div class="eyebrow">Agujas a escala real</div><ul class="feat">${NEEDLES.map(n => `<li><b><span class="sw" style="background:${n.color}"></span>${n.g} G · ${n.mm} mm</b><span>${esc(n.d)}</span></li>`).join('')}</ul>
      <p class="why"><b>Calibre G:</b> a mayor número, aguja más fina. El color del cono identifica el calibre (ISO 6009).</p></div>`;
    h += `<div class="card note"><b>Vía EV:</b> jeringa prellenada de suero de 10 mL para comprobar permeabilidad y lavar, y conector sin aguja que se desinfecta en cada acceso. La insulina se administra solo con jeringa de insulina, graduada en unidades.</div>`;
  }
  if (m === 'capas') {
    h += capasCard() + keyCard(S.capRoute.startsWith('sc') ? 'sc' : S.capRoute);
    h += `<p class="hint">Cambia la vía arriba y el grosor de la grasa con el control deslizante: mira dónde queda la punta.</p>`;
  }
  if (m === 'absorcion') {
    const a = ABSORB[S.abRoute];
    h += `<div class="card step"><div class="eyebrow">Absorción · ${esc(a.t)}</div><h3>¿Por qué cambia la velocidad del efecto?</h3><p>${esc(a.d)}</p><div id="abChart">${chartSVG(0)}</div>
      <p class="hint">Partículas azules: fármaco en el tejido. Rojas: ya en un capilar. Curvas ilustrativas, no de un fármaco concreto.</p></div>`;
    h += `<div class="card note"><b>Consecuencia clínica:</b> por vía EV no hay margen para corregir un error ni una velocidad excesiva; por eso se cuenta el tiempo del bolo y se observa al paciente. Por vía SC el efecto es más lento pero más sostenido.</div>`;
  }
  if (m === 'errores') {
    const E = MED_ERRORS[S.err];
    h += `<div class="card step"><div class="eyebrow">Mismo tejido · ${esc(E.tiempo)}</div><h3>${esc(E.titulo)}</h3><p>${esc(E.que)}</p>${S.err === 'bolo' ? boloChart() + '<p class="hint">Curvas ilustrativas, no de un fármaco concreto.</p>' : ''}</div>`;
    h += `<div class="card"><div class="eyebrow">Consecuencia</div><ul class="feat">${E.efecto.map(([a, f, d]) => `<li><b>${esc(f)} ${esc(a)}</b><span>${esc(d)}</span></li>`).join('')}</ul></div>`;
    h += `<div class="card note"><b>Cómo evitarlo:</b> ${esc(E.evitar)}</div>`;
    h += `<p class="hint">Izquierda: técnica correcta. Derecha: con el error. Cambia el error arriba.</p>`;
  }
  if (m === 'tecnica') {
    const s = PSTEPS()[S.step];
    if (s) h += `<div class="card step"><div class="eyebrow">Técnica · paso ${S.step + 1} de ${PSTEPS().length}</div><h3>${esc(s.t)}</h3><p>${esc(s.d)}</p><p class="why"><b>Por qué:</b> ${esc(s.porque)}</p></div>`;
    h += keyCard(S.tecRoute);
    if (S.tecRoute === 'ev') h += `<div class="card note"><b>RNAO 2021 (acceso vascular):</b> valoración sistemática antes de usar el catéter, protocolo de cuidados con revisión al menos diaria y retiro del catéter que ya no se necesita.</div>`;
    h += `<p class="hint">Simulador esquemático. Arrastra para girar; la ventana superior muestra el mismo momento dentro del tejido.</p>`;
  }
  $('#panelBody').innerHTML = h;
  if (!(S.mode === 'errores' && S.err === 'imcorta') && clipEl) { clipEl.hidden = true; delete clipEl.dataset.on; }
  updateClip();
  const src = m === 'tecnica' ? S.tecRoute : m === 'capas' ? (S.capRoute.startsWith('sc') ? 'sc' : S.capRoute) : null;
  const links = [];
  if (m === 'errores') MED_ERRORS[S.err].src.forEach(([t, k]) => links.push(`<a href="${MED_SRC[k]}" target="_blank" rel="noopener">${esc(t)} ↗</a>`));
  if (m !== 'errores' && (!src || src === 'sc')) links.push(`<a href="${SRC.sc}" target="_blank" rel="noopener">Open RN · Subcutánea ↗</a>`);
  if (m !== 'errores' && (!src || src === 'im')) links.push(`<a href="${SRC.im}" target="_blank" rel="noopener">Open RN · Intramuscular ↗</a>`, `<a href="${SRC.cdc}" target="_blank" rel="noopener">CDC · largo de aguja ↗</a>`);
  if (m !== 'errores' && (!src || src === 'ev')) links.push(`<a href="${SRC.ev}" target="_blank" rel="noopener">Open RN · EV directa ↗</a>`, `<a href="${SRC.ismp}" target="_blank" rel="noopener">ISMP ↗</a>`, `<a href="${SRC.rnao}" target="_blank" rel="noopener">RNAO 2021 ↗</a>`);
  $('#panelFoot').innerHTML = links.join(' · ') + `<details class="note"><summary>Sobre este modelo y sus fuentes</summary><p>${esc(DISCLAIMER)}</p>${verifHTML()}</details>${linkButtonHTML()}`;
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
  if (S.mode === 'jeringa' && S.kitView !== 'agujas') {
    box.hidden = false;
    if (S.kitView === 'partes') {
      lab.textContent = 'Despiece'; inp.min = 0; inp.max = 100; inp.step = 1; inp.value = Math.round(syr.st.ex * 100);
      val.textContent = inp.value > 50 ? 'piezas separadas' : 'armada';
      inp.oninput = () => { syr.setExplode(+inp.value / 100); val.textContent = +inp.value > 50 ? 'piezas separadas' : 'armada'; };
    } else {
      lab.textContent = 'Volumen cargado'; inp.min = 0.05; inp.max = 3; inp.step = 0.05; inp.value = S.vol;
      const f = () => `${String(S.vol).replace('.', ',')} mL · ${Math.round(S.vol * 100)} U de insulina U-100`;
      val.textContent = f();
      inp.oninput = () => { S.vol = Math.round(+inp.value * 100) / 100; syr.setVolume(S.vol); val.textContent = f(); };
    }
    return;
  }
  box.hidden = !(S.mode === 'capas' && S.capRoute !== 'ev');
  if (box.hidden) return;
  lab.textContent = 'Grosor de la grasa subcutánea';
  inp.min = 4; inp.max = 40; inp.step = 1; inp.value = S.fat;
  const fmt = () => `${S.fat} mm ${S.fat <= 8 ? '· persona delgada' : S.fat >= 26 ? '· mucho tejido' : ''}`;
  val.textContent = fmt();
  inp.oninput = () => { S.fat = +inp.value; tis.st.fat = S.fat; val.textContent = fmt(); renderPanel(); renderTags(); };
}

// ---------------------------------------------------------------------------
// Ventana "dentro del tejido" de la técnica
const _ip = new THREE.Vector3(), _it = new THREE.Vector3();
let lastInset = '';
function insetView(k, dt, t, u) {
  const r = S.tecRoute, st = tin.st;
  const sig = r + k;
  if (sig !== lastInset) { lastInset = sig; tin.resetAbsorb(); }
  Object.assign(st, { show: true, syr: true, showAngle: true, absorb: false, track: 0, zt: 0, zIns: 0, ins: 0, dose: 0 });
  if (r === 'sc') {
    Object.assign(st, { route: 'sc90', fat: 12 });
    if (k === 5) st.ins = seg(u, 0.35, 0.55);
    if (k === 6) { st.ins = 1; st.dose = seg(u, 0.2, 0.9); }
    if (k === 7) { st.ins = 1 - seg(u, 0.05, 0.3); st.dose = 1; st.showAngle = false; }
  } else if (r === 'im') {
    Object.assign(st, { route: 'im', fat: 14, zIns: 9 });
    if (k === 5) { st.zt = seg(u, 0.15, 0.7); st.showAngle = false; }
    if (k === 6) { st.zt = 1; st.ins = seg(u, 0.35, 0.55); }
    if (k === 7) { st.zt = 1; st.ins = 1; }
    if (k === 8) { st.zt = 1; st.ins = 1; st.dose = seg(u, 0.1, 0.9); }
    if (k === 9) { st.ins = 1 - seg(u, 0.5, 0.65); st.dose = 1; st.track = u > 0.6 ? 1 : 0; st.zt = 1 - seg(u, 0.7, 0.9); st.showAngle = false; }
  } else {
    Object.assign(st, { route: 'ev', fat: 12, ins: 1, showAngle: false });
    st.absorb = k === 4 ? u > 0.55 : k === 6 || k === 7;
  }
  tin.update(dt, t);
  if (r === 'ev') { _ip.set(-4, -2, 62); _it.set(-4, -4, 0); }
  else { _ip.set(2, -12, 96); _it.set(2, -13, 0); }
  return { scene: insetScene, pos: _ip, tgt: _it, fov: 32 };
}

// ---------------------------------------------------------------------------
const timer = new THREE.Timer();
let labelT = 0, lastSize = '', abT = 0, chartT = 0;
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
  if (syr.group.visible) { syr.update(dtReal); if (syr.st.auto) { const i = $('#sliderInput'); if (i && S.kitView === 'partes') { i.value = Math.round(syr.st.ex * 100); $('#sliderVal').textContent = syr.st.ex > 0.5 ? 'piezas separadas' : 'armada'; } } }
  if (cons.group.visible) cons.update(dtReal);
  if (tis.group.visible) {
    if (S.mode === 'absorcion') {
      abT += dt; if (abT > 14) { abT = 0; tis.resetAbsorb(); }
      chartT += dt; if (chartT > 0.25) { chartT = 0; const c = document.getElementById('abChart'); if (c) c.innerHTML = chartSVG(abT * 0.9); }
    }
    tis.update(dt, t);
  }
  labelT += dt; if (labelT > 0.25) { labelT = 0; refreshLabels(); }
  controls.update();
  renderer.render(scene, camera);
  updateTags();
  requestAnimationFrame(loop);
}

// ---------------------------------------------------------------------------
// Enlaces directos: #med-modo-paso-vía-grasa
let routeReady = false;
const ROUTE_OK = { jeringa: ['partes', 'tipos', 'agujas'], capas: ['sc45', 'sc90', 'im', 'ev'], absorcion: ['ev', 'im', 'sc90'], tecnica: ['sc', 'im', 'ev'], errores: Object.keys(MED_ERRORS) };
function syncRoute() {
  if (!routeReady) return;
  const r = S.mode === 'errores' ? S.err : S.mode === 'jeringa' ? S.kitView : S.mode === 'capas' ? S.capRoute : S.mode === 'absorcion' ? S.abRoute : S.mode === 'tecnica' ? S.tecRoute : '';
  writeRoute(['med', S.mode, isPro() ? S.step + 1 : 0, r, S.mode === 'capas' ? S.fat : '']);
}
function applyRoute(rt) {
  const mode = MODES.some(m => m.id === rt.mode) ? rt.mode : S.mode;
  if (rt.brand && ROUTE_OK[mode]?.includes(rt.brand)) { if (mode === 'jeringa') S.kitView = rt.brand; if (mode === 'capas') S.capRoute = rt.brand; if (mode === 'absorcion') S.abRoute = rt.brand; if (mode === 'tecnica') S.tecRoute = rt.brand; if (mode === 'errores') S.err = rt.brand; }
  if (/^\d+$/.test(rt.size || '') && +rt.size >= 4 && +rt.size <= 40) S.fat = +rt.size;
  enterMode(mode);
  const st = /^[1-9]\d*$/.test(rt.step || '') ? +rt.step - 1 : 0;
  if (isPro() && st) startProcedure(st);
}

enterMode('jeringa');
applyRoute(readRoute('med'));
routeReady = true; syncRoute();
$('#panelToggle').onclick = () => document.body.classList.toggle('panel-collapsed');
window.__atlas = { cons, pro, S, setMode, goStep, route: () => applyRoute(readRoute('med')), tis, ROUTE_GEOM };
requestAnimationFrame(ts => { $('#loading').classList.add('done'); loop(ts); });
