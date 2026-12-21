// Tubos al vacío, frascos de hemocultivo y holder con aguja de doble punta (unidades: centímetros, 1:1).
import * as THREE from 'three';
import { TUBES } from './data.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const BLOOD = 0x8e0f1c;
const clearMat = () => new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: 0.06, transmission: 0.92, thickness: 0.15, ior: 1.45, transparent: true, opacity: 0.42, side: THREE.DoubleSide, depthWrite: false });

function canvasTex(w, h, draw) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  return t;
}

// Etiqueta envolvente con nombre y marca de llenado (y de la marca en coordenadas 0..1 del alto de la etiqueta).
function tubeLabel(T, markV) {
  return canvasTex(256, 512, (x, W, H) => {
    x.fillStyle = '#fbfbf7'; x.fillRect(0, 0, W, H);
    x.fillStyle = T.cap; x.fillRect(0, 0, W, 34);
    x.save(); x.translate(W / 2 + 10, H / 2 + 10); x.rotate(-Math.PI / 2);
    x.fillStyle = '#16212f'; x.textAlign = 'center';
    x.font = 'bold 38px sans-serif'; x.fillText(T.corto, 0, -14);
    x.font = '26px sans-serif'; x.fillText(T.ml ? T.ml.toString().replace('.', ',') + ' mL' : '', 0, 24);
    x.restore();
    if (markV != null) {
      const y = (1 - markV) * H;
      x.strokeStyle = '#111'; x.lineWidth = 5; x.beginPath(); x.moveTo(0, y); x.lineTo(W * 0.45, y); x.stroke();
      x.fillStyle = '#111'; x.beginPath(); x.moveTo(W * 0.45, y); x.lineTo(W * 0.62, y - 16); x.lineTo(W * 0.62, y + 16); x.fill();
    }
  });
}

// Tubo vertical (+Y), tapa arriba. Devuelve { group, setBlood(f), markY, inner, T }.
export function makeTube(T) {
  const g = new THREE.Group();
  const L = T.L, r = 0.65, capH = 1.7, body = L - capH + 0.5;
  const shell = new THREE.Mesh(new THREE.CylinderGeometry(r, r, body - r, 32, 1, true), clearMat()); shell.position.y = r + (body - r) / 2; g.add(shell);
  const bot = new THREE.Mesh(new THREE.SphereGeometry(r, 32, 12, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), clearMat()); bot.position.y = r; g.add(bot);
  const capM = new THREE.MeshPhysicalMaterial({ color: T.cap, roughness: 0.4, clearcoat: 0.5 });
  const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.8, 0.82, capH, 32), capM); cap.position.y = L - capH / 2; cap.castShadow = true; g.add(cap);
  const ribs = new THREE.Mesh(new THREE.CylinderGeometry(0.84, 0.84, capH * 0.55, 24, 1, true), new THREE.MeshPhysicalMaterial({ color: new THREE.Color(T.cap).multiplyScalar(0.85), roughness: 0.6, wireframe: false }));
  ribs.position.y = L - capH * 0.42; g.add(ribs);
  const stop = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.06, 24), new THREE.MeshStandardMaterial({ color: 0x5b6270, roughness: 0.9 })); stop.position.y = L + 0.01; g.add(stop);
  // volumen útil: desde el fondo hasta bajo el tapón; la marca de llenado queda al 80 % de ese alto
  const inner = L - capH - 0.1, markY = inner * 0.8;
  const labH = inner * 0.78, lab0 = 0.9;
  const lab = new THREE.Mesh(new THREE.CylinderGeometry(r + 0.012, r + 0.012, labH, 32, 1, true, -1.05, 2.1), new THREE.MeshStandardMaterial({ map: tubeLabel(T, T.fill ? (markY - lab0) / labH : null), roughness: 0.7, transparent: true, opacity: 0.96 }));
  lab.position.y = lab0 + labH / 2; g.add(lab);
  // sangre y aditivo
  const bloodM = new THREE.MeshPhysicalMaterial({ color: BLOOD, roughness: 0.25, clearcoat: 0.4 });
  const blood = new THREE.Mesh(new THREE.CylinderGeometry(r - 0.06, r - 0.06, 1, 28), bloodM); g.add(blood);
  let add = null;
  if (T.gel) { add = new THREE.Mesh(new THREE.CylinderGeometry(r - 0.06, r - 0.06, 0.9, 28), new THREE.MeshPhysicalMaterial({ color: 0xf4efc8, roughness: 0.3, transmission: 0.4, transparent: true, opacity: 0.9 })); add.position.y = 0.75; g.add(add); }
  else if (T.id === 'citrato') { add = new THREE.Mesh(new THREE.CylinderGeometry(r - 0.06, r - 0.06, 0.55, 28), new THREE.MeshPhysicalMaterial({ color: 0xe8f6ff, roughness: 0.05, transmission: 0.7, transparent: true, opacity: 0.75 })); add.position.y = 0.4; g.add(add); }
  const setBlood = f => {
    const h = Math.max(0.001, markY * f);
    blood.visible = f > 0.002; blood.scale.y = h; blood.position.y = h / 2 + 0.06;
    if (add && T.id === 'citrato') add.visible = f < 0.02;
  };
  setBlood(0);
  g.traverse(o => { if (o.isMesh) o.userData.tube = T.id; });
  return { group: g, setBlood, markY, inner, L, T, cap, capM };
}

