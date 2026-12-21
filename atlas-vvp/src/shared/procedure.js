// Motor de la "Técnica paso a paso": una escena clínica propia (sala, mesa, manos enguantadas,
// paciente e insumos) que se coreografía por pasos, más una ventana que muestra lo que ocurre
// dentro del cuerpo en ese mismo momento (la escena anatómica del modo "Inserción").
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { fitCamera } from './layout.js';

const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const ease = t => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

export function createProcedureView({ canvas }) {
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(32, 1, 0.5, 2000);
  const controls = new OrbitControls(camera, canvas);
  controls.enableDamping = true; controls.dampingFactor = 0.08; controls.enabled = false;
  controls.minDistance = 8; controls.maxDistance = 160; controls.maxPolarAngle = Math.PI * 0.49;

  // sala: cúpula con degradé (pared clínica) y luz cálida de ventana
  const dome = new THREE.Mesh(new THREE.SphereGeometry(900, 32, 16), new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false,
    uniforms: { top: { value: new THREE.Color(0x2a3a4c) }, mid: { value: new THREE.Color(0x52657a) }, bot: { value: new THREE.Color(0x1a2330) } },
    vertexShader: 'varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
    fragmentShader: 'uniform vec3 top; uniform vec3 mid; uniform vec3 bot; varying vec3 vP; void main(){ float h = vP.y; vec3 c = h > 0.0 ? mix(mid, top, smoothstep(0.0, 0.7, h)) : mix(mid, bot, smoothstep(0.0, 0.35, -h)); gl_FragColor = vec4(c, 1.0); }',
  }));
  scene.add(dome);
  scene.add(new THREE.HemisphereLight(0xeaf2ff, 0x2a2420, 0.55));
  const key = new THREE.DirectionalLight(0xfff4e6, 2.2);
  key.position.set(40, 90, 60); key.castShadow = true;
  key.shadow.mapSize.set(2048, 2048); key.shadow.bias = -0.0004; key.shadow.normalBias = 0.02; key.shadow.radius = 4;
  Object.assign(key.shadow.camera, { left: -60, right: 60, top: 60, bottom: -60, near: 10, far: 260 });
  scene.add(key); scene.add(key.target);
  const fill = new THREE.DirectionalLight(0xbfd8ff, 0.6); fill.position.set(-60, 40, -30); scene.add(fill);
  const rim = new THREE.DirectionalLight(0x9fe8ff, 0.45); rim.position.set(-20, 30, -80); scene.add(rim);

  let frozen = false;
  let P = null, step = 0, u = 0, playing = false, onDone = null, fly = null, envReady = false, lastSig = '';
  const insetCam = new THREE.PerspectiveCamera(35, 1, 0.02, 3000);
  const frame = document.createElement('div'); frame.id = 'proInset'; frame.hidden = true;
  frame.innerHTML = '<small>Dentro del cuerpo · mismo momento</small><b></b>';
  document.body.appendChild(frame);
  const tagL = document.createElement('div'); tagL.id = 'protags'; document.body.appendChild(tagL);
  let tagKey = '';
  const pv = new THREE.Vector3();

  function start(proc, opts = {}) {
    stop();
    P = proc; onDone = opts.onDone || null;
    scene.add(P.group);
    controls.enabled = true;
    go(opts.step || 0, true);
  }
  function stop() {
    if (!P) return;
    scene.remove(P.group); P = null; controls.enabled = false;
    frame.hidden = true; tagL.innerHTML = ''; tagKey = '';
  }
  function go(i, instant = false) {
    if (!P) return;
    step = Math.max(0, Math.min(P.steps.length - 1, i)); u = 0;
    const s = P.steps[step];
    // los pasos son funciones puras de (paso, avance): saltar hacia atrás o adelante es consistente
    P.reset?.();
    for (let k = 0; k < step; k++) P.steps[k].play?.(1, 0, 0);
    s.play?.(0, 0, 0);
    const [p, t] = s.cam;
    if (instant) { camera.position.set(...p); controls.target.set(...t); fly = null; }
    else fly = { p0: camera.position.clone(), t0: controls.target.clone(), p1: new THREE.Vector3(...p), t1: new THREE.Vector3(...t), k: 0, dur: 1.4 };
  }
  function setPlaying(v) { playing = v; }

  function viewRect() {
    // área libre de la escena (entre la lista de modos, el panel y la barra de pasos)
    const W = canvas.clientWidth, H = canvas.clientHeight;
    const r = el => { const e = document.querySelector(el); if (!e || e.hidden || getComputedStyle(e).display === 'none') return null; return e.getBoundingClientRect(); };
    const top = r('#top'), nav = r('#nav'), panel = r('#panel'), tl = r('#timeline');
    const collapsed = document.body.classList.contains('panel-collapsed') || document.body.classList.contains('clase');
    let x0 = nav && !document.body.classList.contains('clase') ? nav.right + 12 : 12;
    let x1 = panel && !collapsed && panel.left > W * 0.4 ? panel.left - 12 : W - 12;
    let y0 = top ? top.bottom + 10 : 10;
    let y1 = tl ? tl.top - 10 : H - 10;
    return { x0, x1, y0, y1, W, H };
  }

  function render(renderer, dt, t, inset) {
    if (!P) return;
    if (!envReady) { const pm = new THREE.PMREMGenerator(renderer); scene.environment = pm.fromScene(new RoomEnvironment(), 0.04).texture; envReady = true; }
    renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    const w = canvas.clientWidth, h = canvas.clientHeight, sig = w + 'x' + h + document.body.className;
    if (sig !== lastSig) { lastSig = sig; fitCamera(camera, w, h); }
    if (fly) {
      fly.k += dt; const e = ease(Math.min(1, fly.k / fly.dur));
      camera.position.lerpVectors(fly.p0, fly.p1, e); controls.target.lerpVectors(fly.t0, fly.t1, e);
      if (fly.k >= fly.dur) fly = null;
    }
    const s = P.steps[step];
    const was = u;
    if (!frozen) u = Math.min(1, u + dt / (s.dur || 4));
    s.play?.(u, dt, t);
    P.update?.(dt, t);
    if (was < 1 && u >= 1 && playing) onDone?.();
    controls.update();
    renderer.setScissorTest(false);
    renderer.render(scene, camera);

    // ventana "dentro del cuerpo"
    const R = viewRect();
    const show = s.inset != null && inset;
    frame.hidden = !show;
    if (show) {
      const availW = R.x1 - R.x0;
      const iw = Math.round(Math.max(180, Math.min(s.insetBig ? 560 : 380, availW * (s.insetBig ? 0.44 : 0.34))));
      const ih = Math.round(iw * 0.62);
      const ix = Math.round(R.x1 - iw), iy = Math.round(R.y0);
      const res = inset(s.inset, dt, t, u);
      if (res) {
        insetCam.aspect = iw / ih; insetCam.fov = res.fov || 35; insetCam.clearViewOffset();
        insetCam.position.copy(res.pos); insetCam.lookAt(res.tgt); insetCam.updateProjectionMatrix();
        const sm = renderer.shadowMap.enabled; renderer.shadowMap.enabled = false;
        renderer.setScissorTest(true);
        renderer.setViewport(ix, R.H - iy - ih, iw, ih); renderer.setScissor(ix, R.H - iy - ih, iw, ih);
        renderer.render(res.scene, insetCam);
        renderer.setScissorTest(false); renderer.setViewport(0, 0, R.W, R.H);
        renderer.shadowMap.enabled = sm;
        Object.assign(frame.style, { left: ix + 'px', top: iy + 'px', width: iw + 'px', height: ih + 'px' });
        const lab = s.insetLabel || '';
        if (frame.querySelector('b').textContent !== lab) frame.querySelector('b').textContent = lab;
      }
    }
    // etiquetas en la escena clínica
    const L = (s.tags?.(u) || []).filter(Boolean);
    const k = L.map(l => l[0]).join('|');
    if (k !== tagKey) { tagKey = k; tagL.innerHTML = L.map(([n, , cls]) => `<div class="lane-tag pt ${cls || ''}">${esc(n)}</div>`).join(''); }
    const els = tagL.children;
    L.forEach(([, p], i) => {
      pv.copy(typeof p === 'function' ? p() : p).project(camera);
      const x = (pv.x * 0.5 + 0.5) * w, y = (-pv.y * 0.5 + 0.5) * h;
      if (!els[i]) return;
      els[i].style.transform = `translate(${x}px, ${y}px) translate(-50%, -100%)`;
      els[i].style.display = pv.z < 1 && Math.abs(pv.x) < 1.05 && Math.abs(pv.y) < 1.05 ? '' : 'none';
    });
  }

  return {
    scene, camera, controls, start, stop, go, render, setPlaying,
    seek(v) { u = v; frozen = true; }, unfreeze() { frozen = false; },
    setCam(p, t) { camera.position.set(...p); controls.target.set(...t); fly = null; },
    get active() { return !!P; }, get step() { return step; }, get u() { return u; }, get P() { return P; },
  };
}

