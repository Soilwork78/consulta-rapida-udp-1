import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { createMoleculeScene as vvpMolecules } from '../vvp/scenes.js';
import { createMoleculeScene as foleyMolecules } from '../foley/scenes.js';
import { MATERIALS, PATTERNS, LEGENDS } from './data.js';
import { readRoute, writeRoute, linkButtonHTML, bindLinkButton, verifHTML } from '../route.js';

const $ = s => document.querySelector(s);
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const ease = t => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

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
const camera = new THREE.PerspectiveCamera(35, 1, 0.05, 4000);
const controls = new OrbitControls(camera, canvas);
controls.enableDamping = true; controls.dampingFactor = 0.08;
scene.add(new THREE.HemisphereLight(0xdfe8ff, 0x1a1420, 0.7));
const key = new THREE.DirectionalLight(0xffffff, 1.6); key.position.set(30, 60, 50); scene.add(key);
const rim = new THREE.DirectionalLight(0x7fd8ff, 0.8); rim.position.set(-50, 10, -40); scene.add(rim);

const scenes = { vvp: vvpMolecules(), foley: foleyMolecules() };
for (const s of Object.values(scenes)) { s.group.visible = false; scene.add(s.group); }

const S = { mat: 'pu', filter: 'todos' };
let fly = null;
function flyTo(pos, target, dur = 1.2) { fly = { p0: camera.position.clone(), t0: controls.target.clone(), p1: new THREE.Vector3(...pos), t1: new THREE.Vector3(...target), t: 0, dur }; }
const cur = () => MATERIALS.find(m => m.id === S.mat);
const molScene = () => scenes[cur().src];

function showMaterial(id, instant) {
  if (!MATERIALS.some(m => m.id === id)) id = 'pu';
  S.mat = id;
  const m = cur(), ms = molScene();
  for (const [k, s] of Object.entries(scenes)) s.group.visible = k === m.src;
  ms.build(m.kind);
  if (instant) { camera.position.set(...ms.camera.pos); controls.target.set(...ms.camera.target); }
  else flyTo(ms.camera.pos, ms.camera.target);
  renderNav(); renderPanel(); renderSlider(); syncRoute();
}