// Frasco de hemocultivo (aeróbico o anaeróbico).
export function makeBottle(T, anaer = false) {
  const g = new THREE.Group();
  const glass = clearMat(); glass.opacity = 0.5;
  const body = new THREE.Mesh(new THREE.CylinderGeometry(1.7, 1.7, 7.5, 36), glass); body.position.y = 3.75; g.add(body);
  const shoulder = new THREE.Mesh(new THREE.CylinderGeometry(0.9, 1.7, 1.4, 36, 1, true), glass); shoulder.position.y = 8.2; g.add(shoulder);
  const broth = new THREE.Mesh(new THREE.CylinderGeometry(1.6, 1.6, 3.2, 32), new THREE.MeshPhysicalMaterial({ color: 0xe9d9a8, roughness: 0.1, transmission: 0.5, transparent: true, opacity: 0.85 })); broth.position.y = 1.7; g.add(broth);
  const capM = new THREE.MeshPhysicalMaterial({ color: anaer ? T.cap2 : T.cap, roughness: 0.4, clearcoat: 0.4 });
  const cap = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 1.2, 32), capM); cap.position.y = 9.5; cap.castShadow = true; g.add(cap);
  const lab = new THREE.Mesh(new THREE.CylinderGeometry(1.72, 1.72, 4.2, 36, 1, true, -1, 2), new THREE.MeshStandardMaterial({ map: canvasTex(256, 256, (x, W, H) => {
    x.fillStyle = '#fbfbf7'; x.fillRect(0, 0, W, H); x.fillStyle = anaer ? T.cap2 : T.cap; x.fillRect(0, 0, W, 40);
    x.fillStyle = '#16212f'; x.textAlign = 'center'; x.font = 'bold 34px sans-serif'; x.fillText('Hemocultivo', W / 2, 110); x.font = '30px sans-serif'; x.fillText(anaer ? 'anaeróbico' : 'aeróbico', W / 2, 160);
  }), roughness: 0.7 }));
  lab.position.y = 4.3; g.add(lab);
  g.traverse(o => { if (o.isMesh) o.userData.tube = T.id; });
  return { group: g, L: 10.1, T };
}

