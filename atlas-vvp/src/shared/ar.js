import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

// Realidad aumentada: el modelo del dispositivo a tamaño real (1 unidad = 1 mm) sobre una superficie.
// · Android (Chrome + ARCore): WebXR "immersive-ar" con detección de superficie (hit-test).
// · iPhone / iPad (Safari): AR Quick Look con un USDZ generado en el navegador.
// Sin librerías externas: funciona también en la versión sin conexión.
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
let xrOK = null;
const iosQL = (() => { try { return document.createElement('a').relList.supports('ar'); } catch { return false; } })();
async function xrSupported() {
  if (xrOK !== null) return xrOK;
  try { xrOK = !!(navigator.xr && await navigator.xr.isSessionSupported('immersive-ar')); } catch { xrOK = false; }
  return xrOK;
}

export function arCardHTML(note = '') {
  return `<div class="card arcard"><div class="eyebrow">Realidad aumentada</div>
    <button type="button" class="arbtn" id="arBtn" hidden><span>◈</span> Ver a tamaño real en tu mesa</button>
    <p class="small" id="arMsg">Comprobando si este equipo admite realidad aumentada…</p>${note ? `<p class="small muted">${esc(note)}</p>` : ''}</div>`;
}

// getObject(): Object3D del dispositivo (en mm). name: nombre del archivo/escena.
export async function bindAR(getObject, name) {
  window.__arUSDZ = async () => (await buildUSDZ(getObject())).byteLength;
  const btn = document.getElementById('arBtn'), msg = document.getElementById('arMsg');
  if (!btn) return;
  const xr = await xrSupported();
  if (!document.body.contains(btn)) return;
  if (xr || iosQL) {
    btn.hidden = false;
    msg.textContent = xr ? 'Apunta el celular a una mesa, espera el círculo y toca para dejar el dispositivo. Puedes caminar alrededor y acercarte.' : 'Se abre AR Quick Look: apunta a una superficie y el dispositivo aparece a tamaño real.';
    btn.onclick = () => { btn.disabled = true; (xr ? startXR(getObject()) : startQuickLook(getObject(), name)).catch(e => { msg.textContent = 'No se pudo abrir la realidad aumentada: ' + (e?.message || e); }).finally(() => { btn.disabled = false; }); };
  } else {
    msg.textContent = 'Disponible en celulares y tablets compatibles: Android con Chrome y servicios de RA de Google, o iPhone/iPad con Safari. Abre esta misma página desde el enlace público en el celular.';
  }
}

function prepare(obj) {
  const c = obj.clone(true);
  c.position.set(0, 0, 0); c.rotation.set(0, 0, 0); c.scale.set(1, 1, 1);
  c.traverse(o => { if (o.material) { o.material = Array.isArray(o.material) ? o.material.map(m => m.clone()) : o.material.clone(); for (const m of [].concat(o.material)) { if (m.clippingPlanes) m.clippingPlanes = null; } } });
  const holder = new THREE.Group(); holder.add(c); holder.scale.setScalar(0.001); // mm → m
  holder.updateMatrixWorld(true);
  const bb = new THREE.Box3().setFromObject(holder);
  const ctr = bb.getCenter(new THREE.Vector3());
  c.position.set(-ctr.x / 0.001, -bb.min.y / 0.001 + 0.5, -ctr.z / 0.001); // apoyado en la superficie, centrado
  return holder;
}

async function buildUSDZ(obj) {
  const { USDZExporter } = await import('three/addons/exporters/USDZExporter.js');
  const root = new THREE.Group(); root.add(prepare(obj));
  root.traverse(o => { if (o.material) for (const m of [].concat(o.material)) { if (m.transmission) { m.transmission = 0; m.transparent = true; m.opacity = Math.min(m.opacity, 0.55); } } });
  return new USDZExporter().parseAsync(root, { quickLookCompatible: true, ar: { anchoring: { type: 'plane' }, planeAnchoring: { alignment: 'horizontal' } } });
}

