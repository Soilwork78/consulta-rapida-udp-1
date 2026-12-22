// Insumos clínicos genéricos para las escenas de técnica (unidades: centímetros).
import * as THREE from 'three';
import { realSkin } from './skin.js';

export const SKIN = (tone = 0xd6a184) => realSkin({ tone });

function canvasTex(w, h, draw) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  return t;
}

// Superficie de trabajo: cama/mesa con sabanilla absorbente.
export function makeBed({ w = 120, d = 70 } = {}) {
  const g = new THREE.Group();
  const top = new THREE.Mesh(new THREE.BoxGeometry(w, 4, d), new THREE.MeshStandardMaterial({ color: 0x5c6b7a, roughness: 0.9 }));
  top.position.y = -2; top.receiveShadow = true; g.add(top);
  const padTex = canvasTex(256, 256, (x, W, H) => {
    x.fillStyle = '#b9cfd9'; x.fillRect(0, 0, W, H);
    for (let k = 0; k < 2500; k++) { x.fillStyle = `rgba(${Math.random() < 0.5 ? '255,255,255' : '60,90,110'},${Math.random() * 0.06})`; x.fillRect(Math.random() * W, Math.random() * H, 2, 2); }
    x.strokeStyle = 'rgba(70,110,140,0.28)'; x.lineWidth = 2;
    for (let i = 0; i <= W; i += 32) { x.beginPath(); x.moveTo(i, 0); x.lineTo(i - W, H); x.stroke(); x.beginPath(); x.moveTo(i, 0); x.lineTo(i + W, H); x.stroke(); }
  });
  padTex.wrapS = padTex.wrapT = THREE.RepeatWrapping; padTex.repeat.set(4, 2.5);
  const pad = new THREE.Mesh(new THREE.BoxGeometry(w * 0.62, 0.25, d * 0.62), new THREE.MeshStandardMaterial({ map: padTex, roughness: 0.95 }));
  pad.position.y = 0.12; pad.receiveShadow = true; g.add(pad);
  return g;
}

// Contenedor de cortopunzantes (amarillo, tapa roja con boca de descarte).
export function makeSharps() {
  const g = new THREE.Group();
  const body = new THREE.Mesh(new THREE.CylinderGeometry(5.2, 4.6, 13, 28), new THREE.MeshPhysicalMaterial({ color: 0xf4c430, roughness: 0.45, clearcoat: 0.3 }));
  body.position.y = 6.5; body.castShadow = true; g.add(body);
  const lid = new THREE.Mesh(new THREE.CylinderGeometry(5.5, 5.5, 2, 28), new THREE.MeshPhysicalMaterial({ color: 0xd62d2d, roughness: 0.4, clearcoat: 0.4 }));
  lid.position.y = 14; lid.castShadow = true; g.add(lid);
  const mouth = new THREE.Mesh(new THREE.BoxGeometry(5, 0.4, 1.4), new THREE.MeshStandardMaterial({ color: 0x1a1a1a }));
  mouth.position.set(0, 15.05, 1.4); g.add(mouth);
  const lab = canvasTex(256, 128, (x, W, H) => {
    x.fillStyle = '#f4c430'; x.fillRect(0, 0, W, H);
    x.fillStyle = '#111'; x.font = 'bold 30px sans-serif'; x.textAlign = 'center';
    x.fillText('CORTOPUNZANTES', W / 2, 52); x.font = '22px sans-serif'; x.fillText('no sobrellenar', W / 2, 92);
  });
  const l = new THREE.Mesh(new THREE.CylinderGeometry(5.02, 4.72, 6, 28, 1, true, -0.8, 1.6), new THREE.MeshStandardMaterial({ map: lab, roughness: 0.6 }));
  l.position.y = 7; g.add(l);
  g.userData.mouth = new THREE.Vector3(0, 15.3, 1.4);
  return g;
}