// Holder con aguja de doble punta: eje local +X; la punta para la vena hacia +X; el tubo entra por −X.
export function makeHolder({ hub = 0x1f7a3d } = {}) {
  const g = new THREE.Group();
  const bodyM = new THREE.MeshPhysicalMaterial({ color: 0xf4f7fb, roughness: 0.15, transmission: 0.75, thickness: 0.3, transparent: true, opacity: 0.55, side: THREE.DoubleSide, depthWrite: false });
  const body = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 0.95, 4.6, 32, 1, true), bodyM); body.rotation.z = Math.PI / 2; body.position.x = -2.3; g.add(body);
  const front = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 0.5, 0.5, 32), bodyM); front.rotation.z = -Math.PI / 2; front.position.x = 0.25; g.add(front);
  const flange = new THREE.Mesh(new THREE.BoxGeometry(0.2, 3.2, 2.2), new THREE.MeshPhysicalMaterial({ color: 0xf4f7fb, roughness: 0.2, transmission: 0.6, transparent: true, opacity: 0.7 })); flange.position.x = -4.6; g.add(flange);
  const hubM = new THREE.MeshPhysicalMaterial({ color: hub, roughness: 0.35, clearcoat: 0.4 });
  const nh = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.45, 1.1, 20), hubM); nh.rotation.z = -Math.PI / 2; nh.position.x = 1.05; g.add(nh);
  const steel = new THREE.MeshPhysicalMaterial({ color: 0xe6edf4, metalness: 1, roughness: 0.15 });
  const needle = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 3.8, 10), steel); needle.rotation.z = -Math.PI / 2; needle.position.x = 1.6 + 1.9; g.add(needle);
  // aguja posterior con manguito de goma (perfora el tapón del tubo)
  const back = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 1.6, 10), steel); back.rotation.z = Math.PI / 2; back.position.x = -0.6; g.add(back);
  const sleeve = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.13, 1.1, 14), new THREE.MeshStandardMaterial({ color: 0x8b8f96, roughness: 0.9, transparent: true, opacity: 0.6 })); sleeve.rotation.z = Math.PI / 2; sleeve.position.x = -0.55; g.add(sleeve);
  // escudo de seguridad abatible (se cierra sobre la aguja al final)
  const shield = new THREE.Group(); const sh = new THREE.Mesh(new THREE.BoxGeometry(3.6, 0.35, 0.7), new THREE.MeshPhysicalMaterial({ color: 0xf2a541, roughness: 0.4 })); sh.position.x = 1.8; shield.add(sh);
  shield.position.set(1, 0.45, 0); g.add(shield);
  g.userData = { tip: V(5.4, 0, 0), backTip: V(-1.4, 0, 0), mouth: V(-4.6, 0, 0), shield };
  return g;
}

// Etiqueta de texto plano (rack, flechas).
function textPlane(text, w, h, { color = '#e8eef8', bg = null, font = 'bold 64px sans-serif' } = {}) {
  const tex = canvasTex(512, Math.round(512 * h / w), (x, W, H) => { if (bg) { x.fillStyle = bg; x.fillRect(0, 0, W, H); } x.fillStyle = color; x.font = font; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(text, W / 2, H / 2); });
  return new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false }));
}

// -----------------------------------------------------------------------------
// Escena 1: tubos en una gradilla, en el orden de llenado.
export function createLineupScene() {
  const group = new THREE.Group();
  const items = [];
  const rack = new THREE.Mesh(new THREE.BoxGeometry(46, 1.2, 6), new THREE.MeshStandardMaterial({ color: 0xdfe6ec, roughness: 0.6 })); rack.position.set(1, 3, 0); rack.receiveShadow = true; group.add(rack);
  const base = new THREE.Mesh(new THREE.BoxGeometry(46, 0.6, 6), new THREE.MeshStandardMaterial({ color: 0xc9d3dc, roughness: 0.7 })); base.position.set(1, 0.3, 0); group.add(base);
  let x = -19;
  for (const T of TUBES) {
    if (T.bottle) {
      for (const an of [false, true]) { const b = makeBottle(T, an); b.group.position.set(x, 0.6, 0); group.add(b.group); items.push({ T, obj: b, x, anaer: an }); x += 4.2; }
      x += 1;
    } else {
      const t = makeTube(T); t.group.position.set(x, 0.6, 0); t.group.rotation.y = 1.15; t.setBlood(1); group.add(t.group); items.push({ T, obj: t, x }); x += 5.2;
    }
  }
  const arrow = textPlane('orden de llenado  →', 30, 3, { color: '#7dd3fc', font: 'bold 56px sans-serif' }); arrow.rotation.x = -Math.PI / 2; arrow.position.set(0, 0.65, 6.2); group.add(arrow);
  const holder = makeHolder(); holder.position.set(-6, 0.95, 12); holder.rotation.y = 0.2; group.add(holder);
  let sel = null;
  function select(id) {
    sel = id;
    for (const it of items) { const on = it.T.id === id; it.obj.group.position.y = 0.6 + (on ? 2.2 : 0); }
  }
  function labels() {
    const L = [];
    const seen = new Set();
    for (const it of items) {
      const key = it.T.id; if (seen.has(key + it.anaer)) continue; seen.add(key + it.anaer);
      if (it.T.bottle && it.anaer) continue;
      const top = it.obj.group.position.y + (it.obj.L || 10) + 1.2;
      L.push([it.T.n + ' · ' + it.T.corto, V(it.x + (it.T.bottle ? 2.1 : 0), top, 0), it.T.id === sel ? 'ok' : '']);
    }
    L.push(['Holder + aguja de doble punta', holder.position.clone().add(V(0, 2.2, 0))]);
    return L;
  }
  return { group, items, select, labels, holder };
}

