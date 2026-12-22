// Manos enguantadas (modelo "generic-hand" de @webxr-input-profiles/assets, licencia MIT).
// Se posan flexionando cada dedo alrededor de un eje calculado (dirección del hueso × normal palmar),
// así no dependemos de cómo vienen orientados los huesos en el archivo.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import * as SkeletonUtils from 'three/addons/utils/SkeletonUtils.js';
import rightGLB from '../../assets/hands/right.glb';
import leftGLB from '../../assets/hands/left.glb';

const FINGERS = ['thumb', 'index-finger', 'middle-finger', 'ring-finger', 'pinky-finger'];
const KEYS = ['thumb', 'index', 'middle', 'ring', 'pinky'];
const JOINTS = { thumb: ['metacarpal', 'phalanx-proximal', 'phalanx-distal'], other: ['phalanx-proximal', 'phalanx-intermediate', 'phalanx-distal'] };

// Poses: flexión 0..1 por dedo; thumbIn acerca el pulgar a la palma; spread abre los dedos.
export const POSES = {
  relax:   { thumb: 0.25, index: 0.2, middle: 0.25, ring: 0.3, pinky: 0.35, thumbIn: 0.1 },
  flat:    { thumb: 0.05, index: 0.04, middle: 0.04, ring: 0.05, pinky: 0.06, thumbIn: -0.1 },
  palpate: { thumb: 0.15, index: 0.12, middle: 0.18, ring: 0.55, pinky: 0.65, thumbIn: 0.1 },
  pinch:   { thumb: 0.55, index: 0.5, middle: 0.8, ring: 0.95, pinky: 1, thumbIn: 0.55 },
  pen:     { thumb: 0.5, index: 0.38, middle: 0.55, ring: 0.85, pinky: 0.9, thumbIn: 0.5 },
  grip:    { thumb: 0.6, index: 0.78, middle: 0.85, ring: 0.88, pinky: 0.9, thumbIn: 0.6 },
  traction:{ thumb: 0.3, index: 0.2, middle: 0.3, ring: 0.55, pinky: 0.6, thumbIn: 0.35 },
  point:   { thumb: 0.55, index: 0.02, middle: 0.9, ring: 0.92, pinky: 0.95, thumbIn: 0.55 },
};

let parsed = null;
async function parse(buf) {
  const ab = buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength);
  return new Promise((res, rej) => new GLTFLoader().parse(ab, '', res, rej));
}
export async function loadHands() {
  if (!parsed) parsed = Promise.all([parse(rightGLB), parse(leftGLB)]);
  return parsed;
}

const GLOVE = () => new THREE.MeshPhysicalMaterial({ color: 0x4a63c9, roughness: 0.4, metalness: 0, clearcoat: 0.35, clearcoatRoughness: 0.5, sheen: 0.5, sheenColor: new THREE.Color(0xa8c4ff), sheenRoughness: 0.6 });

// Crea una mano: root (Object3D, en metros ×scale), setPose(pose, t?) mezcla hacia la pose.
export async function createHand(side = 'right', { scale = 100, material } = {}) {
  const [r, l] = await loadHands();
  const src = side === 'right' ? r : l;
  const model = SkeletonUtils.clone(src.scene);
  const mat = material || GLOVE();
  const bones = {};
  model.traverse(o => {
    if (o.isMesh) { o.material = mat; o.castShadow = true; o.frustumCulled = false; }
    o.matrixAutoUpdate = true;
    if (o.isBone) bones[o.name] = o;
  });
  model.updateMatrixWorld(true);
  // En el perfil WebXR las articulaciones vienen planas (todas hijas de Armature): se encadenan
  // conservando su posición en el mundo para que flexionar una falange arrastre a las siguientes.
  FINGERS.forEach((f, fi) => {
    const chain = ['wrist', ...(fi === 0 ? ['metacarpal', 'phalanx-proximal', 'phalanx-distal', 'tip'] : ['metacarpal', 'phalanx-proximal', 'phalanx-intermediate', 'phalanx-distal', 'tip']).map(j => `${f}-${j}`)];
    for (let k = 1; k < chain.length; k++) if (bones[chain[k]] && bones[chain[k - 1]]) bones[chain[k - 1]].attach(bones[chain[k]]);
  });
  model.updateMatrixWorld(true);
  const wrist = bones.wrist;
  const wp = new THREE.Vector3(); wrist.getWorldPosition(wp);
  const pIdx = new THREE.Vector3(); bones['index-finger-phalanx-proximal'].getWorldPosition(pIdx);
  const pPk = new THREE.Vector3(); bones['pinky-finger-phalanx-proximal'].getWorldPosition(pPk);
  const pMidTip = new THREE.Vector3(); bones['middle-finger-tip'].getWorldPosition(pMidTip);
  const along = pMidTip.clone().sub(wp).normalize();
  const across = pPk.clone().sub(pIdx).normalize();
  // normal palmar (signo: hacia la palma); para la mano izquierda el cruce se invierte
  let palm = new THREE.Vector3().crossVectors(along, across).normalize();
  if (side === 'left') palm.negate();
  const rig = [];
  FINGERS.forEach((f, fi) => {
    const js = fi === 0 ? JOINTS.thumb : JOINTS.other;
    js.forEach((j, ji) => {
      const b = bones[`${f}-${j}`]; if (!b) return;
      const child = b.children.find(c => c.isBone); if (!child) return;
      const bw = new THREE.Vector3(), cw = new THREE.Vector3();
      b.getWorldPosition(bw); child.getWorldPosition(cw);
      const dir = cw.sub(bw).normalize();
      // eje de flexión en mundo; para el pulgar se mezcla con el eje "along" (oposición)
      let axisW = new THREE.Vector3().crossVectors(dir, palm).normalize();
      if (fi === 0) axisW = axisW.multiplyScalar(0.55).add(along.clone().multiplyScalar(side === 'right' ? 0.45 : -0.45)).normalize();
      // a coordenadas locales del padre del hueso (la rotación del hueso es relativa al padre)
      const pq = new THREE.Quaternion(); b.parent.getWorldQuaternion(pq);
      const axisL = axisW.clone().applyQuaternion(pq.invert()).normalize();
      const maxA = fi === 0 ? [0.35, 0.7, 0.8][ji] : [1.45, 1.6, 1.05][ji];
      rig.push({ b, key: KEYS[fi], ji, axisL, maxA, q0: b.quaternion.clone() });
    });
  });
  const root = new THREE.Group();
  model.scale.setScalar(scale);
  // muñeca en el origen
  model.position.copy(wp).multiplyScalar(-scale);
  root.add(model);
  const cur = { ...POSES.relax };
  const tmp = new THREE.Quaternion();
  function apply() {
    for (const r of rig) {
      let a = (cur[r.key] ?? 0) * r.maxA;
      if (r.key === 'thumb' && r.ji === 0) a = (cur.thumbIn ?? 0) * 0.9;
      tmp.setFromAxisAngle(r.axisL, a);
      r.b.quaternion.copy(tmp).multiply(r.q0);
    }
  }
  apply();
  return {
    root, bones, along, palm, material: mat, rig,
    pose: cur,
    // guantes siempre opacos: lo de adentro se ve en la ventana "Dentro del cuerpo"
    ghost() { if (mat.opacity === 1 && !mat.transparent) return; mat.transparent = false; mat.opacity = 1; mat.depthWrite = true; mat.needsUpdate = true; },
    setPose(p, k = 1) { for (const key in p) cur[key] = (cur[key] ?? 0) + (p[key] - (cur[key] ?? 0)) * k; apply(); },
  };
}
