import * as THREE from 'three';

// ===========================================================================
// Viaje en primera persona: la cámara va en la punta del dispositivo.
// Túneles anatómicos procedurales (mm), luz tipo endoscopio, niebla y minimapa.
// ===========================================================================
const TAU = Math.PI * 2;
const sm = (a, b, x) => THREE.MathUtils.smoothstep(x, a, b);
const wrapA = a => { a = (a + Math.PI) % TAU; if (a < 0) a += TAU; return a - Math.PI; };

function canvasTex(w, h, draw) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8;
  return t;
}
// mucosa: base clara (se tiñe con el color de cada segmento) con capilares y textura fina
let mucosaTex = null;
export function mucosa() {
  if (mucosaTex) return mucosaTex;
  mucosaTex = canvasTex(1024, 1024, (g, w, h) => {
    g.fillStyle = '#f4e9e7'; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 9000; i++) { g.fillStyle = `rgba(${150 + Math.random() * 60},${60 + Math.random() * 40},${70 + Math.random() * 40},${Math.random() * 0.08})`; g.fillRect(Math.random() * w, Math.random() * h, 3, 3); }
    // capilares ramificados
    const vessel = (x, y, a, wdt, depth) => {
      if (depth > 5 || wdt < 0.4) return;
      const len = 40 + Math.random() * 90;
      g.strokeStyle = `rgba(${150 + Math.random() * 40},20,40,${0.25 + 0.12 * (5 - depth) / 5})`; g.lineWidth = wdt;
      g.beginPath(); g.moveTo(x, y);
      let cx = x, cy = y;
      for (let k = 0; k < 6; k++) { a += (Math.random() - 0.5) * 0.7; cx += Math.cos(a) * len / 6; cy += Math.sin(a) * len / 6; g.lineTo(cx, cy); }
      g.stroke();
      const n = 1 + (Math.random() < 0.6 ? 1 : 0);
      for (let j = 0; j < n; j++) vessel(cx, cy, a + (Math.random() - 0.5) * 1.6, wdt * 0.68, depth + 1);
    };
    for (let i = 0; i < 26; i++) for (const [ox, oy] of [[0, 0], [w, 0], [0, h], [-w, 0], [0, -h]]) { const sx = Math.random(), sy = Math.random(), sa = Math.random() * TAU, sw = 2 + Math.random() * 3; g.save(); g.translate(ox, oy); Math.random(); vessel(sx * w, sy * h, sa, sw, 0); g.restore(); }
  });
  return mucosaTex;
}

// ---------------------------------------------------------------------------
// Radio de la pared según el tipo de segmento. u = posición relativa en el segmento (0–1).
// Devuelve [factor de radio, factor de color (0 = surco, 1 = cresta)].
// ---------------------------------------------------------------------------
const FEAT = {
  plain: () => [1, 1],
  folds: (th, s) => { const f = Math.pow(Math.max(0, Math.cos(6 * th + Math.sin(s * 0.05) * 0.6)), 3); return [1 - 0.34 * f, 1 - 0.35 * f]; },
  urethra: (th, s) => { const f = Math.pow(Math.max(0, Math.cos(5 * th + Math.sin(s * 0.08) * 0.4)), 2); return [1 - 0.16 * f, 1 - 0.25 * f]; },
  rings: (th, s) => {
    const post = sm(0.3, 0.75, Math.cos(th - Math.PI)); // pared posterior membranosa, sin cartílago
    const ring = Math.pow(Math.sin(Math.PI * s / 4.2), 2) * (1 - post);
    return [1 + 0.07 * ring - 0.08 * post, 0.7 + 0.5 * ring];
  },
  turbinate: (th, s, u) => {
    let f = 0;
    for (const c of [-0.7, 0.05, 0.8]) f += Math.exp(-Math.pow(wrapA(th - Math.PI / 2 - c), 2) / 0.06);
    return [1 - 0.5 * f * Math.sin(Math.PI * u), 1 - 0.3 * f];
  },
  sphincter: (th, s, u) => { const ro = Math.pow(Math.max(0, Math.cos(8 * th)), 2); const n = Math.sin(Math.PI * u); return [1 - 0.55 * n - 0.18 * ro * n, 1 - 0.3 * ro * n]; },
  cords: (th, s, u) => { const lat = Math.pow(Math.abs(Math.sin(th)), 1.5); const n = Math.exp(-Math.pow(u - 0.55, 2) / 0.012); return [1 - 0.72 * n * lat, 1 + 0.35 * n * lat]; },
  prostate: (th, s, u) => { const b = Math.exp(-Math.pow(wrapA(th - Math.PI), 2) / 0.08) * Math.sin(Math.PI * u); return [1 - 0.42 * b, 1 - 0.2 * b]; },
  vein: (th) => [1, 1],
};