// -----------------------------------------------------------------------------
// Escena 2: arrastre de aditivo por la aguja posterior del holder.
export function createCarryScene() {
  const group = new THREE.Group();
  const holder = makeHolder(); holder.position.set(6, 0, 0); group.add(holder);
  const arm = new THREE.Mesh(new THREE.CylinderGeometry(4, 4, 18, 40, 1, true, 0, Math.PI), new THREE.MeshPhysicalMaterial({ color: 0xe2b59a, roughness: 0.6, side: THREE.DoubleSide, transparent: true, opacity: 0.35 }));
  arm.rotation.x = Math.PI / 2; arm.position.set(14, -3.2, 0); group.add(arm);
  const drop = new THREE.Mesh(new THREE.SphereGeometry(0.16, 16, 10), new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: 0.1, emissive: 0x000000 })); group.add(drop);
  const cloud = new THREE.Mesh(new THREE.SphereGeometry(0.5, 20, 12), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.0, depthWrite: false })); group.add(cloud);
  const tubes = {};
  for (const T of TUBES) if (!T.bottle) { const t = makeTube(T); t.group.rotation.z = -Math.PI / 2; t.group.visible = false; group.add(t.group); tubes[T.id] = t; }
  const st = { a: 'citrato', b: 'suero', t: 0, phase: '' };
  const backTip = () => holder.localToWorld(holder.userData.backTip.clone());
  // posición del tubo según cuánto entró (k 0 fuera, 1 tapón perforado)
  const place = (tb, k, out = 0) => {
    const mouth = holder.position.clone().add(holder.userData.mouth);
    const capEnd = mouth.x + 3.4 * k; // el tapón avanza dentro del holder
    tb.group.position.set(capEnd - tb.L - out * 8, -out * 3, out * 6);
  };
  function update(dt) {
    st.t = (st.t + dt) % 11;
    const u = st.t / 11, A = tubes[st.a], B = tubes[st.b];
    for (const k in tubes) tubes[k].group.visible = k === st.a || k === st.b;
    const col = new THREE.Color(TUBES.find(x => x.id === st.a).cap);
    drop.material.color.copy(col); drop.material.emissive.copy(col).multiplyScalar(0.35);
    const inA = u < 0.1 ? u / 0.1 : u < 0.42 ? 1 : u < 0.5 ? 1 - (u - 0.42) / 0.08 : 0;
    const outA = u < 0.5 ? 0 : Math.min(1, (u - 0.5) / 0.08);
    place(A, inA, outA); A.setBlood(u < 0.12 ? 0 : Math.min(1, (u - 0.12) / 0.22));
    const inB = u < 0.56 ? 0 : Math.min(1, (u - 0.56) / 0.1);
    B.group.visible = u > 0.5; place(B, inB, 0); B.setBlood(u < 0.68 ? 0 : Math.min(1, (u - 0.68) / 0.22));
    holder.updateMatrixWorld(true);
    const bt = backTip();
    drop.visible = u > 0.42 && u < 0.7; drop.position.copy(bt).add(V(-0.05, -0.12, 0)); drop.scale.setScalar(u < 0.5 ? (u - 0.42) / 0.08 : 1);
    const k = u < 0.66 ? 0 : Math.min(1, (u - 0.66) / 0.12);
    cloud.visible = k > 0; cloud.material.color.copy(col); cloud.material.opacity = 0.55 * (1 - Math.max(0, (u - 0.9) / 0.1));
    cloud.position.copy(bt).add(V(-1.2 - k * 1.5, 0, 0)); cloud.scale.set(1 + k * 2.5, 0.9, 0.9);
    st.phase = u < 0.12 ? 'in' : u < 0.42 ? 'fillA' : u < 0.56 ? 'drop' : u < 0.7 ? 'inB' : 'result';
  }
  function labels() {
    const bt = backTip(), L = [];
    const u = st.t / 11;
    L.push(['Aguja posterior con manguito de goma', bt.clone().add(V(-0.5, 2.6, 0))]);
    if (u > 0.44 && u < 0.72) L.push(['Gota con aditivo del tubo anterior', bt.clone().add(V(0.2, -2.2, 0)), 'warn']);
    L.push(['Tubo 1: ' + TUBES.find(x => x.id === st.a).corto, tubes[st.a].group.position.clone().add(V(2.5, 2, 0))]);
    if (u > 0.55) L.push(['Tubo 2: ' + TUBES.find(x => x.id === st.b).corto, tubes[st.b].group.position.clone().add(V(2.5, -2, 0))]);
    return L;
  }
  return { group, st, update, labels, holder, focus: () => backTip() };
}

