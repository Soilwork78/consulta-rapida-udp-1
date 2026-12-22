// Rayos X en vivo (Foley): lupa que muestra por dentro, en el mismo instante, la vejiga, la uretra,
// el balón y la orina, mientras afuera se ve al paciente cubierto, la sonda fijada al muslo y la bolsa.
// Unidades: 1 = 1 mm. Paciente en decúbito supino. +x = hacia la cabeza; +y = arriba; +z = lado derecho
// del paciente (hacia la cámara). Anatomía femenina simplificada (uretra recta de ~4 cm).
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { fitCamera, viewLayout } from '../shared/layout.js';
import { frMM } from './data.js';

const ZOOM = 1.45;
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const sm = (a, b, x) => { const t = THREE.MathUtils.clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const lerp = (a, b, k) => a + (b - a) * k;
const V = (x, y, z) => new THREE.Vector3(x, y, z);

export const XR_SCEN = [
  { id: 'drena', t: 'Drenaje', sub: 'Altura de la bolsa' },
  { id: 'balon', t: 'Balón en la uretra', sub: 'Inflado antes de tiempo' },
  { id: 'dias', t: 'Días con sonda', sub: 'Biofilm e incrustación' },
];

// anatomía
const BLAD = V(22, -82, 0), BLAD_R = 34, BLAD_LEVEL = -82;      // nivel de la vejiga para la regla de la bolsa
const MATTRESS_Y = -120, BED_Z = 185;
const BAG_X = -262, BAG_Z = 222;

function xrayMat(color, { power = 2.2, base = 0.05, gain = 1, opacity = 1 } = {}) {
  return new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
    uniforms: { uColor: { value: new THREE.Color(color) }, uOp: { value: opacity }, uPow: { value: power }, uBase: { value: base }, uGain: { value: gain }, uFoc: { value: new THREE.Vector4(0, 0, 0, 0) }, uT: { value: 0 } },
    vertexShader: `varying vec3 vN; varying vec3 vV; varying vec3 vW;
      void main(){ vec4 mv = modelViewMatrix * vec4(position,1.0); vN = normalize(normalMatrix * normal); vV = normalize(-mv.xyz); vW = (modelMatrix * vec4(position,1.0)).xyz; gl_Position = projectionMatrix * mv; }`,
    fragmentShader: `uniform vec3 uColor; uniform float uOp; uniform float uPow; uniform float uBase; uniform float uGain; uniform vec4 uFoc; uniform float uT;
      varying vec3 vN; varying vec3 vV; varying vec3 vW;
      void main(){
        float f = pow(1.0 - abs(dot(normalize(vN), normalize(vV))), uPow);
        float foc = uFoc.w > 0.0 ? exp(-pow(length(vW - uFoc.xyz) / uFoc.w, 2.0)) : 1.0;
        float a = (uBase + uGain * f) * uOp * foc * (1.0 + (uFoc.w > 0.0 ? 0.25 * sin(uT * 5.0) : 0.0));
        gl_FragColor = vec4(uColor * a, a);
      }`,
  });
}