// Jeringa (por defecto 10 mL). `fill` 0..1 controla el émbolo.
export function makeSyringe({ len = 9, r = 0.8, liquid = 0xdbefff, tipLen = 1, label = '' } = {}) {
  const g = new THREE.Group();
  const barrelMat = new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: 0.08, transmission: 0.9, thickness: 0.3, ior: 1.5, transparent: true, opacity: 0.6 });
  const barrel = new THREE.Mesh(new THREE.CylinderGeometry(r, r, len, 28, 1, true), barrelMat);
  barrel.rotation.z = Math.PI / 2; barrel.position.x = len / 2; g.add(barrel);
  const flange = new THREE.Mesh(new THREE.BoxGeometry(0.25, r * 3.6, r * 1.6), new THREE.MeshPhysicalMaterial({ color: 0xf4f7fa, roughness: 0.3, transmission: 0.5, thickness: 0.4 }));
  g.add(flange);
  const tip = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.32, tipLen, 16), new THREE.MeshPhysicalMaterial({ color: 0xf4f7fa, roughness: 0.2, transmission: 0.6, thickness: 0.3 }));
  tip.rotation.z = Math.PI / 2; tip.position.x = len + tipLen / 2; g.add(tip);
  const liq = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.94, r * 0.94, 1, 24), new THREE.MeshPhysicalMaterial({ color: liquid, roughness: 0.05, transmission: 0.6, thickness: 1, transparent: true, opacity: 0.75 }));
  liq.rotation.z = Math.PI / 2; g.add(liq);
  const plunger = new THREE.Group();
  const stopper = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.95, r * 0.95, 0.5, 24), new THREE.MeshStandardMaterial({ color: 0x2b2f36, roughness: 0.6 }));
  stopper.rotation.z = Math.PI / 2; plunger.add(stopper);
  const rod = new THREE.Mesh(new THREE.BoxGeometry(len, 0.18, r * 1.2), new THREE.MeshPhysicalMaterial({ color: 0xf4f7fa, roughness: 0.35 }));
  rod.position.x = -len / 2; plunger.add(rod);
  const rod2 = rod.clone(); rod2.rotation.x = Math.PI / 2; plunger.add(rod2);
  const thumb = new THREE.Mesh(new THREE.CylinderGeometry(r * 1.3, r * 1.3, 0.25, 24), new THREE.MeshPhysicalMaterial({ color: 0xf4f7fa, roughness: 0.35 }));
  thumb.rotation.z = Math.PI / 2; thumb.position.x = -len; plunger.add(thumb);
  g.add(plunger);
  if (label) {
    const t = canvasTex(256, 64, (x, W, H) => { x.fillStyle = 'rgba(255,255,255,0.0)'; x.fillRect(0, 0, W, H); x.fillStyle = '#1c4b8f'; x.font = 'bold 34px sans-serif'; x.fillText(label, 10, 44); });
    const lb = new THREE.Mesh(new THREE.CylinderGeometry(r * 1.01, r * 1.01, len * 0.5, 24, 1, true, 0, Math.PI), new THREE.MeshStandardMaterial({ map: t, transparent: true }));
    lb.rotation.z = Math.PI / 2; lb.rotation.x = Math.PI / 2; lb.position.x = len * 0.55; g.add(lb);
  }
  g.traverse(o => { if (o.isMesh) o.castShadow = true; });
  function setFill(f) {
    const L = Math.max(0.02, f * (len - 0.6));
    liq.scale.y = L; liq.position.x = len - L / 2;
    plunger.position.x = len - L - 0.25;
    liq.visible = f > 0.01;
  }
  setFill(1);
  return { group: g, setFill, len, tip: new THREE.Vector3(len + tipLen, 0, 0) };
}