// -----------------------------------------------------------------------------
// Escena 3: llenado por vacío hasta la marca y mezcla por inversión.
export function createFillScene() {
  const group = new THREE.Group();
  const T = TUBES.find(t => t.id === 'citrato');
  const tube = makeTube(T); group.add(tube.group);
  const pivot = new THREE.Group(); pivot.position.y = 0; group.add(pivot);
  group.remove(tube.group); pivot.add(tube.group); tube.group.position.y = -tube.L / 2;
  const markLine = new THREE.Mesh(new THREE.TorusGeometry(0.9, 0.025, 6, 48), new THREE.MeshBasicMaterial({ color: 0x5eead4, depthTest: false, transparent: true })); markLine.rotation.x = Math.PI / 2; markLine.renderOrder = 5; tube.group.add(markLine); markLine.position.y = tube.markY;
  const st = { fill: 1, t: 0, inv: 0, phase: 'fill' };
  // 0–2,5 s llenado; 3–4 s 1.ª inversión; 5,5–9,5 s 4 inversiones; 9,5–12 s pausa
  function update(dt) {
    st.t = (st.t + dt) % 12.5;
    const t = st.t;
    tube.setBlood(Math.min(st.fill, st.fill * t / 2.5));
    let a = 0, inv = 0;
    const flip = (t0, d) => { const k = (t - t0) / d; return k <= 0 || k >= 1 ? 0 : Math.sin(k * Math.PI) * Math.PI; };
    if (t > 3 && t < 4) a = flip(3, 1);
    if (t >= 4) inv = 1;
    for (let i = 0; i < 4; i++) { const t0 = 5.5 + i; if (t > t0 && t < t0 + 1) a = flip(t0, 1); if (t >= t0 + 1) inv = 2 + i; }
    pivot.rotation.z = a;
    st.inv = inv; st.phase = t < 2.6 ? 'fill' : t < 4 ? 'first' : t < 5.5 ? 'wait' : t < 9.5 ? 'mix' : 'done';
  }
  const ratio = () => 9 * st.fill;
  function labels() {
    const L = [];
    const top = pivot.localToWorld(V(0, tube.L / 2 + 0.8, 0));
    const mk = tube.group.localToWorld(V(1, tube.markY, 0));
    if (pivot.rotation.z < 0.3) L.push(['Marca de llenado', mk.clone().add(V(2.2, 0, 0)), 'ok']);
    if (st.phase === 'fill') L.push(['El vacío aspira un volumen fijo', top.clone().add(V(3.5, 0.4, 0))]);
    return L;
  }
  return { group, st, update, labels, tube, ratio };
}