async function startQuickLook(obj, name) {
  const buf = await buildUSDZ(obj);
  const url = URL.createObjectURL(new Blob([buf], { type: 'model/vnd.usdz+zip' }));
  const a = document.createElement('a'); a.rel = 'ar'; a.href = url + '#allowsContentScaling=0'; a.download = (name || 'dispositivo') + '.usdz';
  a.appendChild(document.createElement('img')); document.body.appendChild(a); a.click();
  setTimeout(() => { a.remove(); URL.revokeObjectURL(url); }, 60000);
}

async function startXR(obj) {
  const overlay = document.createElement('div'); overlay.id = 'arOverlay';
  overlay.innerHTML = `<div class="arhint">Mueve el celular lentamente sobre la mesa hasta ver el círculo y toca para colocar.</div><button type="button" class="arexit">Salir</button>`;
  document.body.appendChild(overlay);
  const canvas = document.createElement('canvas'); canvas.className = 'arcanvas'; document.body.appendChild(canvas);
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
  renderer.setPixelRatio(window.devicePixelRatio); renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.xr.enabled = true; renderer.xr.setReferenceSpaceType('local');
  const scene = new THREE.Scene();
  const pm = new THREE.PMREMGenerator(renderer); scene.environment = pm.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.add(new THREE.HemisphereLight(0xffffff, 0x444444, 1.2));
  const dl = new THREE.DirectionalLight(0xffffff, 1.4); dl.position.set(0.3, 1, 0.2); scene.add(dl);
  const camera = new THREE.PerspectiveCamera(60, window.innerWidth / window.innerHeight, 0.005, 20);
  const model = prepare(obj); model.visible = false; scene.add(model);
  // sombra de contacto
  const sh = new THREE.Mesh(new THREE.CircleGeometry(1, 40), new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.25, depthWrite: false }));
  sh.rotation.x = -Math.PI / 2; const bb = new THREE.Box3().setFromObject(model); const sz = bb.getSize(new THREE.Vector3());
  sh.scale.set(sz.x * 0.55, sz.z * 0.9 + 0.01, 1); sh.position.y = 0.0005; model.add(sh); sh.scale.multiplyScalar(1000); sh.position.multiplyScalar(1000);
  const reticle = new THREE.Mesh(new THREE.RingGeometry(0.03, 0.04, 40).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0x2dd4bf }));
  reticle.matrixAutoUpdate = false; reticle.visible = false; scene.add(reticle);

  const session = await navigator.xr.requestSession('immersive-ar', { requiredFeatures: ['hit-test'], optionalFeatures: ['dom-overlay'], domOverlay: { root: overlay } });
  await renderer.xr.setSession(session);
  const viewer = await session.requestReferenceSpace('viewer');
  const hitSrc = await session.requestHitTestSource({ space: viewer });
  const hint = overlay.querySelector('.arhint');
  session.addEventListener('select', () => {
    if (!reticle.visible) return;
    model.visible = true; model.position.setFromMatrixPosition(reticle.matrix);
    const camPos = new THREE.Vector3(); camera.getWorldPosition(camPos);
    model.rotation.y = Math.atan2(camPos.x - model.position.x, camPos.z - model.position.z) + Math.PI / 2;
    hint.textContent = 'Tamaño real. Toca otro punto para moverlo.';
  });
  const end = () => { renderer.setAnimationLoop(null); hitSrc.cancel?.(); renderer.dispose(); pm.dispose(); canvas.remove(); overlay.remove(); };
  overlay.querySelector('.arexit').onclick = () => session.end();
  session.addEventListener('end', end);
  renderer.setAnimationLoop((t, frame) => {
    if (frame) {
      const hits = frame.getHitTestResults(hitSrc);
      if (hits.length) { const pose = hits[0].getPose(renderer.xr.getReferenceSpace()); reticle.visible = true; reticle.matrix.fromArray(pose.transform.matrix); }
      else reticle.visible = false;
    }
    renderer.render(scene, camera);
  });
}