// Aplicador de antiséptico (mango + esponja).
export function makeApplicator({ color = 0xf0d9a0 } = {}) {
  const g = new THREE.Group();
  const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.9, 1.1, 9, 20), new THREE.MeshPhysicalMaterial({ color: 0xf5f7fa, roughness: 0.35, clearcoat: 0.4 }));
  handle.rotation.z = Math.PI / 2; handle.position.x = -4.5; g.add(handle);
  const wing = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.6, 3.4), new THREE.MeshPhysicalMaterial({ color: 0xff8a1f, roughness: 0.4 }));
  wing.position.x = -8; g.add(wing);
  const neck = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.5, 2.6), new THREE.MeshPhysicalMaterial({ color: 0xf5f7fa, roughness: 0.35 }));
  neck.position.x = 0.4; g.add(neck);
  const sponge = new THREE.Mesh(new THREE.BoxGeometry(2.4, 1.2, 3), new THREE.MeshStandardMaterial({ color, roughness: 1 }));
  sponge.position.set(1.4, -0.7, 0); g.add(sponge);
  g.traverse(o => { if (o.isMesh) o.castShadow = true; });
  return { group: g, sponge };
}

// Etiqueta de rotulado (fecha, calibre, iniciales).
export function labelTexture(lines) {
  return canvasTex(256, 96, (x, W, H) => {
    x.fillStyle = '#ffffff'; x.fillRect(0, 0, W, H);
    x.strokeStyle = '#9aa7b8'; x.lineWidth = 3; x.strokeRect(2, 2, W - 4, H - 4);
    x.fillStyle = '#1b2a3d'; x.font = 'bold 26px sans-serif';
    lines.forEach((l, i) => x.fillText(l, 12, 34 + i * 30));
  });
}

// Gasa doblada.
export function makeGauze() {
  const t = canvasTex(128, 128, (x, W, H) => {
    x.fillStyle = '#fbfbf8'; x.fillRect(0, 0, W, H);
    x.strokeStyle = 'rgba(160,160,150,0.35)';
    for (let i = 0; i < W; i += 6) { x.beginPath(); x.moveTo(i, 0); x.lineTo(i, H); x.stroke(); x.beginPath(); x.moveTo(0, i); x.lineTo(W, i); x.stroke(); }
  });
  const m = new THREE.Mesh(new THREE.BoxGeometry(5, 0.4, 5), new THREE.MeshStandardMaterial({ map: t, roughness: 1 }));
  m.castShadow = true; m.receiveShadow = true;
  return m;
}

// Bandeja (riñonera simple rectangular).
export function makeTray({ w = 26, d = 16 } = {}) {
  const g = new THREE.Group();
  const mat = new THREE.MeshStandardMaterial({ color: 0xc9d3dc, metalness: 0.6, roughness: 0.35 });
  const base = new THREE.Mesh(new THREE.BoxGeometry(w, 0.3, d), mat); base.position.y = 0.15; base.receiveShadow = true; g.add(base);
  for (const [x, z, sx, sz] of [[0, d / 2, w, 0.3], [0, -d / 2, w, 0.3], [w / 2, 0, 0.3, d], [-w / 2, 0, 0.3, d]]) {
    const e = new THREE.Mesh(new THREE.BoxGeometry(sx, 1.6, sz), mat); e.position.set(x, 0.8, z); e.castShadow = true; g.add(e);
  }
  return g;
}

// Cinta/banda alrededor de un tubo de sección elíptica (ligadura, cinta de fijación).
export function makeBand({ ry, rz, width = 2.5, color = 0x3d7be0, gap = 0.12 }) {
  const N = 64, pos = [], idx = [], nor = [];
  for (let i = 0; i <= N; i++) {
    const a = (i / N) * Math.PI * 2;
    const y = Math.cos(a) * (ry + gap), z = Math.sin(a) * (rz + gap);
    const n = new THREE.Vector3(0, Math.cos(a) / (ry + gap), Math.sin(a) / (rz + gap)).normalize();
    for (const x of [-width / 2, width / 2]) { pos.push(x, y, z); nor.push(n.x, n.y, n.z); }
    if (i < N) { const k = i * 2; idx.push(k, k + 1, k + 2, k + 1, k + 3, k + 2); }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  geo.setIndex(idx);
  const m = new THREE.Mesh(geo, new THREE.MeshPhysicalMaterial({ color, roughness: 0.6, sheen: 0.4, side: THREE.DoubleSide }));
  m.castShadow = true;
  return m;
}