// tubo a lo largo de una curva con radio y rasgos variables
function buildWall(pts, segs, opt = {}) {
  const curve = new THREE.CatmullRomCurve3(pts, false, 'centripetal');
  const L = curve.getLength();
  const NA = Math.max(60, Math.round(L * (opt.density || 1.6))), NR = opt.around || 72;
  const frames = curve.computeFrenetFrames(NA, false);
  const T = opt.blend ?? 5;
  const weights = s => {
    const w = segs.map(g => sm(g.s0 - T, g.s0 + T, s) * (1 - sm(g.s1 - T, g.s1 + T, s)));
    const sum = w.reduce((a, b) => a + b, 0) || 1;
    return w.map(v => v / sum);
  };
  const pos = [], col = [], uv = [], aS = [], aK = [], idx = [];
  const P = new THREE.Vector3(), N = new THREE.Vector3(), B = new THREE.Vector3(), V = new THREE.Vector3();
  for (let i = 0; i <= NA; i++) {
    const s = (i / NA) * L;
    curve.getPointAt(i / NA, P); N.copy(frames.normals[i]); B.copy(frames.binormals[i]);
    const w = weights(s);
    let rb = 0, cr = 0, cg = 0, cb = 0, kp = 0;
    segs.forEach((g, k) => { if (!w[k]) return; rb += w[k] * g.r; cr += w[k] * g.color[0]; cg += w[k] * g.color[1]; cb += w[k] * g.color[2]; kp += w[k] * (g.peristalsis || 0); });
    for (let j = 0; j <= NR; j++) {
      const th = (j / NR) * TAU;
      let fr = 0, fc = 0;
      segs.forEach((g, k) => { if (!w[k]) return; const u = THREE.MathUtils.clamp((s - g.s0) / (g.s1 - g.s0), 0, 1); const [a, c] = FEAT[g.kind || 'plain'](th, s, u); fr += w[k] * a; fc += w[k] * c; });
      const r = rb * fr;
      V.copy(N).multiplyScalar(Math.cos(th) * r).addScaledVector(B, Math.sin(th) * r).add(P);
      pos.push(V.x, V.y, V.z);
      const sh = 0.72 + 0.28 * THREE.MathUtils.clamp(fc, 0, 1.3);
      col.push(cr * sh, cg * sh, cb * sh);
      uv.push(j / NR * (opt.uRep || 2), s / (opt.vScale || 26));
      aS.push(s); aK.push(kp);
    }
  }
  for (let i = 0; i < NA; i++) for (let j = 0; j < NR; j++) {
    const a = i * (NR + 1) + j, b = a + NR + 1;
    idx.push(a, b, a + 1, b, b + 1, a + 1);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setAttribute('aS', new THREE.Float32BufferAttribute(aS, 1));
  g.setAttribute('aK', new THREE.Float32BufferAttribute(aK, 1));
  g.setIndex(idx); g.computeVertexNormals();
  return { geometry: g, curve, L, frames };
}

// material de mucosa húmeda con peristaltismo opcional (onda que constriñe el tubo)
export function wetMaterial(uniforms, o = {}) {
  const m = new THREE.MeshPhysicalMaterial({ vertexColors: true, map: mucosa(), roughness: o.roughness ?? 0.42, clearcoat: o.clearcoat ?? 0.75, clearcoatRoughness: 0.22, side: o.side ?? THREE.BackSide, sheen: 0.4, sheenColor: new THREE.Color(0xffd0d0) });
  m.onBeforeCompile = sh => {
    sh.uniforms.uT = uniforms.uT; sh.uniforms.uWave = uniforms.uWave;
    sh.vertexShader = 'attribute float aS;\nattribute float aK;\nuniform float uT;\nuniform float uWave;\n' + sh.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
      float ph = mod(aS - uT * 22.0, 140.0) - 70.0;
      transformed += objectNormal * aK * uWave * 3.2 * exp(-ph * ph / 160.0); // normales hacia el lumen: constriñe`);
  };
  return m;
}

// ---------------------------------------------------------------------------
// Cámara: recorrido por una curva con marcos de transporte paralelo
// ---------------------------------------------------------------------------
function railFrom(pts) {
  const curve = new THREE.CatmullRomCurve3(pts, false, 'centripetal');
  const L = curve.getLength(), N = Math.max(100, Math.round(L * 2));
  const fr = curve.computeFrenetFrames(N, false);
  return {
    curve, L,
    pose(s, P, T, Nn) {
      const u = THREE.MathUtils.clamp(s / L, 0, 1);
      curve.getPointAt(u, P); curve.getTangentAt(u, T);
      const i = Math.min(N - 1, Math.floor(u * N)), f = u * N - i;
      Nn.copy(fr.normals[i]).lerp(fr.normals[i + 1], f).normalize();
      return P;
    },
  };
}

// ---------------------------------------------------------------------------
// Viaje
// def = {
//   rail: [Vector3]              trayecto de la cámara (mm)
//   walls: [{ pts, segs, opt }]  túneles (segs: {s0,s1,r,kind,color,peristalsis})
//   zones: [{ s0, s1, name, sub, fog:[hex, densidad] }] qué hay alrededor según s
//   device: { r, color, ahead, tipColor, needle } punta visible frente a la cámara
//   finale: { length, pos, look } toma final fuera del riel
//   extras(api) -> { update(dt, t, s, f) }
//   map: { plane: 'xy' | 'xz', flip } minimapa del recorrido
// }
// ---------------------------------------------------------------------------
export function createJourney(def) {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x05060a);
  scene.fog = new THREE.FogExp2(0x05060a, 0.01);
  const camera = new THREE.PerspectiveCamera(def.fov || 72, 1, 0.03, 4000);
  const uniforms = { uT: { value: 0 }, uWave: { value: def.peristalsis ? 1 : 0 } };
  const head = new THREE.PointLight(0xfff1e6, def.light ?? 9, 0, 1.05); scene.add(head);
  const fill = new THREE.HemisphereLight(0xffe4e0, 0x200808, 0.22); scene.add(fill);
  const rail = railFrom(def.rail);
  const walls = def.walls.map(w => {
    const b = buildWall(w.pts, w.segs, w.opt);
    const mesh = new THREE.Mesh(b.geometry, wetMaterial(uniforms, { side: THREE.FrontSide, ...w.mat })); // caras frontales hacia el lumen
    scene.add(mesh);
    if (w.outer) { // superficie externa visible (p. ej., adventicia vista desde el tejido)
      const om = new THREE.Mesh(b.geometry, new THREE.MeshStandardMaterial({ vertexColors: true, map: mucosa(), roughness: 0.5, side: THREE.BackSide, color: w.outer }));
      om.scale.setScalar(1); scene.add(om); mesh.userData.outer = om;
    }
    return { ...b, mesh };
  });

  // punta del dispositivo
  const dev = def.device;
  const devG = new THREE.Group(); scene.add(devG);
  const devMat = new THREE.MeshPhysicalMaterial({ color: dev.color ?? 0xf5f7fa, roughness: 0.22, clearcoat: 0.9, transmission: dev.clear ? 0.55 : 0, thickness: 0.6 });
  const needleMat = new THREE.MeshStandardMaterial({ color: 0xd9dee6, metalness: 1, roughness: 0.18 });
  let devTube = null, ndlTube = null;
  const tipCap = new THREE.Mesh(new THREE.SphereGeometry(1, 24, 16), devMat); devG.add(tipCap);
  const eyeMat = new THREE.MeshBasicMaterial({ color: 0x0a0a0a });
  const eye = new THREE.Mesh(new THREE.SphereGeometry(1, 16, 10), eyeMat); devG.add(eye); eye.visible = !!dev.eye;
  const bevel = new THREE.Mesh(new THREE.ConeGeometry(1, 1, 24, 1, false, 0, TAU).rotateX(-Math.PI / 2), needleMat); devG.add(bevel); bevel.visible = false;

  const P = new THREE.Vector3(), T = new THREE.Vector3(), Nn = new THREE.Vector3(), Q = new THREE.Vector3(), tmp = new THREE.Vector3();
  const st = { s: 0, f: 0, playing: false, speed: def.speed || 18, yaw: 0, pitch: 0, needle: dev.needle ? 1 : 0, devR: dev.r, hideDev: 0 };
  const total = () => rail.L + (def.finale ? def.finale.length : 0);
  let lastDevKey = '';
  function buildDevice() {
    const s = Math.min(st.s, rail.L);
    const key = s.toFixed(1) + st.devR.toFixed(2) + st.needle.toFixed(2);
    if (key === lastDevKey) return; lastDevKey = key;
    const s0 = Math.max(0, s - (dev.back || 60)), s1 = s;
    if (devTube) { devG.remove(devTube); devTube.geometry.dispose(); devTube = null; }
    if (ndlTube) { devG.remove(ndlTube); ndlTube.geometry.dispose(); ndlTube = null; }
    if (s1 - s0 > 0.5) {
      const pts = []; for (let i = 0; i <= 24; i++) pts.push(rail.curve.getPointAt((s0 + (s1 - s0) * i / 24) / rail.L));
      const c = new THREE.CatmullRomCurve3(pts);
      devTube = new THREE.Mesh(new THREE.TubeGeometry(c, 48, st.devR, 20, false), devMat); devG.add(devTube);
      if (st.needle > 0.01) {
        const nr = st.devR * (dev.needleRatio || 0.78);
        const ext = (dev.needleExt || 1.6) * st.needle;
        const pts2 = []; for (let i = 0; i <= 12; i++) pts2.push(rail.curve.getPointAt(Math.min(rail.L, s0 + (s1 + ext - s0) * i / 12) / rail.L));
        ndlTube = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts2), 24, nr, 16, false), needleMat); devG.add(ndlTube);
      }
    }
    rail.pose(s, P, T, Nn);
    tipCap.position.copy(P); tipCap.scale.setScalar(st.devR * 0.98);
    eye.position.copy(P).addScaledVector(T, -st.devR * 2.2).addScaledVector(Nn, st.devR * 0.82); eye.scale.set(st.devR * 0.55, st.devR * 0.55, st.devR * 0.55);
    bevel.visible = st.needle > 0.01;
    if (bevel.visible) {
      const ext = (dev.needleExt || 1.6) * st.needle, nr = st.devR * (dev.needleRatio || 0.78);
      bevel.position.copy(P).addScaledVector(T, ext + nr * 1.2); bevel.scale.set(nr, nr * 2.6, nr);
      bevel.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), T);
      tipCap.visible = false;
    } else tipCap.visible = true;
  }

  const api = { scene, camera, st, rail, walls, total, uniforms, head, devG, P, T, Nn, zonesList: def.zones || [] };
  const ext = def.extras ? def.extras(api) : null;

  function zoneAt(s) { return (def.zones || []).find(z => s >= z.s0 && s < z.s1) || def.zones?.[def.zones.length - 1]; }
  const fogC = new THREE.Color(), bgC = new THREE.Color();
  let fogDen = 0.01;
  function update(dt, t) {
    uniforms.uT.value = t;
    if (st.playing) {
      st.s = Math.min(total(), st.s + st.speed * dt);
      if (st.s >= total()) st.playing = false;
    }
    const s = Math.min(st.s, rail.L);
    st.f = def.finale ? THREE.MathUtils.clamp((st.s - rail.L) / def.finale.length, 0, 1) : 0;
    rail.pose(s, P, T, Nn);
    buildDevice();
    devG.visible = st.hideDev < 0.5;
    // cámara justo detrás de la punta, algo por encima del eje
    const back = dev.camBack ?? st.devR * 5;
    const lift = dev.camLift ?? st.devR * 1.6;
    const cp = Q.copy(P).addScaledVector(T, -back).addScaledVector(Nn, lift);
    const look = tmp.copy(P).addScaledVector(T, dev.lookAhead ?? 18).addScaledVector(Nn, lift * 0.15);
    camera.position.copy(cp); camera.up.copy(Nn); camera.lookAt(look);
    if (st.f > 0 && def.finale) {
      const e = st.f < 0.5 ? 4 * st.f ** 3 : 1 - Math.pow(-2 * st.f + 2, 3) / 2;
      const fp = new THREE.Vector3(...def.finale.pos), fl = new THREE.Vector3(...def.finale.look);
      camera.position.lerpVectors(cp, fp, e);
      const lk = look.clone().lerp(fl, e);
      camera.up.lerp(new THREE.Vector3(...(def.finale.up || [0, 1, 0])), e).normalize();
      camera.lookAt(lk);
    }
    camera.rotateY(st.yaw); camera.rotateX(st.pitch);
    if (!dragging) { st.yaw *= 0.94; st.pitch *= 0.94; }
    head.position.copy(camera.position);
    // niebla según la zona
    const z = zoneAt(st.s > rail.L ? rail.L - 0.01 : s);
    if (z?.fog) { fogC.set(z.fog[0]); fogDen += (z.fog[1] - fogDen) * Math.min(1, dt * 3); }
    scene.fog.color.lerp(fogC, Math.min(1, dt * 3)); scene.fog.density = fogDen;
    scene.background.copy(scene.fog.color);
    ext?.update?.(dt, t, st.s, st.f);
  }

  // mirar alrededor arrastrando
  let dragging = false, last = null;
  function bindLook(canvas) {
    const down = e => { dragging = true; last = [e.clientX, e.clientY]; };
    const move = e => {
      if (!dragging) return;
      st.yaw = THREE.MathUtils.clamp(st.yaw - (e.clientX - last[0]) * 0.004, -1, 1);
      st.pitch = THREE.MathUtils.clamp(st.pitch - (e.clientY - last[1]) * 0.004, -0.8, 0.8);
      last = [e.clientX, e.clientY];
    };
    const up = () => { dragging = false; };
    canvas.addEventListener('pointerdown', down); window.addEventListener('pointermove', move); window.addEventListener('pointerup', up);
    return () => { canvas.removeEventListener('pointerdown', down); window.removeEventListener('pointermove', move); window.removeEventListener('pointerup', up); };
  }

  // minimapa SVG del recorrido
  function minimap() {
    const pl = def.map?.plane || 'xy';
    const pr = v => pl === 'xy' ? [v.x, -v.y] : [v.x, v.z];
    const pts = rail.curve.getSpacedPoints(120).map(pr);
    const xs = pts.map(p => p[0]), ys = pts.map(p => p[1]);
    const x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys);
    const sc = 100 / Math.max(x1 - x0, y1 - y0, 1);
    const f = p => [((p[0] - x0) * sc + 10).toFixed(1), ((p[1] - y0) * sc + 10).toFixed(1)];
    const W = (x1 - x0) * sc + 20, H = (y1 - y0) * sc + 20;
    const zs = (def.zones || []).map(z => {
      const a = Math.max(0, z.s0), b = Math.min(rail.L, z.s1); if (b <= a) return '';
      const seg = []; for (let i = 0; i <= 12; i++) seg.push(f(pr(rail.curve.getPointAt((a + (b - a) * i / 12) / rail.L))).join(','));
      return `<polyline points="${seg.join(' ')}" fill="none" stroke="${z.map || '#64748b'}" stroke-width="5" stroke-linecap="round" opacity=".85"/>`;
    }).join('');
    return { svg: `<svg viewBox="0 0 ${W.toFixed(0)} ${H.toFixed(0)}" class="mmap">${zs}<circle r="5" class="mdot"/></svg>`, dot: s => f(pr(rail.curve.getPointAt(THREE.MathUtils.clamp(s / rail.L, 0, 1) || 0))) };
  }

  function dispose() {
    scene.traverse(o => { if (o.geometry) o.geometry.dispose(); if (o.material) [].concat(o.material).forEach(m => m.dispose()); });
  }
  return Object.assign(api, { update, zoneAt, bindLook, minimap, dispose, ext });
}

