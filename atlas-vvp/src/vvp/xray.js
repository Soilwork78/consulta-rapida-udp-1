// Rayos X en vivo (VVP): una lupa que se arrastra sobre el brazo y muestra, en el mismo instante y
// el mismo lugar, lo que ocurre por dentro. Afuera: piel, apósito, catéter. Adentro: vena, sangre,
// punta del catéter, infusión, hueso y arteria. Cada escenario cambia ambos mundos a la vez.
// Unidades: 1 = 1 mm. +x = hacia el corazón (sentido del flujo venoso); +y = arriba.
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { fitCamera, viewLayout } from '../shared/layout.js';
import { rbcGeometry } from '../shared/fpv.js';
import { GAUGES } from './data.js';
import { VIP } from './clinic-data.js';

const ZOOM = 1.55;
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const sm = (a, b, x) => { const t = THREE.MathUtils.clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const lerp = (a, b, k) => a + (b - a) * k;

// --- anatomía del antebrazo (ilustrativa) ----------------------------------------------------
const X0 = -210, X1 = 170;
const DEPTH = 3.0;            // piel + tejido subcutáneo sobre la vena
const VZ = 6;                 // la vena corre a 6 mm del eje medio del antebrazo
const ryA = x => lerp(17, 30, sm(X0, X1, x));
const rzA = x => lerp(27, 42, sm(X0, X1, x));
const skinTop = (x, z) => { const ry = ryA(x), rz = rzA(x); return -ry + ry * Math.sqrt(Math.max(0, 1 - (z / rz) ** 2)); };
const veinZ = x => VZ + (x > 20 ? 0.0022 * (x - 20) ** 2 : 0) + (x < -110 ? -0.0016 * (x + 110) ** 2 : 0);
const GLSL_VEINZ = `float veinZ(float x){ return ${VZ.toFixed(1)} + (x > 20.0 ? 0.0022 * (x - 20.0) * (x - 20.0) : 0.0) + (x < -110.0 ? -0.0016 * (x + 110.0) * (x + 110.0) : 0.0); }`;

// --- escenarios ------------------------------------------------------------------------------
export const XR_SCEN = [
  { id: 'flujo', t: 'Funcionando', sub: 'Calibre, vena y dilución' },
  { id: 'flebitis', t: 'Flebitis', sub: 'Escala VIP 0–5' },
  { id: 'infiltracion', t: 'Infiltración', sub: 'La punta salió de la vena' },
];

function armGeometry() {
  const nx = 190, nt = 112;
  const pos = [], uv = [], idx = [];
  for (let i = 0; i <= nx; i++) {
    const x = lerp(X0, X1, i / nx), ry = ryA(x), rz = rzA(x);
    for (let j = 0; j <= nt; j++) {
      const th = (j / nt) * Math.PI * 2;
      pos.push(x, -ry + ry * Math.cos(th), rz * Math.sin(th));
      uv.push(i / nx, j / nt);
    }
  }
  for (let i = 0; i < nx; i++) for (let j = 0; j < nt; j++) {
    const a = i * (nt + 1) + j, b = a + nt + 1;
    idx.push(a, a + 1, b, b, a + 1, b + 1);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx); g.computeVertexNormals();
  return g;
}

// Material "rayos X": brillo en los bordes (fresnel), aditivo, con máscara opcional a lo largo de x.
function xrayMat(color, { power = 2.2, base = 0.05, gain = 1, opacity = 1, mask = null } = {}) {
  return new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
    uniforms: { uColor: { value: new THREE.Color(color) }, uOp: { value: opacity }, uPow: { value: power }, uBase: { value: base }, uGain: { value: gain }, uMask: { value: new THREE.Vector4(...(mask || [-1e5, 1e5, 1, 0])) }, uT: { value: 0 } },
    vertexShader: `varying vec3 vN; varying vec3 vV; varying vec3 vW;
      void main(){ vec4 mv = modelViewMatrix * vec4(position,1.0); vN = normalize(normalMatrix * normal); vV = normalize(-mv.xyz); vW = (modelMatrix * vec4(position,1.0)).xyz; gl_Position = projectionMatrix * mv; }`,
    fragmentShader: `uniform vec3 uColor; uniform float uOp; uniform float uPow; uniform float uBase; uniform float uGain; uniform vec4 uMask; uniform float uT;
      varying vec3 vN; varying vec3 vV; varying vec3 vW;
      void main(){
        float f = pow(1.0 - abs(dot(normalize(vN), normalize(vV))), uPow);
        float m = smoothstep(uMask.x - uMask.z, uMask.x + uMask.z, vW.x) * (1.0 - smoothstep(uMask.y - uMask.z, uMask.y + uMask.z, vW.x));
        float pulse = 1.0 + uMask.w * 0.35 * sin(uT * 6.0 - vW.x * 0.25);
        float a = (uBase + uGain * f) * uOp * m * pulse;
        gl_FragColor = vec4(uColor * a, a);
      }`,
  });
}

// Tubo a lo largo de una curva, con radio fijo.
const tube = (curve, r, seg = 160, rad = 28) => new THREE.TubeGeometry(curve, seg, r, rad, false);