// ---------------------------------------------------------------------------
// UI
// ---------------------------------------------------------------------------
const FILTERS = [['todos', 'Todos'], ['VVP', 'En VVP'], ['Foley', 'En Foley'], ['SNG', 'En SNG']];
function renderTop() {
  $('#brands').innerHTML = FILTERS.map(([k, l]) => `<button class="chip ${k === S.filter ? 'active' : ''}" data-f="${k}">${esc(l)}</button>`).join('');
  $('#gauges').innerHTML = '';
  document.querySelectorAll('#brands .chip').forEach(b => b.onclick = () => {
    S.filter = b.dataset.f; renderTop(); renderNav(); renderPanel();
    const vis = shown();
    if (!vis.some(m => m.id === S.mat) && vis.length) showMaterial(vis[0].id);
  });
}
const shown = () => MATERIALS.filter(m => S.filter === 'todos' || m.donde.includes(S.filter));
function renderNav() {
  $('#nav').innerHTML = shown().map((m, i) => `
    <button class="mode ${m.id === S.mat ? 'active' : ''}" data-m="${m.id}">
      <span class="idx">${i + 1}</span>
      <span class="txt"><b>${esc(m.corto)}</b><small>${esc(m.donde.join(' · '))}</small><em>${esc(m.rol)}</em></span>
    </button>`).join('');
  document.querySelectorAll('#nav .mode').forEach(b => b.onclick = () => showMaterial(b.dataset.m));
}
function chainHTML(cadena) {
  return `<div class="chain"><div class="chain-title">¿Por qué? · cadena causal</div><ol>${cadena.map(([k, v]) => `<li><span class="ck">${esc(k)}</span><p>${esc(v)}</p></li>`).join('')}</ol></div>`;
}
function renderPanel() {
  const m = cur();
  $('#panelHead').innerHTML = `<div class="eyebrow">Biblioteca de materiales</div><h2>${esc(m.mol.nombre)}</h2><p class="prod">${esc(m.mol.sub)}</p>`;
  const items = LEGENDS[m.kind] || [];
  let h = items.length ? `<div class="legend">${items.map(([c, t]) => `<span><i style="background:${c}"></i>${esc(t)}</span>`).join('')}</div>` : '';
  h += `<div class="card"><div class="eyebrow">Dónde aparece</div><p>${esc(m.rol)}.</p><p><b>Ventaja:</b> ${esc(m.ventaja)}.<br><b>Límite:</b> ${esc(m.limite)}.</p>${m.links.length ? `<div class="row2">${m.links.map(l => `<a class="chip" href="#${l.hash}">${esc(l.label)} →</a>`).join('')}</div>` : '<p class="muted">La sonda nasogástrica es el próximo dispositivo del atlas.</p>'}</div>`;
  h += chainHTML(m.mol.cadena);
  h += `<div class="card"><div class="eyebrow">Comparación</div><div class="mtable"><table><thead><tr><th>Material</th><th>A 37 °C</th><th>Límite</th></tr></thead><tbody>${
    MATERIALS.map(x => `<tr class="${x.id === m.id ? 'on' : ''}" data-m="${x.id}"><th>${esc(x.corto)}<small>${esc(x.donde.join(' · '))}</small></th><td>${esc(x.rig37)}</td><td>${esc(x.limite)}</td></tr>`).join('')
  }</tbody></table></div><p class="muted">Toca una fila para ver su molécula.</p></div>`;
  h += `<div class="card"><div class="eyebrow">Patrones que se repiten</div><ol class="blist">${PATTERNS.map(([t, p]) => `<li><b>${esc(t)}.</b> ${esc(p)}</li>`).join('')}</ol></div>`;
  $('#panelBody').innerHTML = h;
  $('#panelFoot').innerHTML = `<p>Las cadenas causales de cada material provienen de los módulos de cada dispositivo, verificados con fichas de fabricante y guías. Los modelos moleculares son esquemáticos.</p>${verifHTML()}${linkButtonHTML()}`;
  document.querySelectorAll('#panelBody tr[data-m]').forEach(r => r.onclick = () => showMaterial(r.dataset.m));
  bindLinkButton();
}
function renderSlider() {
  const box = $('#slider'), inp = $('#sliderInput'), lab = $('#sliderLabel'), val = $('#sliderVal');
  const m = cur(), ms = molScene();
  let cfg;
  if (m.src === 'vvp') cfg = { label: 'Temperatura', min: 20, max: 37, step: 0.5, v: ms.state.T, fmt: v => `${(+v).toFixed(1)} °C ${+v >= 36 ? '(cuerpo)' : +v <= 22 ? '(ambiente)' : ''}`, set: v => { ms.state.T = +v; } };
  else {
    const lbl = { latex: 'Estiramiento', pdms: 'Estiramiento', hidrogel: 'Hidratación', plata: 'Tiempo en contacto con orina', pvc: 'Tiempo de uso (ilustrativo)' }[m.kind];
    const fmt = m.kind === 'pvc' ? (v => v < 0.15 ? 'tubo nuevo: flexible' : v < 0.6 ? 'días: migra el plastificante' : 'se endurece') : (v => `${Math.round(v * 100)} %`);
    cfg = { label: lbl, min: 0, max: 1, step: 0.01, v: ms.state.x, fmt, set: v => { ms.state.x = +v; } };
  }
  box.hidden = false;
  lab.textContent = cfg.label; inp.min = cfg.min; inp.max = cfg.max; inp.step = cfg.step; inp.value = cfg.v; val.textContent = cfg.fmt(cfg.v);
  inp.oninput = () => { cfg.set(inp.value); val.textContent = cfg.fmt(inp.value); };
}

// ---------------------------------------------------------------------------
// Enlaces
// ---------------------------------------------------------------------------
let routeReady = false;
function syncRoute() { if (routeReady) writeRoute(['materiales', S.mat]); }
function applyRoute(r) { showMaterial(r.mode || S.mat, true); }

// ---------------------------------------------------------------------------
// Bucle
// ---------------------------------------------------------------------------
const timer = new THREE.Timer();
let lastSize = '';
function resize() {
  const w = canvas.clientWidth, h = canvas.clientHeight;
  const left = w > 1180 ? 250 : w > 820 ? 70 : 0, right = w > 820 ? 394 : 0;
  const sig = w + 'x' + h;
  if (sig === lastSize) return; lastSize = sig;
  renderer.setSize(w, h, false); camera.aspect = w / h;
  camera.zoom = Math.min(1, camera.aspect / 0.85);
  camera.setViewOffset(w, h, (right - left) / 2, w > 820 ? 0 : h * 0.1, w, h);
  camera.updateProjectionMatrix();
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
  const ms = molScene();
  ms.update(dt, t); ms.group.rotation.y = Math.sin(t * 0.15) * 0.35;
  controls.update();
  renderer.render(scene, camera);
  requestAnimationFrame(loop);
}

$('#panelToggle').onclick = () => document.body.classList.toggle('panel-collapsed');
$('#timeline').hidden = true;
renderTop();
applyRoute(readRoute('materiales'));
routeReady = true; syncRoute();
window.__atlas = { route: () => applyRoute(readRoute('materiales')), show: showMaterial };
requestAnimationFrame(ts => { $('#loading').classList.add('done'); loop(ts); });