export function createXray({ canvas }) {
  const outS = new THREE.Scene(), inS = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(32, 1, 1, 8000);
  const controls = new OrbitControls(camera, canvas);
  controls.enabled = false; controls.enableDamping = true; controls.dampingFactor = 0.08;
  controls.mouseButtons = { LEFT: null, MIDDLE: THREE.MOUSE.DOLLY, RIGHT: THREE.MOUSE.ROTATE };
  controls.touches = { ONE: null, TWO: THREE.TOUCH.DOLLY_ROTATE };
  controls.minDistance = 160; controls.maxDistance = 1300; controls.maxPolarAngle = Math.PI * 0.49;
  controls.minAzimuthAngle = -0.5; controls.maxAzimuthAngle = 1.2;
  const HOME = { pos: V(160, 560, 1180), tgt: V(-120, -170, 70) };

  // ---------------- exterior ----------------
  let envReady = false;
  const dome = new THREE.Mesh(new THREE.SphereGeometry(5000, 32, 16), new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false,
    uniforms: { a: { value: new THREE.Color(0x16202e) }, b: { value: new THREE.Color(0x05080e) } },
    vertexShader: 'varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
    fragmentShader: 'uniform vec3 a; uniform vec3 b; varying vec3 vP; void main(){ gl_FragColor = vec4(mix(b, a, smoothstep(-0.2, 0.8, vP.y)), 1.0); }',
  }));
  outS.add(dome);
  outS.add(new THREE.HemisphereLight(0xdce8ff, 0x1a1410, 0.3));
  const spot = new THREE.SpotLight(0xfff3e6, 6e5, 0, 0.5, 0.6, 2); spot.position.set(-60, 900, 420); spot.target.position.set(-90, -100, 40);
  spot.castShadow = true; spot.shadow.mapSize.set(2048, 2048); spot.shadow.bias = -0.0004; spot.shadow.normalBias = 0.8; spot.shadow.radius = 8; spot.shadow.camera.near = 300; spot.shadow.camera.far = 2200;
  outS.add(spot, spot.target);
  const key = new THREE.DirectionalLight(0xfff1e2, 0.9); key.position.set(-100, 400, 300); outS.add(key);
  const rimL = new THREE.DirectionalLight(0x8fe6ff, 1.2); rimL.position.set(-300, 200, -500); outS.add(rimL);

  const floor = new THREE.Mesh(new THREE.PlaneGeometry(4000, 3000).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ color: 0x141c27, roughness: 0.95 }));
  floor.position.y = -620; floor.receiveShadow = true; outS.add(floor);
  // cama: colchón y marco
  const mat = new THREE.Mesh(new THREE.BoxGeometry(1100, 120, BED_Z * 2, 1, 1, 1), new THREE.MeshStandardMaterial({ color: 0x8fa6bb, roughness: 0.95 }));
  mat.position.set(-150, MATTRESS_Y - 60, 0); mat.receiveShadow = true; mat.castShadow = true; outS.add(mat);
  const frameMat = new THREE.MeshStandardMaterial({ color: 0x9aa6b4, metalness: 0.7, roughness: 0.35 });
  const rail = new THREE.Mesh(new THREE.BoxGeometry(1100, 26, 22), frameMat); rail.position.set(-150, MATTRESS_Y - 150, BED_Z + 6); outS.add(rail);
  const sheet = new THREE.Mesh(new THREE.BoxGeometry(1104, 4, BED_Z * 2 + 4), new THREE.MeshStandardMaterial({ color: 0xe8eef3, roughness: 0.9 }));
  sheet.position.set(-150, MATTRESS_Y + 1, 0); sheet.receiveShadow = true; outS.add(sheet);

  // cuerpo: abdomen y muslos (piel), sábana sobre la pelvis
  const skinMat = new THREE.MeshPhysicalMaterial({ color: 0xc98d6b, roughness: 0.55, sheen: 0.4, sheenColor: new THREE.Color(0xffd8c2), clearcoat: 0.08 });
  const abdomen = new THREE.Mesh(new THREE.SphereGeometry(1, 64, 40), skinMat);
  abdomen.scale.set(230, 118, 170); abdomen.position.set(110, MATTRESS_Y, 0); abdomen.castShadow = true; abdomen.receiveShadow = true; outS.add(abdomen);
  const thighGeo = new THREE.CylinderGeometry(62, 50, 420, 40, 1).rotateZ(Math.PI / 2);
  const thighs = [-1, 1].map(s => { const m = new THREE.Mesh(thighGeo, skinMat); m.position.set(-250, MATTRESS_Y + 56, s * 72); m.castShadow = m.receiveShadow = true; outS.add(m); return m; });
  // sábana: plano subdividido que cae sobre pelvis y raíz de los muslos
  const drapeGeo = new THREE.PlaneGeometry(210, 390, 60, 80).rotateX(-Math.PI / 2);
  { const p = drapeGeo.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i) - 140, z = p.getZ(i);
      const tAbd = 1 - (x - 110) ** 2 / 230 ** 2 - z ** 2 / 170 ** 2;
      const hAbd = tAbd > 0 ? MATTRESS_Y + 118 * Math.sqrt(tAbd) : -1e9;
      let hTh = -1e9;
      for (const s of [-1, 1]) { const dz = z - s * 72, r = 62 - (x < -40 ? 0 : 0); if (Math.abs(dz) < r) hTh = Math.max(hTh, MATTRESS_Y + 56 + Math.sqrt(r * r - dz * dz)); }
      const between = MATTRESS_Y + 56 + 20 * Math.exp(-(z * z) / 900);
      let h = Math.max(hAbd, hTh, x < -30 ? between : -1e9, MATTRESS_Y + 8);
      const edge = Math.abs(z) > 150 ? (Math.abs(z) - 150) * 1.6 : 0;
      p.setXYZ(i, x, Math.max(MATTRESS_Y + 4, h + 4 - edge), z);
    }
    drapeGeo.computeVertexNormals(); }
  const drape = new THREE.Mesh(drapeGeo, new THREE.MeshStandardMaterial({ color: 0x7fb3b0, roughness: 0.92, side: THREE.DoubleSide }));
  drape.castShadow = drape.receiveShadow = true; outS.add(drape);

  // ---------------- interior ----------------
  inS.add(new THREE.AmbientLight(0x9fb8d8, 0.6));
  const ik = new THREE.DirectionalLight(0xffffff, 2.0); ik.position.set(-40, 300, 220); inS.add(ik);
  const gAb = new THREE.Mesh(abdomen.geometry, xrayMat(0x5eead4, { power: 2.6, base: 0.01, gain: 0.45 })); gAb.scale.copy(abdomen.scale); gAb.position.copy(abdomen.position); inS.add(gAb);
  thighs.forEach(t => { const g = new THREE.Mesh(thighGeo, xrayMat(0x5eead4, { power: 2.6, base: 0.01, gain: 0.4 })); g.position.copy(t.position); inS.add(g); });
  const boneM = () => xrayMat(0xe0f2fe, { power: 1.6, base: 0.04, gain: 0.8 });
  const pubis = new THREE.Mesh(new THREE.TorusGeometry(50, 8, 16, 48, Math.PI), boneM());
  pubis.rotation.y = Math.PI / 2; pubis.position.set(-14, -102, 0); inS.add(pubis);
  for (const s of [-1, 1]) {
    const head = new THREE.Mesh(new THREE.SphereGeometry(23, 28, 18), boneM()); head.position.set(-30, -88, s * 92); inS.add(head);
    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(13, 12, 300, 20).rotateZ(Math.PI / 2), boneM()); shaft.position.set(-190, -66, s * 76); shaft.rotation.y = s * 0.06; inS.add(shaft);
    const ilium = new THREE.Mesh(new THREE.SphereGeometry(1, 32, 20), boneM()); ilium.scale.set(70, 22, 46); ilium.position.set(40, -70, s * 110); ilium.rotation.z = 0.25; inS.add(ilium);
  }
  const bladWall = new THREE.Mesh(new THREE.SphereGeometry(BLAD_R, 48, 32), xrayMat(0xfacc15, { power: 1.6, base: 0.06, gain: 1.0 }));
  bladWall.position.copy(BLAD); inS.add(bladWall);
  const urineMat = new THREE.MeshBasicMaterial({ color: 0xd9a514, transparent: true, opacity: 0.22, depthWrite: false });
  const bladUrine = new THREE.Mesh(new THREE.SphereGeometry(BLAD_R - 1.5, 40, 24), urineMat); bladUrine.position.copy(BLAD); inS.add(bladUrine);

  // eje de la sonda: desde la punta (dentro de la vejiga) hasta la bolsa. El tramo final se recalcula con la altura de la bolsa.
  const DEEP = [V(54, -90, 0), V(32, -96, 0), V(10, -101, 0), V(-5, -103, 0), V(-20, -99, 0), V(-35, -95, 0), V(-50, -90, 0), V(-62, -86, 0), V(-92, -62, 8), V(-126, -22, 20), V(-152, -2, 34)];
  const OUT = [V(-200, -1, 50), V(-238, -1, 56), V(-258, -24, 110), V(-262, -70, 165), V(-262, -112, 200)];
  const URETHRA = new THREE.CatmullRomCurve3([V(-5, -103, 0), V(-20, -99, 0), V(-35, -95, 0), V(-50, -90, 0), V(-64, -85, 0)]);
  const urethraMat = xrayMat(0xfb7185, { power: 1.6, base: 0.07, gain: 1.1 });
  const urethra = new THREE.Mesh(new THREE.TubeGeometry(URETHRA, 60, 4, 20, false), urethraMat); inS.add(urethra);
  const distMat = xrayMat(0xff3b30, { power: 1.2, base: 0.15, gain: 1.4, opacity: 0 });
  const distension = new THREE.Mesh(new THREE.SphereGeometry(1, 32, 20), distMat); inS.add(distension);

  const cathInMat = new THREE.MeshPhysicalMaterial({ color: 0xf6f0e6, roughness: 0.35, transmission: 0.25, emissive: 0x1a1406 });
  const cathOutMat = new THREE.MeshPhysicalMaterial({ color: 0xf3efe8, roughness: 0.3, transmission: 0.35, thickness: 1, transparent: true, opacity: 0.95 });
  const tubingMat = new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: 0.15, transmission: 0.85, thickness: 1, transparent: true, opacity: 0.55 });
  const balloonMat = new THREE.MeshPhysicalMaterial({ color: 0xfff7ed, roughness: 0.2, transmission: 0.6, thickness: 2, transparent: true, opacity: 0.85, emissive: 0x2a2010 });
  const balloon = new THREE.Mesh(new THREE.SphereGeometry(1, 36, 24), balloonMat); inS.add(balloon);
  const eyeMat = new THREE.MeshBasicMaterial({ color: 0x0b1220 });
  const eyes = [0, 1].map(() => { const e = new THREE.Mesh(new THREE.SphereGeometry(1, 12, 8), eyeMat); inS.add(e); return e; });

  const catG = new THREE.Group(); inS.add(catG);
  const catOutG = new THREE.Group(); outS.add(catOutG);
  // bolsa recolectora
  const bagG = new THREE.Group(); outS.add(bagG);
  const bagShell = new THREE.Mesh(new THREE.BoxGeometry(14, 190, 120), new THREE.MeshPhysicalMaterial({ color: 0xeef4f8, roughness: 0.25, transmission: 0.3, thickness: 2, transparent: true, opacity: 0.45, depthWrite: false }));
  bagG.add(bagShell);
  const bagUrineMat = new THREE.MeshStandardMaterial({ color: 0xe0a91c, roughness: 0.3 });
  const bagUrine = new THREE.Mesh(new THREE.BoxGeometry(10, 1, 112), bagUrineMat); bagG.add(bagUrine);
  const sediment = new THREE.Mesh(new THREE.BoxGeometry(10.5, 1, 112), new THREE.MeshStandardMaterial({ color: 0xcfc6b0, roughness: 0.9 })); bagG.add(sediment);
  for (let i = 1; i < 6; i++) { const l = new THREE.Mesh(new THREE.BoxGeometry(14.6, 0.8, 14), new THREE.MeshBasicMaterial({ color: 0x64748b })); l.position.set(0, -95 + i * 30, -48); bagG.add(l); }
  const valve = new THREE.Mesh(new THREE.CylinderGeometry(5, 5, 22, 16), new THREE.MeshStandardMaterial({ color: 0x3b82f6, roughness: 0.4 })); valve.position.y = -106; bagG.add(valve);
  const hook = new THREE.Mesh(new THREE.TorusGeometry(12, 2.5, 8, 24, Math.PI), frameMat); hook.position.set(0, 100, 0); hook.rotation.y = Math.PI / 2; bagG.add(hook);
  // fijación al muslo
  const secure = new THREE.Mesh(new THREE.BoxGeometry(46, 4, 30), new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.8 }));
  secure.position.set(-222, -2, 54); secure.rotation.y = -0.15; outS.add(secure);

  // marcadores de flujo de orina (interior y tubuladura)
  const NU = 90;
  const flowIn = new THREE.InstancedMesh(new THREE.SphereGeometry(1.1, 8, 6), new THREE.MeshBasicMaterial({ color: 0xffd34d }), NU); flowIn.frustumCulled = false; inS.add(flowIn);
  const flowOut = new THREE.InstancedMesh(new THREE.SphereGeometry(1.5, 8, 6), new THREE.MeshStandardMaterial({ color: 0xf2b416, emissive: 0x4a3300 }), NU); flowOut.frustumCulled = false; outS.add(flowOut);
  const FU = Array.from({ length: NU }, (_, i) => ({ u: i / NU, j: Math.random() }));
  // biofilm y cristales
  const NBF = 520;
  const bio = new THREE.InstancedMesh(new THREE.CapsuleGeometry(0.35, 1.2, 3, 6), new THREE.MeshStandardMaterial({ color: 0x84cc16, emissive: 0x1c3000, roughness: 0.6 }), NBF); bio.frustumCulled = false; inS.add(bio);
  const BF = Array.from({ length: NBF }, () => ({ k: Math.random(), s: Math.random(), a: Math.random() * Math.PI * 2, r: new THREE.Euler(Math.random() * 6, Math.random() * 6, Math.random() * 6) }));
  const NCR = 90;
  const crys = new THREE.InstancedMesh(new THREE.OctahedronGeometry(1.2, 0), new THREE.MeshStandardMaterial({ color: 0xe7e5e4, roughness: 0.4, emissive: 0x222222 }), NCR); crys.frustumCulled = false; inS.add(crys);
  const CR = Array.from({ length: NCR }, () => ({ k: Math.random(), s: Math.random(), a: Math.random() * Math.PI * 2, r: new THREE.Euler(Math.random() * 6, Math.random() * 6, Math.random() * 6) }));
  const bacteria = new THREE.InstancedMesh(new THREE.CapsuleGeometry(0.6, 1.6, 3, 6), new THREE.MeshStandardMaterial({ color: 0xa3e635, emissive: 0x203600 }), 160); bacteria.frustumCulled = false; inS.add(bacteria);
  const BA = Array.from({ length: 160 }, () => ({ k: Math.random(), p: new THREE.Vector3().randomDirection().multiplyScalar(Math.cbrt(Math.random()) * (BLAD_R - 5)), r: new THREE.Euler(Math.random() * 6, Math.random() * 6, Math.random() * 6) }));

  // ---------------- estado y construcción ----------------
  const S = { scen: 'drena', fr: 16, bag: -330, ml: 0, days: 0, full: false, on: false };
  let path = null, inLen = 0, totalLen = 0, shift = 0, tipP = V(0, 0, 0), balP = V(0, 0, 0), rc = 2.67;
  const bagTopY = () => S.bag + 95;

  function buildPath() {
    const top = V(BAG_X, bagTopY() + 6, BAG_Z);
    const outPts = OUT.slice();
    if (bagTopY() > -112) { outPts.length = 3; outPts.push(V(BAG_X, Math.max(bagTopY() + 40, -20), BAG_Z - 40)); }
    path = new THREE.CatmullRomCurve3([...DEEP, ...outPts, top], false, 'catmullrom', 0.4);
    totalLen = path.getLength();
    // largo hasta el meato
    const tmp = new THREE.CatmullRomCurve3(DEEP.slice(0, 8)); inLen = tmp.getLength();
  }
  const atLen = (L, out = new THREE.Vector3()) => path.getPointAt(THREE.MathUtils.clamp(L / totalLen, 0, 1), out);

  function buildCatheter() {
    rc = frMM(S.fr) / 2;
    buildPath();
    shift = S.scen === 'balon' ? 46 : 0;            // la sonda quedó 46 mm más afuera: el balón cae en la uretra
    catG.clear(); catOutG.clear();
    const u0 = shift / totalLen, uMeat = (inLen + 2) / totalLen, uHub = (inLen + 125) / totalLen;
    const sub = (a, b) => { const pts = []; for (let i = 0; i <= 40; i++) pts.push(path.getPointAt(lerp(a, b, i / 40))); return new THREE.CatmullRomCurve3(pts); };
    catG.add(new THREE.Mesh(new THREE.TubeGeometry(sub(u0, uMeat), 120, rc, 18, false), cathInMat));
    const tipCap = new THREE.Mesh(new THREE.SphereGeometry(rc, 18, 12), cathInMat); atLen(shift, tipCap.position); catG.add(tipCap);
    const outCath = new THREE.Mesh(new THREE.TubeGeometry(sub(u0, uHub), 160, rc, 18, false), cathOutMat); outCath.castShadow = true; catOutG.add(outCath);
    // embudo (conexión a la bolsa) y tubuladura
    const funnel = new THREE.Mesh(new THREE.CylinderGeometry(rc * 1.9, rc * 1.2, 30, 18), new THREE.MeshStandardMaterial({ color: '#f97316', roughness: 0.4 }));
    const pH = path.getPointAt(uHub), dH = path.getTangentAt(uHub); funnel.position.copy(pH); funnel.quaternion.setFromUnitVectors(V(0, 1, 0), dH); catOutG.add(funnel);
    const tubing = new THREE.Mesh(new THREE.TubeGeometry(sub(uHub, 1), 200, 4.2, 14, false), tubingMat); tubing.castShadow = true; catOutG.add(tubing);
    const col = new THREE.Mesh(new THREE.TubeGeometry(sub(uHub, 1), 200, 2.6, 10, false), new THREE.MeshStandardMaterial({ color: 0xe8b12a, transparent: true, opacity: 0.55, roughness: 0.4 }));
    catOutG.add(col); catOutG.userData.col = col;
    tipP = atLen(shift);
    balP = atLen(shift + 24);
    eyes.forEach((e, i) => { atLen(shift + 6 + i * 7, e.position); e.position.y += rc * 0.75; e.scale.set(rc * 0.55, rc * 0.4, rc * 0.55); });
    bagG.position.set(BAG_X, S.bag, BAG_Z);
  }

  // ---------------- composición: lupa ----------------
  let rt = null;
  const quadCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  const lensU = { tIn: { value: null }, uC: { value: new THREE.Vector2() }, uR: { value: 150 }, uZ: { value: ZOOM }, uRes: { value: new THREE.Vector2(1, 1) }, uT: { value: 0 }, uFull: { value: 0 }, uPr: { value: 1 } };
  const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({
    uniforms: lensU, transparent: true, depthTest: false, depthWrite: false,
    blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
    vertexShader: 'void main(){ gl_Position = vec4(position.xy, 0.0, 1.0); }',
    fragmentShader: `uniform sampler2D tIn; uniform vec2 uC; uniform float uR; uniform float uZ; uniform vec2 uRes; uniform float uT; uniform float uFull; uniform float uPr;
      void main(){
        vec2 p = gl_FragCoord.xy; float d = length(p - uC);
        float R = mix(uR, 1e6, uFull);
        vec2 q = mix(uC + (p - uC) / uZ, p, uFull);
        vec3 col = texture2D(tIn, q / uRes).rgb;
        col += vec3(0.0, 0.05, 0.07) * (1.0 - smoothstep(0.0, R, d)) * (1.0 - uFull);
        vec2 g = abs(fract(q / (26.0 * uPr)) - 0.5);
        col += vec3(0.25, 0.95, 0.85) * (1.0 - smoothstep(0.0, 0.025, min(g.x, g.y))) * 0.045;
        float scan = 0.5 + 0.5 * sin((q.y / uPr) * 1.2 - uT * 3.0);
        col *= 0.96 + 0.04 * scan;
        float inside = 1.0 - smoothstep(R - 1.5 * uPr, R + 0.5 * uPr, d);
        col *= mix(1.0, 0.7, smoothstep(R * 0.55, R, d) * (1.0 - uFull));
        float ring = exp(-pow((d - R) / (1.6 * uPr), 2.0)) * (1.0 - uFull);
        float glow = exp(-pow((d - R) / (14.0 * uPr), 2.0)) * 0.28 * (1.0 - uFull);
        float ang = atan(p.y - uC.y, p.x - uC.x);
        float ticks = step(0.92, fract(ang * 36.0 / 6.2831853)) * exp(-pow((d - R + 7.0 * uPr) / (2.2 * uPr), 2.0)) * (1.0 - uFull);
        vec3 rc = vec3(0.37, 0.92, 0.83);
        gl_FragColor = vec4(col * inside + rc * (ring * 1.3 + glow + ticks * 0.6), inside);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  }));
  const quadS = new THREE.Scene(); quadS.add(quad);

  // ---------------- DOM ----------------
  const bar = document.createElement('div'); bar.id = 'xbar'; bar.hidden = true; document.body.appendChild(bar);
  const hud = document.createElement('div'); hud.id = 'xhud'; hud.hidden = true; document.body.appendChild(hud);
  const tagsEl = document.createElement('div'); tagsEl.id = 'xtags'; document.body.appendChild(tagsEl);
  const hint = document.createElement('div'); hint.id = 'xhint'; hint.hidden = true; hint.innerHTML = '<span>✥</span> Arrastra la lupa sobre la pelvis';
  document.body.appendChild(hint);
  const lensTag = document.createElement('div'); lensTag.id = 'xlens'; lensTag.textContent = 'RAYOS X · mismo instante'; document.body.appendChild(lensTag); lensTag.hidden = true;

  const reflux = () => S.scen === 'drena' && S.bag > BLAD_LEVEL;
  const bagLabel = v => v > BLAD_LEVEL ? 'sobre la vejiga' : v > MATTRESS_Y - 90 ? 'casi al nivel de la vejiga' : 'bajo la vejiga';
  let onChange = () => {};
  function renderBar() {
    const sl = S.scen === 'drena'
      ? { lab: 'Altura de la bolsa', min: -400, max: 40, step: 2, v: S.bag, fmt: v => bagLabel(+v) }
      : S.scen === 'balon'
        ? { lab: 'Agua en el balón', min: 0, max: 10, step: 0.1, v: S.ml, fmt: v => (+v).toFixed(1).replace('.', ',') + ' mL' }
        : { lab: 'Días con la sonda', min: 0, max: 30, step: 0.1, v: S.days, fmt: v => 'día ' + Math.round(+v) };
    bar.innerHTML = `<div class="xs">${XR_SCEN.map(s => `<button class="${s.id === S.scen ? 'on' : ''}" data-s="${s.id}"><b>${s.t}</b><small>${s.sub}</small></button>`).join('')}</div>
      <label class="xr"><span>${sl.lab}</span><input type="range" min="${sl.min}" max="${sl.max}" step="${sl.step}" value="${sl.v}"><b>${sl.fmt(sl.v)}</b></label>
      ${S.on ? `<button class="xf ${S.full ? 'on' : ''}" title="Ver todo por dentro / volver a la lupa">${S.full ? '◎ Lupa' : '◉ Todo por dentro'}</button>` : ''}
      <button class="xon ${S.on ? 'on' : ''}" title="${S.on ? 'Apagar los rayos X' : 'Encender los rayos X para ver por dentro'}">${S.on ? '✕ Apagar rayos X' : '◉ Activar rayos X'}</button>`;
    bar.querySelectorAll('.xs button').forEach(b => b.onclick = () => setScen(b.dataset.s));
    const inp = bar.querySelector('input'), out = bar.querySelector('.xr b');
    inp.oninput = () => {
      const v = +inp.value; out.textContent = sl.fmt(v);
      if (S.scen === 'drena') { S.bag = v; buildCatheter(); } else if (S.scen === 'balon') S.ml = v; else S.days = v;
      renderHud(); onChange();
    };
    const xf = bar.querySelector('.xf'); if (xf) xf.onclick = () => { S.full = !S.full; renderBar(); };
    bar.querySelector('.xon').onclick = () => setOn(!S.on);
  }
  function setOn(v) { S.on = v; if (!v) S.full = false; lens.user = false; lens.place = v; renderBar(); onChange(); }
  function setScen(id) {
    S.scen = id; S.bag = -330; S.ml = id === 'balon' ? 4 : 10; S.days = id === 'dias' ? 7 : 0;
    buildCatheter(); renderBar(); renderHud(); onChange();
  }
  function renderHud() {
    let h = '';
    if (S.scen === 'drena') {
      const bad = reflux();
      h = `<div class="big ${bad ? 'warn' : 'ok'}"><b>${bad ? '✗' : '✓'}</b><span>Bolsa ${bagLabel(S.bag)}</span></div>
        <div class="msg ${bad ? 'warn' : 'ok'}">${bad ? 'La orina vuelve de la tubuladura a la vejiga: arrastra bacterias y aumenta el riesgo de infección.' : 'La orina baja por gravedad y no puede volver a la vejiga.'}</div>
        <div class="row">Bolsa siempre bajo la vejiga y sin tocar el suelo · tubuladura sin acodaduras</div>
        <div class="row"><b>${S.fr} Fr</b> = ${frMM(S.fr).toFixed(1).replace('.', ',')} mm · usar el menor calibre que drene bien</div>`;
    } else if (S.scen === 'balon') {
      const k = S.ml / 10;
      h = `<div class="big warn"><b>${S.ml.toFixed(1).replace('.', ',')}<i> mL</i></b><span>de agua en un balón<br>que está en la uretra</span></div>
        <div class="row sg on">● Sin salida de orina por la sonda</div>
        <div class="row sg ${k > 0.15 ? 'on' : ''}">${k > 0.15 ? '●' : '○'} Dolor intenso al inflar</div>
        <div class="row sg ${k > 0.5 ? 'on' : ''}">${k > 0.5 ? '●' : '○'} Posible sangre en el meato: lesión de la uretra</div>
        <div class="msg warn">Inflar solo cuando sale orina. Si duele: desinflar, avanzar y volver a comprobar.</div>`;
    } else {
      const d = Math.round(S.days);
      h = `<div class="big ${d >= 3 ? 'warn' : 'ok'}"><b>Día ${d}</b><span>con la sonda instalada</span></div>
        <div class="row">Bacteriuria: <b>3–7 % más cada día</b> con sonda <small>(CDC)</small></div>
        <div class="row sg ${d >= 1 ? 'on' : ''}">${d >= 1 ? '●' : '○'} Biofilm sobre la superficie de la sonda</div>
        <div class="row sg ${d >= 14 ? 'on' : ''}">${d >= 14 ? '●' : '○'} Incrustación en los ojos: puede tapar la sonda</div>
        <div class="msg ${d >= 3 ? 'warn' : 'ok'}">Evaluar cada día si sigue siendo necesaria y retirarla apenas deje de serlo.</div>`;
    }
    hud.innerHTML = h;
  }

  const pv = new THREE.Vector3();
  const tagDefs = () => {
    const T = [
      { t: 'Vejiga', p: BLAD.clone().add(V(0, BLAD_R + 4, 0)), inn: true },
      { t: S.scen === 'balon' ? 'Balón inflado en la uretra' : 'Balón en el cuello vesical', p: balP.clone().add(V(0, 14, 0)), inn: true, w: S.scen === 'balon' },
      { t: 'Uretra', p: URETHRA.getPoint(0.75).add(V(0, -8, 0)), inn: true },
      { t: 'Pubis', p: V(-14, -46, 0), inn: true },
      { t: 'Fijación al muslo', p: secure.position.clone().add(V(0, 10, 0)), inn: false },
      { t: 'Bolsa recolectora', p: V(BAG_X, S.bag + 108, BAG_Z), inn: false, w: reflux() },
    ];
    if (S.scen === 'dias' && S.days >= 1) T.push({ t: 'Biofilm', p: atLen(shift + 40).add(V(0, rc + 3, 0)), inn: true, w: true });
    if (S.scen === 'dias' && S.days >= 14) T.push({ t: 'Cristales en los ojos', p: tipP.clone().add(V(0, -rc - 4, 0)), inn: true, w: true });
    if (reflux()) T.push({ t: 'Orina de vuelta a la vejiga', p: atLen(inLen - 10).add(V(0, 8, 0)), inn: true, w: true });
    if (S.scen === 'balon' && S.ml > 5) T.push({ t: 'Posible sangre', p: atLen(inLen + 60).add(V(0, 8, 0)), inn: false, w: true });
    return T;
  };
  let tagKey = '';
  function renderTags(w, h, L) {
    const defs = tagDefs(), k = defs.map(d => d.t).join('|');
    if (k !== tagKey) { tagKey = k; tagsEl.innerHTML = defs.map(d => `<div class="xt ${d.inn ? 'in' : 'out'} ${d.w ? 'w' : ''}"><b>${esc(d.t)}</b></div>`).join(''); }
    const els = tagsEl.children;
    defs.forEach((d, i) => {
      pv.copy(d.p).project(camera);
      let x = (pv.x * 0.5 + 0.5) * w, y = (-pv.y * 0.5 + 0.5) * h;
      if (d.inn && !S.full) { x = L.x + (x - L.x) * ZOOM; y = L.y + (y - L.y) * ZOOM; }
      const inL = S.full || Math.hypot(x - L.x, y - L.y) < L.r - 8;
      const show = pv.z < 1 && (d.inn ? inL : (!inL || S.full) && !S.full) && x > 0 && x < w && y > 0 && y < h;
      const el = els[i]; if (!el) return;
      el.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px)`; el.style.opacity = show ? 1 : 0;
    });
  }

  const lens = { x: 0, y: 0, tx: 0, ty: 0, r: 150, user: false, drag: false, place: false };
  const onMove = e => {
    if (!active || !S.on || !lens.drag) return;
    const b = canvas.getBoundingClientRect();
    lens.tx = e.clientX - b.left; lens.ty = e.clientY - b.top; lens.user = true;
  };
  canvas.addEventListener('pointerdown', e => { if (!active || !S.on || e.button > 0) return; lens.drag = true; onMove(e); });
  window.addEventListener('pointermove', onMove);
  window.addEventListener('pointerup', () => { lens.drag = false; });

  // ---------------- ciclo ----------------
  let active = false, lastSig = '';
  const tmpM = new THREE.Matrix4(), tmpQ = new THREE.Quaternion(), tmpS = new THREE.Vector3(), tmpP = new THREE.Vector3(), tN = new THREE.Vector3();
  const urineCol = new THREE.Color(), clear = new THREE.Color(0xe0a91c), cloudy = new THREE.Color(0xcab98a), bloody = new THREE.Color(0xb4532a);

  function update(dt, t) {
    const sc = S.scen;
    // balón
    const ml = sc === 'balon' ? S.ml : 10;
    const rB = Math.cbrt((3 * ml * 1000) / (4 * Math.PI)) * 0.9;
    balloon.visible = ml > 0.05;
    balloon.position.copy(balP);
    if (sc === 'balon') balloon.scale.set(rB * 1.25, Math.min(rB, 4 + rB * 0.45), Math.min(rB, 4 + rB * 0.45));
    else balloon.scale.setScalar(Math.max(rc + 0.3, rB));
    if (sc === 'balon') { const tg = path.getTangentAt((shift + 24) / totalLen); balloon.quaternion.setFromUnitVectors(V(1, 0, 0), tg); } else balloon.quaternion.identity();
    distMat.uniforms.uOp.value = sc === 'balon' ? sm(0.5, 6, S.ml) : 0;
    distension.position.copy(balP); distension.scale.set(rB * 1.45 + 3, rB * 0.75 + 5, rB * 0.75 + 5); distension.quaternion.copy(balloon.quaternion);
    urethraMat.uniforms.uColor.value.setHex(sc === 'balon' && S.ml > 1 ? 0xff5a3c : 0xfb7185);
    distMat.uniforms.uT.value = t;
    // flujo de orina: + = hacia la bolsa
    const crust = sc === 'dias' ? sm(14, 30, S.days) : 0;
    let dir = 1, speed = 70 * (1 - crust * 0.75);
    if (sc === 'balon') speed = 0;
    if (reflux()) { dir = -1; speed = 40; }
    const uStartIn = (shift + 6) / totalLen, uMeat = inLen / totalLen, uHub = (inLen + 125) / totalLen;
    for (let i = 0; i < NU; i++) {
      const f = FU[i];
      f.u = (f.u + dir * speed * dt / totalLen + 1) % 1;
      // interior: tramo punta → meato
      const ui = lerp(uStartIn, uMeat, f.u);
      path.getPointAt(ui, tmpP); tmpP.y += (f.j - 0.5) * rc * 0.6;
      tmpM.compose(tmpP, tmpQ.identity(), tmpS.setScalar(speed > 0 ? Math.min(rc * 0.45, 1.2) : 0.0001));
      flowIn.setMatrixAt(i, tmpM);
      // exterior: tramo embudo → bolsa
      const uo = lerp(uHub, 0.995, f.u);
      path.getPointAt(uo, tmpP);
      tmpM.compose(tmpP, tmpQ, tmpS.setScalar(speed > 0 && !(sc === 'balon') ? 1 : 0.0001));
      flowOut.setMatrixAt(i, tmpM);
    }
    flowIn.instanceMatrix.needsUpdate = true; flowOut.instanceMatrix.needsUpdate = true;
    // colores de orina
    const cl = sc === 'dias' ? sm(5, 25, S.days) : 0;
    urineCol.copy(clear).lerp(cloudy, cl * 0.8);
    if (sc === 'balon') urineCol.lerp(bloody, sm(5, 10, S.ml) * 0.7);
    bagUrineMat.color.copy(urineCol); flowOut.material.color.copy(urineCol);
    const col = catOutG.userData.col; if (col) { col.material.color.copy(urineCol); col.material.opacity = sc === 'balon' ? 0.25 + sm(5, 10, S.ml) * 0.4 : 0.55; }
    const lvl = 40 + (sc === 'balon' ? 0 : 50);
    bagUrine.scale.y = lvl; bagUrine.position.y = -95 + lvl / 2;
    sediment.visible = sc === 'dias' && S.days > 8; sediment.scale.y = 3 + sm(8, 30, S.days) * 9; sediment.position.y = -95 + sediment.scale.y / 2;
    // biofilm sobre la superficie (tramo interior) y cristales en los ojos
    const bf = sc === 'dias' ? sm(0.5, 21, S.days) : 0;
    for (let i = 0; i < NBF; i++) {
      const b = BF[i], on = b.k < bf;
      const L = shift + b.s * (inLen - shift);
      atLen(L, tmpP); const tg = path.getTangentAt(THREE.MathUtils.clamp(L / totalLen, 0, 1));
      tN.set(0, 1, 0).applyAxisAngle(tg, b.a).multiplyScalar(rc + 0.5); tmpP.add(tN);
      tmpQ.setFromEuler(b.r);
      tmpM.compose(tmpP, tmpQ, tmpS.setScalar(on ? 1 : 0.0001)); bio.setMatrixAt(i, tmpM);
    }
    bio.instanceMatrix.needsUpdate = true;
    for (let i = 0; i < NCR; i++) {
      const c = CR[i], on = c.k < crust;
      const L = shift + 2 + c.s * 18;
      atLen(L, tmpP); const tg = path.getTangentAt(THREE.MathUtils.clamp(L / totalLen, 0, 1));
      tN.set(0, 1, 0).applyAxisAngle(tg, c.a).multiplyScalar(rc + 0.6); tmpP.add(tN);
      tmpQ.setFromEuler(c.r);
      tmpM.compose(tmpP, tmpQ, tmpS.setScalar(on ? 0.8 + c.k : 0.0001)); crys.setMatrixAt(i, tmpM);
    }
    crys.instanceMatrix.needsUpdate = true;
    const bac = sc === 'dias' ? sm(1, 20, S.days) : (reflux() ? 0.35 : 0);
    for (let i = 0; i < BA.length; i++) {
      const b = BA[i], on = b.k < bac;
      b.r.x += dt * 0.8; tmpQ.setFromEuler(b.r);
      tmpP.copy(BLAD).add(b.p).add(V(Math.sin(t + i) * 0.6, Math.cos(t * 0.8 + i) * 0.6, 0));
      tmpM.compose(tmpP, tmpQ, tmpS.setScalar(on ? 1 : 0.0001)); bacteria.setMatrixAt(i, tmpM);
    }
    bacteria.instanceMatrix.needsUpdate = true;
  }

  function render(renderer, dtReal, t) {
    if (!envReady) {
      const pm = new THREE.PMREMGenerator(renderer);
      outS.environment = pm.fromScene(new RoomEnvironment(), 0.04).texture; outS.environmentIntensity = 0.4;
      renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
      envReady = true;
    }
    const w = canvas.clientWidth, h = canvas.clientHeight;
    const L = viewLayout(w, h);
    if (L.sig !== lastSig) { lastSig = L.sig; fitCamera(camera, w, h); }
    const db = renderer.getDrawingBufferSize(new THREE.Vector2());
    if (!rt || rt.width !== db.x || rt.height !== db.y) { rt?.dispose(); rt = new THREE.WebGLRenderTarget(db.x, db.y, { type: THREE.HalfFloatType, samples: 4 }); }
    controls.update();
    update(Math.min(dtReal, 0.05), t);
    lens.r = THREE.MathUtils.clamp(Math.min(w, h) * 0.22, 96, 210);
    if (lens.place) { pv.copy(balP).project(camera); lens.x = lens.tx = (pv.x * 0.5 + 0.5) * w; lens.y = lens.ty = (-pv.y * 0.5 + 0.5) * h; lens.place = false; }
    const k = Math.min(1, dtReal * 18);
    lens.x += (lens.tx - lens.x) * k; lens.y += (lens.ty - lens.y) * k;
    const pr = renderer.getPixelRatio();
    lensU.uC.value.set(lens.x * pr, (h - lens.y) * pr); lensU.uR.value = lens.r * pr; lensU.uRes.value.set(db.x, db.y);
    lensU.uT.value = t; lensU.uFull.value = S.full ? 1 : 0; lensU.uPr.value = pr; lensU.tIn.value = rt.texture;
    hint.hidden = !S.on || S.full || lens.user;
    hint.style.transform = `translate(${lens.x.toFixed(0)}px, ${(lens.y + lens.r + 18).toFixed(0)}px)`;
    lensTag.hidden = !S.on || S.full; lensTag.style.transform = `translate(${lens.x.toFixed(0)}px, ${(lens.y - lens.r - 26).toFixed(0)}px)`;
    const ac = renderer.autoClear;
    if (S.on) { renderer.setRenderTarget(rt); renderer.setClearColor(0x040a14, 1); renderer.clear(); renderer.render(inS, camera); }
    renderer.setRenderTarget(null);
    renderer.render(outS, camera);
    if (S.on) { renderer.autoClear = false; renderer.render(quadS, quadCam); renderer.autoClear = ac; }
    renderTags(w, h, S.on ? { x: lens.x, y: lens.y, r: lens.r } : { x: -1e4, y: -1e4, r: 0 });
  }

  function start(o = {}) {
    active = true; controls.enabled = true;
    if (o.fr) S.fr = o.fr;
    camera.position.copy(HOME.pos); controls.target.copy(HOME.tgt); controls.update();
    lastSig = ''; lens.user = false; S.on = false; S.full = false;
    buildCatheter();
    bar.hidden = false; hud.hidden = false; tagsEl.hidden = false; hint.hidden = true;
    document.body.classList.add('xray');
    if (window.innerWidth > 820 && window.innerHeight > 520) document.body.classList.add('panel-collapsed');
    renderBar(); renderHud();
  }
  function stop() {
    if (!active) return;
    active = false; controls.enabled = false;
    bar.hidden = true; hud.hidden = true; tagsEl.hidden = true; hint.hidden = true; lensTag.hidden = true;
    document.body.classList.remove('xray');
  }
  function setFr(fr) { S.fr = fr; if (active) { buildCatheter(); renderHud(); } }
  function panelHTML() {
    return `<div class="card step"><div class="eyebrow">Rayos X en vivo</div><h3>Lo que pasa por dentro, en el mismo instante</h3>
      <p>Pulsa <b>Activar rayos X</b> y arrastra la lupa sobre la pelvis. Afuera ves al paciente, la sonda y la bolsa; adentro, la vejiga, la uretra, el balón y la orina.</p>
      <p class="why"><b>Prueba:</b> sube la bolsa en <b>Drenaje</b>; infla el balón en <b>Balón en la uretra</b>; avanza los días en <b>Días con sonda</b>.</p></div>
      <p class="small src">Bolsa bajo la vejiga, sistema cerrado y retiro precoz: CDC/HICPAC 2009 (bacteriuria 3–7 % por día de sonda). Inflar con agua estéril solo cuando sale orina: RCN 2025. Anatomía femenina simplificada; tamaños y evolución ilustrativos.</p>
      <p class="hint">Mouse: arrastra la lupa con clic izquierdo; clic derecho y arrastrar para girar. Pantalla táctil: arrastra la lupa con un dedo; dos dedos para girar y acercar.</p>`;
  }
  return { get active() { return active; }, start, stop, render, setFr, panelHTML, S, set onChange(f) { onChange = f; }, setScen, setOn };
}