// ---------------------------------------------------------------------------
// Utilidades para coreografiar
// ---------------------------------------------------------------------------
export const seg = (u, a, b) => { const x = THREE.MathUtils.clamp((u - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); };
export const mix = (a, b, k) => a + (b - a) * k;
export const mixV = (out, a, b, k) => out.set(mix(a[0], b[0], k), mix(a[1], b[1], k), mix(a[2], b[2], k));

// Orienta una mano: su eje "a lo largo de los dedos" hacia `along` y la palma hacia `palm` (vectores del mundo).
export function orientHand(hand, along, palm) {
  const a0 = hand.along.clone().normalize(), p0 = hand.palm.clone().normalize();
  const c0 = new THREE.Vector3().crossVectors(a0, p0).normalize();
  const p0o = new THREE.Vector3().crossVectors(c0, a0).normalize();
  const a1 = new THREE.Vector3(...along).normalize();
  const c1 = new THREE.Vector3().crossVectors(a1, new THREE.Vector3(...palm)).normalize();
  const p1 = new THREE.Vector3().crossVectors(c1, a1).normalize();
  const m0 = new THREE.Matrix4().makeBasis(a0, p0o, c0);
  const m1 = new THREE.Matrix4().makeBasis(a1, p1, c1);
  const q = new THREE.Quaternion().setFromRotationMatrix(m1.multiply(m0.transpose()));
  return q;
}

// Coloca una mano de modo que el punto medio de ciertas falanges (p. ej. pulgar e índice) quede en `target`.
const _pb = new THREE.Vector3(), _pa = new THREE.Vector3();
export function placeBy(H, q, pose, target, bones = ['thumb-tip', 'index-finger-tip']) {
  H.root.position.set(0, 0, 0); H.root.quaternion.copy(q); if (pose) H.setPose(pose);
  H.root.updateMatrixWorld(true);
  _pa.set(0, 0, 0);
  for (const b of bones) { H.bones[b].getWorldPosition(_pb); _pa.add(_pb); }
  _pa.multiplyScalar(1 / bones.length);
  if (H.root.parent) { H.root.parent.updateMatrixWorld(true); const inv = H.root.parent.matrixWorld.clone().invert(); _pa.applyMatrix4(inv); }
  H.root.position.copy(target).sub(_pa);
  H.root.visible = true;
}