// ---------------------------------------------------------------------------
// Cámara (cavidad) esférica: vejiga o estómago, vista desde dentro
// ---------------------------------------------------------------------------
export function chamber(uniforms, { R, color, rugae = 0, trab = 0, tint = null, seg = [128, 96] }) {
  const g = new THREE.SphereGeometry(R, seg[0], seg[1]);
  const p = g.attributes.position, n = p.count;
  const col = new Float32Array(n * 3), aS = new Float32Array(n), aK = new Float32Array(n);
  const d = new THREE.Vector3(), c = new THREE.Color();
  for (let i = 0; i < n; i++) {
    d.fromBufferAttribute(p, i).normalize();
    const lon = Math.atan2(d.z, d.x), lat = Math.asin(d.y);
    const rg = rugae ? Math.pow(Math.max(0, Math.cos(15 * lon + 3 * Math.sin(5 * lat) + 2 * lat)), 4) : 0;
    const tb = trab ? Math.abs(Math.sin(9 * d.x + 1.3) * Math.sin(11 * d.y + 0.4) * Math.sin(10 * d.z + 2.1)) : 0;
    const k = 1 - rugae * 0.07 * rg + trab * 0.03 * tb;
    p.setXYZ(i, d.x * R * k, d.y * R * k, d.z * R * k);
    c.setRGB(...color); if (tint) tint(d, c);
    const sh = 0.78 + 0.22 * (1 - rg) - 0.12 * tb * trab;
    col[i * 3] = c.r * sh; col[i * 3 + 1] = c.g * sh; col[i * 3 + 2] = c.b * sh;
  }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  g.setAttribute('aS', new THREE.BufferAttribute(aS, 1));
  g.setAttribute('aK', new THREE.BufferAttribute(aK, 1));
  g.computeVertexNormals();
  return new THREE.Mesh(g, wetMaterial(uniforms));
}

// glóbulo rojo (disco bicóncavo)
export function rbcGeometry(r = 0.5) {
  const pts = [];
  for (let i = 0; i <= 16; i++) { const t = i / 16; pts.push(new THREE.Vector2(t * r, 0.5 * r * Math.sqrt(Math.max(0, 1 - t * t)) * (0.22 + 0.78 * t * t) + 0.02 * r)); }
  for (let i = 16; i >= 0; i--) pts.push(new THREE.Vector2(pts[i].x, -pts[i].y));
  return new THREE.LatheGeometry(pts, 18);
}

// s (mm a lo largo del riel) donde una función del punto cruza 0
export function crossing(rail, fn, step = 0.05) {
  const v = new THREE.Vector3();
  let prev = fn(rail.curve.getPointAt(0, v));
  for (let s = step; s <= rail.L; s += step) {
    const cur = fn(rail.curve.getPointAt(s / rail.L, v));
    if (Math.sign(cur) !== Math.sign(prev)) return s;
    prev = cur;
  }
  return rail.L;
}