export function createXray({ canvas }) {
  // ---------------- mundos ----------------
  const outS = new THREE.Scene();
  const inS = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(32, 1, 1, 5000);
  const controls = new OrbitControls(camera, canvas);
  controls.enabled = false; controls.enableDamping = true; controls.dampingFactor = 0.08;
  controls.mouseButtons = { LEFT: null, MIDDLE: THREE.MOUSE.DOLLY, RIGHT: THREE.MOUSE.ROTATE };
  controls.touches = { ONE: null, TWO: THREE.TOUCH.DOLLY_ROTATE };
  controls.minDistance = 70; controls.maxDistance = 420; controls.maxPolarAngle = Math.PI * 0.47;
  controls.minAzimuthAngle = -0.9; controls.maxAzimuthAngle = 0.9;
  const HOME = { pos: new THREE.Vector3(-52, 175, 215), tgt: new THREE.Vector3(-48, -16, 0) };

  let envReady = false;
  // fondo de estudio: degradé
  const dome = new THREE.Mesh(new THREE.SphereGeometry(3000, 32, 16), new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false,
    uniforms: { a: { value: new THREE.Color(0x16202e) }, b: { value: new THREE.Color(0x05080e) } },
    vertexShader: 'varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
    fragmentShader: 'uniform vec3 a; uniform vec3 b; varying vec3 vP; void main(){ gl_FragColor = vec4(mix(b, a, smoothstep(-0.2, 0.8, vP.y)), 1.0); }',
  }));
  outS.add(dome);
  outS.add(new THREE.HemisphereLight(0xdce8ff, 0x1a1410, 0.28));
  const spot = new THREE.SpotLight(0xfff3e6, 2.2e5, 0, 0.42, 0.65, 2); spot.position.set(-60, 420, 120); spot.target.position.set(-45, -20, 0); spot.castShadow = true; spot.shadow.mapSize.set(2048, 2048); spot.shadow.bias = -0.0004; spot.shadow.normalBias = 0.5; spot.shadow.radius = 8; spot.shadow.camera.near = 100; spot.shadow.camera.far = 900; outS.add(spot, spot.target);
  const key = new THREE.DirectionalLight(0xfff1e2, 1.1); key.position.set(-60, 260, 160); outS.add(key);
  key.castShadow = false; key.shadow.mapSize.set(2048, 2048); key.shadow.bias = -0.0005; key.shadow.normalBias = 0.6; key.shadow.radius = 6;
  Object.assign(key.shadow.camera, { left: -220, right: 220, top: 160, bottom: -160, near: 50, far: 700 });
  const fill = new THREE.DirectionalLight(0xb9d4ff, 0.35); fill.position.set(160, 80, -120); outS.add(fill);
  const rimL = new THREE.DirectionalLight(0x8fe6ff, 1.6); rimL.position.set(-120, 90, -260); outS.add(rimL);

  // superficie: sabanilla clínica
  const table = new THREE.Mesh(new THREE.PlaneGeometry(1400, 900).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ color: 0x1b2533, roughness: 0.9 }));
  table.position.y = -64; table.receiveShadow = true; outS.add(table);
  const pad = new THREE.Mesh(new THREE.PlaneGeometry(520, 190).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ color: 0x8fa6bb, roughness: 0.96 }));
  pad.position.set(-30, -63.6, 0); pad.receiveShadow = true; outS.add(pad);

  // --- piel con signos clínicos en el shader ---
  const U = {
    uEry: { value: new THREE.Vector4(-60, 0, 0, 6) },   // inicio x, largo, intensidad, ancho
    uSwell: { value: new THREE.Vector4(-40, VZ, 0, 14) },// x, z, alto (mm), sigma
    uPale: { value: 0 }, uCord: { value: 0 }, uVein: { value: 0.55 },
  };
  const skinMat = new THREE.MeshPhysicalMaterial({ color: 0xc98d6b, roughness: 0.5, sheen: 0.5, sheenColor: new THREE.Color(0xffd8c2), sheenRoughness: 0.55, clearcoat: 0.1, clearcoatRoughness: 0.7 });
  skinMat.onBeforeCompile = sh => {
    Object.assign(sh.uniforms, U);
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', `#include <common>\nuniform vec4 uEry; uniform vec4 uSwell; uniform float uCord; varying vec3 vW;\n${GLSL_VEINZ}`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>
        vec3 w0 = (modelMatrix * vec4(transformed, 1.0)).xyz;
        float dsw = length(w0.xz - uSwell.xy);
        float bump = uSwell.z * exp(-dsw * dsw / (uSwell.w * uSwell.w));
        float dv0 = abs(w0.z - veinZ(w0.x));
        float alongC = smoothstep(uEry.x - 4.0, uEry.x + 4.0, w0.x) * (1.0 - smoothstep(uEry.x + uEry.y - 8.0, uEry.x + uEry.y + 4.0, w0.x));
        float ridge = uCord * alongC * exp(-dv0 * dv0 / 3.0) * step(0.0, normal.y);
        transformed += normal * (bump + ridge);
        vW = (modelMatrix * vec4(transformed, 1.0)).xyz;`);
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', `#include <common>\nuniform vec4 uEry; uniform vec4 uSwell; uniform float uPale; uniform float uVein; varying vec3 vW;\n${GLSL_VEINZ}
        float hs(vec3 p){ return fract(sin(dot(p, vec3(12.9898, 78.233, 37.719))) * 43758.5453); }
        float vn(vec3 p){ vec3 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
          return mix(mix(mix(hs(i), hs(i + vec3(1,0,0)), f.x), mix(hs(i + vec3(0,1,0)), hs(i + vec3(1,1,0)), f.x), f.y),
                     mix(mix(hs(i + vec3(0,0,1)), hs(i + vec3(1,0,1)), f.x), mix(hs(i + vec3(0,1,1)), hs(i + vec3(1,1,1)), f.x), f.y), f.z); }`)
      .replace('#include <color_fragment>', `#include <color_fragment>
        float nz = vn(vW * 0.18) * 0.6 + vn(vW * 0.7) * 0.4;
        diffuseColor.rgb *= 0.94 + 0.1 * nz;
        float dv = abs(vW.z - veinZ(vW.x));
        float veinVis = uVein * exp(-dv * dv / 7.0) * smoothstep(-200.0, -120.0, vW.x);
        diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * vec3(0.72, 0.78, 0.98), veinVis);
        float along = smoothstep(uEry.x - 4.0, uEry.x + 3.0, vW.x) * (1.0 - smoothstep(uEry.x + uEry.y - 8.0, uEry.x + uEry.y + 5.0, vW.x));
        float e = uEry.z * along * exp(-dv * dv / (uEry.w * uEry.w)) * (0.85 + 0.15 * nz);
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.84, 0.25, 0.22), clamp(e, 0.0, 0.78));
        float dsw = length(vW.xz - uSwell.xy);
        float p = uPale * exp(-dsw * dsw / (uSwell.w * uSwell.w * 1.6));
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.95, 0.91, 0.9), clamp(p, 0.0, 0.62));`)
      .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
        roughnessFactor = mix(roughnessFactor, 0.28, clamp(uPale * exp(-dot(vW.xz - uSwell.xy, vW.xz - uSwell.xy) / (uSwell.w * uSwell.w)), 0.0, 1.0));`);
  };
  skinMat.customProgramCacheKey = () => 'xr-skin';
  const armGeo = armGeometry();
  const arm = new THREE.Mesh(armGeo, skinMat); arm.castShadow = true; arm.receiveShadow = true; outS.add(arm);
  // palma/mano y codo fuera de cuadro: se cierran con casquetes
  const capW = new THREE.Mesh(new THREE.SphereGeometry(1, 48, 32), skinMat); capW.scale.set(26, ryA(X0), rzA(X0)); capW.position.set(X0, -ryA(X0), 0); outS.add(capW);
  const capE = new THREE.Mesh(new THREE.SphereGeometry(1, 48, 32), skinMat); capE.scale.set(30, ryA(X1), rzA(X1)); capE.position.set(X1, -ryA(X1), 0); outS.add(capE);

  // ---------------- interior ----------------
  inS.add(new THREE.AmbientLight(0x9fb8d8, 0.6));
  const ik = new THREE.DirectionalLight(0xffffff, 2.2); ik.position.set(-40, 200, 120); inS.add(ik);
  const ir = new THREE.DirectionalLight(0x7fe0ff, 1.0); ir.position.set(100, -60, -120); inS.add(ir);
  const ghost = new THREE.Mesh(armGeo, xrayMat(0x5eead4, { power: 2.6, base: 0.012, gain: 0.55 })); inS.add(ghost);
  // huesos: radio y cúbito
  const boneCurve = (z, y0, r) => new THREE.CatmullRomCurve3([-200, -120, -40, 40, 120, 170].map(x => new THREE.Vector3(x, -ryA(x) + y0 * ryA(x) / 24, z * rzA(x) / 34)));
  const bones = [
    new THREE.Mesh(tube(boneCurve(-11, -3, 7), 6.5, 120, 32), xrayMat(0xe0f2fe, { power: 1.6, base: 0.05, gain: 0.85 })),
    new THREE.Mesh(tube(boneCurve(12, -6, 6), 5.6, 120, 32), xrayMat(0xe0f2fe, { power: 1.6, base: 0.05, gain: 0.85 })),
  ];
  bones.forEach(b => inS.add(b));
  // arteria radial: más profunda, pulsátil
  const artCurve = new THREE.CatmullRomCurve3([-210, -130, -60, 10, 80, 170].map(x => new THREE.Vector3(x, -ryA(x) * 0.42, -15 * rzA(x) / 34)));
  const artMat = xrayMat(0xff5a6e, { power: 1.8, base: 0.1, gain: 1.1, mask: [-1e5, 1e5, 1, 1] });
  const artery = new THREE.Mesh(tube(artCurve, 1.5, 120, 16), artMat); inS.add(artery);

  // vena + catéter (se reconstruyen con el diámetro y el calibre)
  const veinGroup = new THREE.Group(); inS.add(veinGroup);
  const wallMat = xrayMat(0xff3d5a, { power: 1.7, base: 0.08, gain: 1.25 });
  const lumenMat = new THREE.MeshBasicMaterial({ color: 0x4a0612, transparent: true, opacity: 0.32, depthWrite: false, side: THREE.BackSide });
  const inflMat = xrayMat(0xff8a1f, { power: 1.4, base: 0.12, gain: 1.4, opacity: 0, mask: [-60, -40, 5, 1] });
  const irrMat = xrayMat(0xfbbf24, { power: 1.4, base: 0.1, gain: 1.2, opacity: 0, mask: [-40, -10, 6, 1] });
  const cathMat = new THREE.MeshPhysicalMaterial({ color: 0xf4f7fb, roughness: 0.3, transmission: 0.35, thickness: 0.4, emissive: 0x0a2a2a });
  const cathOutMat = new THREE.MeshPhysicalMaterial({ color: 0xf0f4f8, roughness: 0.25, transmission: 0.5, thickness: 0.5, transparent: true, opacity: 0.92 });

  // afuera: conjunto del catéter fijado
  const hubG = new THREE.Group(); outS.add(hubG);
  const dressing = new THREE.Group(); outS.add(dressing);
  const lineG = new THREE.Group(); outS.add(lineG);

  const S = { scen: 'flujo', gauge: 20, D: 4.0, vip: 0, inf: 0, full: false, on: false };
  let R = 2, yc = -5, catPts = [], catRc = 0.55, tip = new THREE.Vector3(), tipIn = true, xLumen = -48;
  const catYat = new Float32Array(400); // y del eje del catéter para x en [-100, 0) cada 0,25 mm
  let veinMeshes = [], cathIn = null, cathOutMesh = null;

  function veinCenter(x, out) { const r = R; return out.set(x, skinTop(x, veinZ(x)) - DEPTH - r, veinZ(x)); }

  function buildVein() {
    veinMeshes.forEach(m => { veinGroup.remove(m); m.geometry.dispose(); });
    R = S.D / 2;
    const pts = []; const v = new THREE.Vector3();
    for (let x = X0 + 4; x <= X1 - 4; x += 8) pts.push(veinCenter(x, v).clone());
    const c = new THREE.CatmullRomCurve3(pts);
    const wall = new THREE.Mesh(tube(c, R + 0.18, 260, 36), wallMat);
    const lum = new THREE.Mesh(tube(c, R, 260, 36), lumenMat);
    const infl = new THREE.Mesh(tube(c, R + 0.75, 260, 36), inflMat);
    const irr = new THREE.Mesh(tube(c, R + 0.4, 260, 36), irrMat);
    veinMeshes = [lum, wall, infl, irr];
    veinMeshes.forEach(m => veinGroup.add(m));
    yc = skinTop(-40, VZ) - DEPTH - R;
    // válvulas venosas: dos velos finos
    for (const vx of [-4, 58]) {
      const c0 = veinCenter(vx, new THREE.Vector3());
      for (const s of [-1, 1]) {
        const leaf = new THREE.Mesh(new THREE.SphereGeometry(R * 0.95, 20, 12, 0, Math.PI, 0, Math.PI / 2), xrayMat(0xff9aa8, { power: 1.4, base: 0.12, gain: 0.9 }));
        leaf.scale.set(1.5, 1, 1); leaf.position.copy(c0); leaf.rotation.set(s > 0 ? 0 : Math.PI, 0, -Math.PI / 2 + 0.2);
        veinMeshes.push(leaf); veinGroup.add(leaf);
      }
    }
  }

  function catheterPath(out) {
    const s = x => skinTop(x, VZ);
    const P = (x, y) => new THREE.Vector3(x, y, VZ);
    const base = [P(-70, s(-70) + 1.9), P(-64, s(-64) + 0.55), P(-58, s(-58) - 1.3), P(-52.5, yc + R * 0.75), P(-48, yc + 0.25), P(-42, yc + 0.08), P(-30, yc + 0.06), P(-10, yc + 0.05)];
    if (out) return [P(-70, s(-70) + 1.9), P(-64, s(-64) + 0.55), P(-58, s(-58) - 1.3), P(-52.5, yc + R * 0.6), P(-48.5, yc - R * 0.35), P(-45.5, yc - R - 1.0), P(-42, yc - R - 2.4), P(-36, yc - R - 3.6), P(-26, yc - R - 4.2)];
    return base;
  }

  function buildCatheter() {
    if (cathIn) { inS.remove(cathIn); cathIn.geometry.dispose(); }
    if (cathOutMesh) { outS.remove(cathOutMesh); cathOutMesh.geometry.dispose(); }
    const G = GAUGES[S.gauge];
    catRc = G.od / 2;
    const L = G.len;
    tipIn = S.scen !== 'infiltracion';
    const full = new THREE.CatmullRomCurve3(catheterPath(!tipIn));
    const n = 400, pts = full.getSpacedPoints(n), lens = [0];
    for (let i = 1; i <= n; i++) lens.push(lens[i - 1] + pts[i].distanceTo(pts[i - 1]));
    const keep = [];
    for (let i = 0; i <= n; i++) { if (lens[i] <= L) keep.push(pts[i]); else break; }
    catPts = keep;
    tip.copy(keep[keep.length - 1]);
    const c = new THREE.CatmullRomCurve3(keep);
    const g = tube(c, catRc, 140, 20);
    cathIn = new THREE.Mesh(g, cathMat); inS.add(cathIn);
    cathOutMesh = new THREE.Mesh(g, cathOutMat); cathOutMesh.castShadow = true; outS.add(cathOutMesh);
    // tabla x -> y del eje
    for (let i = 0; i < catYat.length; i++) catYat[i] = NaN;
    for (const pt of keep) { const k = Math.round((pt.x + 100) * 4); if (k >= 0 && k < catYat.length) catYat[k] = pt.y; }
    let last = NaN; for (let i = 0; i < catYat.length; i++) { if (!isNaN(catYat[i])) last = catYat[i]; else if (!isNaN(last) && i * 0.25 - 100 < tip.x) catYat[i] = last; }
    xLumen = keep.find(pt => pt.y < yc + R - catRc)?.x ?? -50;
    buildHub();
  }

  function buildHub() {
    hubG.clear(); dressing.clear(); lineG.clear();
    const G = GAUGES[S.gauge];
    const col = new THREE.Color(G.color);
    const poly = new THREE.MeshPhysicalMaterial({ color: col, roughness: 0.22, transmission: 0.45, thickness: 2.5, transparent: true, opacity: 0.96, clearcoat: 0.6 });
    const white = new THREE.MeshPhysicalMaterial({ color: 0xf5f7fa, roughness: 0.35, clearcoat: 0.3 });
    const clear = new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: 0.08, transmission: 0.9, thickness: 1.5, transparent: true, opacity: 0.6 });
    const s = x => skinTop(x, VZ);
    // cuerpo del catéter (eje +x hacia la punta)
    const prof = [[0, 0], [0, 1.0], [-1.5, 1.5], [-3, 2.3], [-10, 2.7], [-12, 3.1], [-17, 3.4], [-17.5, 3.9], [-19, 3.9], [-19, 0]];
    const body = new THREE.Mesh(new THREE.LatheGeometry(prof.map(([x, r]) => new THREE.Vector2(r, x)), 48), poly);
    body.rotation.z = -Math.PI / 2; body.castShadow = true;
    const g = new THREE.Group(); g.add(body);
    // alas de estabilización
    const wingShape = new THREE.Shape(); wingShape.moveTo(-3, 0); wingShape.lineTo(3, 0); wingShape.quadraticCurveTo(4, 9, 0, 11); wingShape.quadraticCurveTo(-4, 9, -3, 0);
    for (const sgn of [-1, 1]) {
      const w = new THREE.Mesh(new THREE.ExtrudeGeometry(wingShape, { depth: 0.6, bevelEnabled: true, bevelSize: 0.3, bevelThickness: 0.2, bevelSegments: 2 }), poly);
      w.rotation.x = sgn > 0 ? Math.PI / 2 : -Math.PI / 2; w.position.set(-7, sgn > 0 ? -1.2 : -2.0, sgn * 1.5);
      w.castShadow = true; g.add(w);
    }
    // conector sin aguja (desinfectar antes de cada acceso)
    const conn = new THREE.Mesh(new THREE.LatheGeometry([[0, 0], [0, 3.6], [-6, 3.6], [-6.6, 3.0], [-11, 3.0], [-11, 0]].map(([x, r]) => new THREE.Vector2(r, x)), 40), white);
    conn.rotation.z = -Math.PI / 2; conn.position.x = -19; conn.castShadow = true; g.add(conn);
    g.position.set(-70, s(-70) + 2.9, VZ); g.rotation.z = -0.06;
    hubG.add(g);
    // línea de extensión: se aleja hacia la muñeca
    const lc = new THREE.CatmullRomCurve3([new THREE.Vector3(-100, s(-100) + 3.1, VZ), new THREE.Vector3(-130, s(-130) + 4, VZ - 6), new THREE.Vector3(-165, s(-165) + 6, VZ - 18), new THREE.Vector3(-205, 4, -40), new THREE.Vector3(-260, -20, -70)]);
    const line = new THREE.Mesh(tube(lc, 1.7, 80, 14), clear); line.castShadow = true; lineG.add(line);
    // apósito transparente que se adapta a la piel
    const fx0 = -94, fx1 = -38, fz0 = VZ - 19, fz1 = VZ + 19;
    const fg = new THREE.PlaneGeometry(fx1 - fx0, fz1 - fz0, 60, 40).rotateX(-Math.PI / 2);
    const fp = fg.attributes.position;
    for (let i = 0; i < fp.count; i++) {
      const x = fp.getX(i) + (fx0 + fx1) / 2, z = fp.getZ(i) + (fz0 + fz1) / 2;
      let y = skinTop(x, z) + 0.3;
      // sube sobre el cuerpo del catéter
      const dz = Math.abs(z - VZ);
      if (x < -66 && dz < 6) y = Math.max(y, s(x) + 2.9 + Math.sqrt(Math.max(0, 9 - Math.min(9, dz * dz * 0.25))) * 1.0 - 0.2);
      fp.setXYZ(i, x, y, z);
    }
    fg.computeVertexNormals();
    const film = new THREE.Mesh(fg, new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: 0.12, transmission: 0.95, thickness: 0.05, transparent: true, opacity: 0.35, clearcoat: 1, clearcoatRoughness: 0.08, depthWrite: false }));
    dressing.add(film);
    // borde del apósito
    const border = [];
    const bx = [fx0 + 1, fx1 - 1], bz = [fz0 + 1, fz1 - 1];
    for (let i = 0; i <= 60; i++) { const x = lerp(bx[0], bx[1], i / 60); border.push([x, bz[0]]); }
    for (let i = 0; i <= 40; i++) { const z = lerp(bz[0], bz[1], i / 40); border.push([bx[1], z]); }
    for (let i = 60; i >= 0; i--) { const x = lerp(bx[0], bx[1], i / 60); border.push([x, bz[1]]); }
    for (let i = 40; i >= 0; i--) { const z = lerp(bz[0], bz[1], i / 40); border.push([bx[0], z]); }
    const bc = new THREE.CatmullRomCurve3(border.map(([x, z]) => new THREE.Vector3(x, skinTop(x, z) + 0.35, z)), true);
    dressing.add(new THREE.Mesh(tube(bc, 0.35, 300, 6), new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.6, transparent: true, opacity: 0.85 })));
    // rótulo de fecha en el apósito
    const cv = document.createElement('canvas'); cv.width = 256; cv.height = 96; const cx = cv.getContext('2d');
    cx.fillStyle = 'rgba(255,255,255,0.92)'; cx.fillRect(0, 0, 256, 96); cx.fillStyle = '#334155'; cx.font = 'bold 26px system-ui,sans-serif';
    cx.fillText(`${S.gauge} G · VVP`, 14, 38); cx.font = '22px system-ui,sans-serif'; cx.fillText('Fecha · hora · inic.', 14, 76);
    const tx = new THREE.CanvasTexture(cv); tx.colorSpace = THREE.SRGBColorSpace; tx.anisotropy = 4;
    const lab = new THREE.Mesh(new THREE.PlaneGeometry(18, 6.75).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ map: tx, roughness: 0.7 }));
    lab.position.set(-48, skinTop(-48, VZ + 12) + 0.6, VZ + 12); lab.rotation.y = 0; dressing.add(lab);
  }

  // ---------------- partículas ----------------
  const NB = 1300;
  const rbcM = new THREE.InstancedMesh(rbcGeometry(0.34), new THREE.MeshStandardMaterial({ color: 0xc8102e, roughness: 0.45, emissive: 0x3a0008 }), NB);
  rbcM.frustumCulled = false; inS.add(rbcM);
  const RB = Array.from({ length: NB }, () => ({ x: lerp(-150, 90, Math.random()), r: Math.sqrt(Math.random()), th: Math.random() * Math.PI * 2, rot: new THREE.Euler(Math.random() * 6, Math.random() * 6, Math.random() * 6), sp: 0.7 + Math.random() * 0.6 }));
  const NI = 420;
  const infM = new THREE.InstancedMesh(new THREE.SphereGeometry(0.22, 8, 6), new THREE.MeshBasicMaterial({ color: 0x7df9ff }), NI);
  infM.frustumCulled = false; inS.add(infM);
  const IN = Array.from({ length: NI }, (_, i) => ({ age: -i * 0.012, p: new THREE.Vector3(), v: new THREE.Vector3() }));
  const NP = 220;
  const pltM = new THREE.InstancedMesh(new THREE.SphereGeometry(0.28, 8, 6), new THREE.MeshStandardMaterial({ color: 0xfde68a, emissive: 0x6b5200, roughness: 0.5 }), NP);
  pltM.frustumCulled = false; inS.add(pltM);
  const PL = Array.from({ length: NP }, () => ({ k: Math.random(), a: Math.random() * Math.PI * 2, d: Math.random(), along: Math.random() }));
  const fibGeo = new THREE.BufferGeometry(); const fibPos = new Float32Array(120 * 6); fibGeo.setAttribute('position', new THREE.BufferAttribute(fibPos, 3));
  const fibMat = new THREE.LineBasicMaterial({ color: 0xf8fafc, transparent: true, opacity: 0 });
  const fibrin = new THREE.LineSegments(fibGeo, fibMat); fibrin.frustumCulled = false; inS.add(fibrin);
  const FB = Array.from({ length: 120 }, () => [Math.random(), Math.random() * Math.PI * 2, Math.random(), Math.random() * Math.PI * 2, Math.random(), Math.random()]);
  const thrombus = new THREE.Mesh(new THREE.SphereGeometry(1, 32, 20), new THREE.MeshStandardMaterial({ color: 0x5b0d16, roughness: 0.8, emissive: 0x2a0005, transparent: true, opacity: 0.92 }));
  inS.add(thrombus); thrombus.visible = false;
  const blob = new THREE.Mesh(new THREE.SphereGeometry(1, 40, 24), xrayMat(0x67e8f9, { power: 1.3, base: 0.12, gain: 1.1, opacity: 0.9 }));
  const blobFill = new THREE.Mesh(new THREE.SphereGeometry(1, 40, 24), new THREE.MeshBasicMaterial({ color: 0x0e7490, transparent: true, opacity: 0.18, depthWrite: false }));
  inS.add(blob, blobFill); blob.visible = blobFill.visible = false;

  // ---------------- composición: lupa ----------------
  let rt = null;
  const quadCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  const lensU = { tIn: { value: null }, uC: { value: new THREE.Vector2() }, uR: { value: 150 }, uZ: { value: 1.18 }, uRes: { value: new THREE.Vector2(1, 1) }, uT: { value: 0 }, uFull: { value: 0 }, uPr: { value: 1 } };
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
        col += vec3(0.0, 0.05, 0.07) * (1.0 - smoothstep(0.0, R, length(p - uC))) * (1.0 - uFull);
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

  // ---------------- DOM: barra, HUD, rótulos ----------------
  const bar = document.createElement('div'); bar.id = 'xbar'; bar.hidden = true; document.body.appendChild(bar);
  const hud = document.createElement('div'); hud.id = 'xhud'; hud.hidden = true; document.body.appendChild(hud);
  const tagsEl = document.createElement('div'); tagsEl.id = 'xtags'; document.body.appendChild(tagsEl);
  const hint = document.createElement('div'); hint.id = 'xhint'; hint.hidden = true; hint.innerHTML = '<span>✥</span> Arrastra la lupa sobre el brazo';
  document.body.appendChild(hint);
  const lensTag = document.createElement('div'); lensTag.id = 'xlens'; lensTag.textContent = 'RAYOS X · mismo instante'; document.body.appendChild(lensTag); lensTag.hidden = true;

  let onChange = () => {};
  function renderBar() {
    const sl = S.scen === 'flujo'
      ? { lab: 'Diámetro de la vena', min: 2, max: 8, step: 0.1, v: S.D, fmt: v => (+v).toFixed(1) + ' mm' }
      : S.scen === 'flebitis'
        ? { lab: 'Escala VIP', min: 0, max: 5, step: 0.01, v: S.vip, fmt: v => 'VIP ' + Math.round(+v) }
        : { lab: 'Progresión', min: 0, max: 1, step: 0.01, v: S.inf, fmt: v => Math.round(v * 100) + ' %' };
    bar.innerHTML = `<div class="xs">${XR_SCEN.map(s => `<button class="${s.id === S.scen ? 'on' : ''}" data-s="${s.id}"><b>${s.t}</b><small>${s.sub}</small></button>`).join('')}</div>
      <label class="xr"><span>${sl.lab}</span><input type="range" min="${sl.min}" max="${sl.max}" step="${sl.step}" value="${sl.v}"><b>${sl.fmt(sl.v)}</b></label>
      ${S.on ? `<button class="xf ${S.full ? 'on' : ''}" title="Ver todo por dentro / volver a la lupa">${S.full ? '◎ Lupa' : '◉ Todo por dentro'}</button>` : ''}
      <button class="xon ${S.on ? 'on' : ''}" title="${S.on ? 'Apagar los rayos X' : 'Encender los rayos X para ver por dentro'}">${S.on ? '✕ Apagar rayos X' : '◉ Activar rayos X'}</button>`;
    bar.querySelectorAll('.xs button').forEach(b => b.onclick = () => setScen(b.dataset.s));
    const inp = bar.querySelector('input'), out = bar.querySelector('.xr b');
    inp.oninput = () => {
      const v = +inp.value; out.textContent = sl.fmt(v);
      if (S.scen === 'flujo') { S.D = v; buildVein(); buildCatheter(); }
      else if (S.scen === 'flebitis') S.vip = v; else S.inf = v;
      renderHud(); onChange();
    };
    const xf = bar.querySelector('.xf'); if (xf) xf.onclick = () => { S.full = !S.full; renderBar(); };
    bar.querySelector('.xon').onclick = () => setOn(!S.on);
  }
  function setOn(v) {
    S.on = v; if (!v) S.full = false;
    lens.user = false; lens.place = v; hint.hidden = !v;
    renderBar(); onChange();
  }
  function setScen(id) {
    S.scen = id; S.vip = id === 'flebitis' ? 2 : 0; S.inf = id === 'infiltracion' ? 0.55 : 0;
    buildCatheter(); IN.forEach((p, i) => { p.age = -i * 0.012; });
    renderBar(); renderHud(); onChange();
  }
  const ratio = () => GAUGES[S.gauge].od / S.D;
  function renderHud() {
    const G = GAUGES[S.gauge];
    let h = '';
    if (S.scen === 'flujo') {
      const r = ratio(), ok = r <= 0.45;
      h = `<div class="big ${ok ? 'ok' : 'warn'}"><b>${Math.round(r * 100)}<i>%</i></b><span>del diámetro de la vena<br>ocupado por el catéter</span></div>
        <div class="row"><span class="dot" style="--c:${G.color}"></span><b>${S.gauge} G</b> · ${G.od} mm · ${G.len} mm de largo</div>
        <div class="row">Flujo de referencia ≈ <b>${G.flujo} mL/min</b> <small>(gravedad, ficha del fabricante)</small></div>
        <div class="msg ${ok ? 'ok' : 'warn'}">${ok ? 'Queda sangre alrededor para diluir lo que se infunde.' : 'Poca sangre alrededor: más roce con la pared y menos dilución.'}</div>
        <div class="row">Cánula de poliuretano: rígida para entrar, se ablanda a 37 °C y roza menos la pared.</div>`;
    } else if (S.scen === 'flebitis') {
      const n = Math.round(S.vip), V = VIP[n];
      h = `<div class="big ${n >= 2 ? 'warn' : 'ok'}"><b>VIP ${n}</b><span>${esc(V.etapa)}</span></div>
        <div class="row">${esc(V.signos)}</div>
        <div class="msg ${n >= 2 ? 'warn' : 'ok'}">${esc(V.accion)}</div>`;
    } else {
      const p = S.inf;
      const signs = [[0.15, 'Edema alrededor del sitio'], [0.4, 'Piel fría, pálida y tensa'], [0.65, 'La infusión se enlentece; sin retorno de sangre']];
      h = `<div class="big warn"><b>${Math.round(p * 100)}<i>%</i></b><span>líquido acumulándose<br>en el tejido</span></div>
        ${signs.map(([k, s]) => `<div class="row sg ${p >= k ? 'on' : ''}">${p >= k ? '●' : '○'} ${s}</div>`).join('')}
        <div class="msg warn">Detener la infusión · no lavar el catéter · aspirar y retirar</div>`;
    }
    hud.innerHTML = h;
  }

  // rótulos: los interiores aparecen solo dentro de la lupa; los exteriores, fuera de ella
  const pv = new THREE.Vector3();
  const tagDefs = () => {
    const vt = veinCenter(-10, new THREE.Vector3());
    const T = [
      { t: 'Vena · la sangre va al corazón →', p: veinCenter(20, new THREE.Vector3()).add(new THREE.Vector3(0, R + 1, 0)), inn: true },
      { t: 'Punta del catéter', p: tip.clone().add(new THREE.Vector3(0, 1.2, 0)), inn: true },
      { t: 'Válvula venosa', p: veinCenter(58, new THREE.Vector3()).add(new THREE.Vector3(0, R + 0.6, 0)), inn: true },
      { t: 'Arteria: más profunda, late', p: artCurve.getPoint(0.42).add(new THREE.Vector3(0, 2, 0)), inn: true },
      { t: 'Hueso (radio)', p: new THREE.Vector3(-20, -ryA(-20) - 3, -9), inn: true },
      { t: 'Apósito transparente: deja ver el sitio', p: new THREE.Vector3(-46, skinTop(-46, VZ - 16) + 1, VZ - 16), inn: false },
      { t: 'Conector sin aguja', p: new THREE.Vector3(-95, skinTop(-95, VZ) + 7, VZ), inn: false },
    ];
    if (S.scen === 'flujo' && ratio() > 0.45) T.push({ t: 'Infusión pegada a la pared', p: tip.clone().add(new THREE.Vector3(12, R + 0.6, 0)), inn: true, w: true });
    if (S.scen === 'flebitis' && S.vip >= 0.8) T.push({ t: 'Pared venosa inflamada', p: veinCenter(tip.x + 10 + S.vip * 6, new THREE.Vector3()).add(new THREE.Vector3(0, R + 1, 0)), inn: true, w: true });
    if (S.scen === 'flebitis' && S.vip >= 1.5) T.push({ t: 'Plaquetas y fibrina en la punta', p: tip.clone().add(new THREE.Vector3(2, -R - 0.5, 0)), inn: true, w: true });
    if (S.scen === 'flebitis' && S.vip >= 0.8) T.push({ t: 'Eritema siguiendo la vena', p: new THREE.Vector3(tip.x + 10 + S.vip * 5, skinTop(tip.x + 10, VZ) + 1, VZ + 6), inn: false, w: true });
    if (S.scen === 'flebitis' && S.vip >= 3.5) T.push({ t: 'Cordón venoso palpable', p: new THREE.Vector3(tip.x + 34, skinTop(tip.x + 34, VZ) + 1.5, VZ), inn: false, w: true });
    if (S.scen === 'infiltracion') {
      T.push({ t: 'Punta fuera de la vena', p: tip.clone().add(new THREE.Vector3(0, -1.5, 0)), inn: true, w: true });
      if (S.inf > 0.1) T.push({ t: 'Líquido en el tejido', p: tip.clone().add(new THREE.Vector3(6, -3 - S.inf * 4, 0)), inn: true, w: true });
      if (S.inf > 0.15) T.push({ t: 'Edema: piel tensa, fría y pálida', p: new THREE.Vector3(tip.x + 4, skinTop(tip.x + 4, VZ) + 2 + S.inf * 4, VZ + 12), inn: false, w: true });
    }
    return T;
  };
  let tagKey = '';
  function renderTags(w, h, L) {
    const defs = tagDefs();
    const k = defs.map(d => d.t).join('|');
    if (k !== tagKey) { tagKey = k; tagsEl.innerHTML = defs.map(d => `<div class="xt ${d.inn ? 'in' : 'out'} ${d.w ? 'w' : ''}"><b>${esc(d.t)}</b></div>`).join(''); }
    const els = tagsEl.children;
    defs.forEach((d, i) => {
      pv.copy(d.p).project(camera);
      let x = (pv.x * 0.5 + 0.5) * w, y = (-pv.y * 0.5 + 0.5) * h;
      const cx = L.x, cy = L.y, R = L.r;
      if (d.inn && !S.full) { x = cx + (x - cx) * ZOOM; y = cy + (y - cy) * ZOOM; }
      const inL = S.full || Math.hypot(x - cx, y - cy) < R - 8;
      const show = pv.z < 1 && (d.inn ? inL : (!inL || S.full) && !S.full) && x > 0 && x < w && y > 0 && y < h;
      const el = els[i]; if (!el) return;
      el.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px)`;
      el.style.opacity = show ? 1 : 0;
    });
  }

  // ---------------- interacción: lupa ----------------
  const lens = { x: 0, y: 0, tx: 0, ty: 0, r: 150, user: false, drag: false, place: false };
  const onMove = e => {
    if (!active) return;
    if (!S.on || !lens.drag) return;
    const b = canvas.getBoundingClientRect();
    lens.tx = e.clientX - b.left; lens.ty = e.clientY - b.top; lens.user = true; hint.hidden = true;
  };
  canvas.addEventListener('pointerdown', e => { if (!active || !S.on || e.button > 0) return; lens.drag = true; onMove(e); });
  window.addEventListener('pointermove', onMove);
  window.addEventListener('pointerup', () => { lens.drag = false; });

  // ---------------- ciclo ----------------
  let active = false, lastSig = '';
  const tmpM = new THREE.Matrix4(), tmpQ = new THREE.Quaternion(), tmpS = new THREE.Vector3(), tmpP = new THREE.Vector3(), c0 = new THREE.Vector3();
  const flowDir = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(1, 0, 0));

  function update(dt, t) {
    // estados de piel
    const ery = S.scen === 'flebitis' ? sm(0.5, 4, S.vip) : 0;
    U.uEry.value.set(-62, 14 + S.vip * 14, ery * 0.9, 4.5 + S.vip * 0.9);
    U.uCord.value = S.scen === 'flebitis' ? sm(3.2, 4.6, S.vip) * 1.4 : 0;
    const sw = S.scen === 'infiltracion' ? sm(0.05, 1, S.inf) : 0;
    U.uSwell.value.set(tip.x + 2, VZ + 2, sw * 5.5, 12 + sw * 8);
    U.uPale.value = S.scen === 'infiltracion' ? sm(0.3, 0.9, S.inf) : 0;
    // inflamación e irritación de la pared
    const inf = S.scen === 'flebitis' ? sm(0.4, 4, S.vip) : 0;
    inflMat.uniforms.uOp.value = inf * 1.1;
    inflMat.uniforms.uMask.value.set(tip.x - 14, tip.x + 14 + S.vip * 14, 6, 1);
    const irr = S.scen === 'flujo' ? sm(0.45, 0.75, ratio()) : 0;
    irrMat.uniforms.uOp.value = irr;
    irrMat.uniforms.uMask.value.set(tip.x - 2, tip.x + 26, 5, 1);
    [inflMat, irrMat, artMat].forEach(m => { m.uniforms.uT.value = t; });
    wallMat.uniforms.uColor.value.setHex(0xff3d5a).lerp(new THREE.Color(0xff6a2a), inf * 0.6);
    const pulse = 1 + 0.18 * Math.max(0, Math.sin(t * 7.5)) ** 3;
    artery.scale.set(1, 1, 1); artMat.uniforms.uGain.value = 1.1 * pulse;

    // sangre
    const occl = S.scen === 'flebitis' ? sm(3, 5, S.vip) * 0.55 : 0;
    const base = 16 * (1 - occl * 0.6);
    for (let i = 0; i < NB; i++) {
      const b = RB[i];
      const rr = b.r * (R - 0.45);
      let v = base * b.sp * (1.25 - b.r * b.r);
      // detrás del trombo, más lento
      b.x += v * dt;
      if (b.x > 95) b.x -= 245;
      veinCenter(b.x, c0);
      let py = c0.y + rr * Math.cos(b.th), pz = c0.z + rr * Math.sin(b.th);
      // el catéter ocupa parte del lumen: los glóbulos lo rodean
      if (tipIn && b.x > xLumen && b.x < tip.x + 0.5) {
        const k = Math.round((b.x + 100) * 4), cy = catYat[k];
        if (!isNaN(cy)) {
          let dy = py - cy, dz = pz - VZ; const d = Math.hypot(dy, dz), need = catRc + 0.42;
          if (d < need) { if (d < 1e-3) { dy = -1; dz = 0; } const s = need / Math.max(d, 1e-3); py = cy + dy * s; pz = VZ + dz * s; }
          const dd = Math.hypot(py - c0.y, pz - c0.z), lim = R - 0.35;
          if (dd > lim) { py = c0.y + (py - c0.y) * lim / dd; pz = c0.z + (pz - c0.z) * lim / dd; }
        }
      }
      b.rot.x += dt * 1.3 * b.sp; b.rot.z += dt * 0.7;
      tmpQ.setFromEuler(b.rot);
      tmpM.compose(tmpP.set(b.x, py, pz), tmpQ, tmpS.set(1, 1, 1));
      rbcM.setMatrixAt(i, tmpM);
    }
    rbcM.instanceMatrix.needsUpdate = true;

    // infusión: sale por la punta y se diluye (más rápido cuanta más sangre libre)
    const r = ratio();
    const fadeLen = tipIn ? 7 + 70 * r * r : 1e9;
    const dir = new THREE.Vector3(1, 0, 0);
    if (catPts.length > 2) dir.subVectors(tip, catPts[catPts.length - 3]).normalize();
    for (let i = 0; i < NI; i++) {
      const p = IN[i];
      p.age += dt;
      if (p.age < 0) { tmpM.makeScale(0, 0, 0); infM.setMatrixAt(i, tmpM); continue; }
      if (p.age < dt * 1.5 || (tipIn && p.p.x - tip.x > fadeLen) || p.age > (tipIn ? 6 : 14)) {
        p.age = 0; p.p.copy(tip);
        if (tipIn) p.v.copy(dir).multiplyScalar(26 + Math.random() * 8).add(new THREE.Vector3(0, (Math.random() - 0.5) * 3, (Math.random() - 0.5) * 3));
        else p.v.set((Math.random() - 0.3) * 4, (Math.random() - 0.6) * 4, (Math.random() - 0.5) * 6);
      }
      if (tipIn) {
        p.v.x += (base * 0.9 - p.v.x) * Math.min(1, dt * 3);
        // con poca sangre libre el chorro se pega a la pared
        veinCenter(p.p.x, c0);
        const toWall = (r > 0.45 ? (R - 0.5) : (R * 0.4));
        const off = Math.hypot(p.p.y - c0.y, p.p.z - c0.z);
        if (off > toWall) { const s = toWall / off; p.p.y = c0.y + (p.p.y - c0.y) * s; p.p.z = c0.z + (p.p.z - c0.z) * s; }
        if (r > 0.45) p.v.y += 3 * dt;
        p.p.addScaledVector(p.v, dt);
        const k = 1 - sm(0, fadeLen, p.p.x - tip.x);
        tmpM.compose(p.p, tmpQ.identity(), tmpS.setScalar(Math.max(0.001, k * 1.25)));
      } else {
        const lim = 1.5 + S.inf * 9;
        p.p.addScaledVector(p.v, dt * (0.3 + S.inf));
        const d = p.p.distanceTo(tip);
        if (d > lim) p.p.lerp(tip, 1 - lim / d);
        tmpM.compose(p.p, tmpQ.identity(), tmpS.setScalar(S.inf > 0.02 ? 1 : 0.001));
      }
      infM.setMatrixAt(i, tmpM);
    }
    infM.instanceMatrix.needsUpdate = true;
    blob.visible = blobFill.visible = !tipIn && S.inf > 0.02;
    if (blob.visible) { const s = 1.5 + S.inf * 9; blob.scale.set(s * 1.5, s * 0.75, s * 1.1); blob.position.copy(tip).add(new THREE.Vector3(s * 0.5, -s * 0.25, 0)); blobFill.scale.copy(blob.scale); blobFill.position.copy(blob.position); }

    // plaquetas, fibrina y trombo en la punta (flebitis)
    const plt = S.scen === 'flebitis' ? sm(1, 4, S.vip) : 0;
    for (let i = 0; i < NP; i++) {
      const q = PL[i];
      const on = q.k < plt;
      const ax = tip.x - 6 + q.along * 9, rr = catRc + 0.25 + q.d * 0.6;
      const cy = isNaN(catYat[Math.round((ax + 100) * 4)]) ? tip.y : catYat[Math.round((ax + 100) * 4)];
      tmpP.set(ax, cy + rr * Math.cos(q.a), VZ + rr * Math.sin(q.a));
      tmpM.compose(tmpP, tmpQ.identity(), on ? tmpS.set(1.3, 0.7, 1.3) : tmpS.setScalar(0.0001));
      pltM.setMatrixAt(i, tmpM);
    }
    pltM.instanceMatrix.needsUpdate = true;
    fibMat.opacity = sm(1.5, 4.5, S.vip) * (S.scen === 'flebitis' ? 0.75 : 0);
    for (let i = 0; i < FB.length; i++) {
      const [a1, t1, a2, t2, l1] = FB[i];
      const x1 = tip.x - 5 + a1 * 8, x2 = x1 + 1.5 + l1 * 3;
      const r1 = catRc + 0.2 + a2 * 0.9;
      fibPos.set([x1, tip.y + r1 * Math.cos(t1), VZ + r1 * Math.sin(t1), x2, tip.y + r1 * Math.cos(t2), VZ + r1 * Math.sin(t2)], i * 6);
    }
    fibGeo.attributes.position.needsUpdate = true;
    thrombus.visible = S.scen === 'flebitis' && S.vip > 3.2;
    if (thrombus.visible) { const k = sm(3.2, 5, S.vip); thrombus.position.copy(tip).add(new THREE.Vector3(3 + k * 3, -R * 0.35, 0)); thrombus.scale.set(2 + k * 5, R * (0.35 + 0.35 * k), R * (0.45 + 0.35 * k)); }
  }

  function render(renderer, dtReal, t) {
    if (!envReady) {
      const pm = new THREE.PMREMGenerator(renderer);
      outS.environment = pm.fromScene(new RoomEnvironment(), 0.04).texture; outS.environmentIntensity = 0.38;
      renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
      envReady = true;
    }
    const w = canvas.clientWidth, h = canvas.clientHeight;
    const L = viewLayout(w, h);
    if (L.sig !== lastSig) { lastSig = L.sig; fitCamera(camera, w, h); }
    const db = renderer.getDrawingBufferSize(new THREE.Vector2());
    if (!rt || rt.width !== db.x || rt.height !== db.y) {
      rt?.dispose();
      rt = new THREE.WebGLRenderTarget(db.x, db.y, { type: THREE.HalfFloatType, samples: 4 });
    }
    controls.update();
    const dt = Math.min(dtReal, 0.05);
    update(dt, t);
    // lupa: aparece sobre la punta del catéter al activarla; se mueve solo arrastrándola
    lens.r = THREE.MathUtils.clamp(Math.min(w, h) * 0.21, 92, 200);
    if (lens.place) {
      pv.copy(tip).project(camera);
      lens.x = lens.tx = (pv.x * 0.5 + 0.5) * w; lens.y = lens.ty = (-pv.y * 0.5 + 0.5) * h; lens.place = false;
    }
    const k = Math.min(1, dtReal * 18);
    lens.x += (lens.tx - lens.x) * k; lens.y += (lens.ty - lens.y) * k;
    const pr = renderer.getPixelRatio();
    lensU.uC.value.set(lens.x * pr, (h - lens.y) * pr); lensU.uR.value = lens.r * pr; lensU.uRes.value.set(db.x, db.y);
    lensU.uT.value = t; lensU.uFull.value = S.full ? 1 : 0; lensU.uZ.value = ZOOM; lensU.uPr.value = pr; lensU.tIn.value = rt.texture;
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
    if (o.gauge) S.gauge = o.gauge;
    camera.position.copy(HOME.pos); controls.target.copy(HOME.tgt); controls.update();
    lastSig = ''; lens.user = false; S.on = false; S.full = false;
    buildVein(); buildCatheter();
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
  function setGauge(g) { S.gauge = g; if (active) { buildCatheter(); renderHud(); } }
  function panelHTML() {
    return `<div class="card step"><div class="eyebrow">Rayos X en vivo</div><h3>Lo que pasa por dentro, en el mismo instante</h3>
      <p>Pulsa <b>Activar rayos X</b> y arrastra la lupa sobre el brazo. Afuera ves lo que verías en el paciente; adentro, la vena, la sangre y la punta del catéter.</p>
      <p class="why"><b>Prueba:</b> sube el calibre o achica la vena en <b>Funcionando</b>; mueve la escala en <b>Flebitis</b>; observa la piel y el tejido en <b>Infiltración</b>.</p></div>
      <p class="small src">Escala VIP: Jackson 1998. Relación catéter/vena ≤ 45 % y manejo de flebitis e infiltración: INS Standards of Practice 2024. Glóbulos rojos y partículas no están a escala; la evolución es ilustrativa.</p>
      <p class="hint">Mouse: arrastra la lupa con clic izquierdo; clic derecho y arrastrar para girar. Pantalla táctil: arrastra la lupa con un dedo; dos dedos para girar y acercar.</p>`;
  }
  return { get active() { return active; }, start, stop, render, setGauge, panelHTML, S, set onChange(f) { onChange = f; }, setScen, setOn };
}
