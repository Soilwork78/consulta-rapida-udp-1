import * as THREE from 'three';
import { createJourney, crossing, rbcGeometry } from '../shared/fpv.js';
import { TEX } from './scenes.js';
import { GAUGES } from './data.js';

// Viaje en la punta del catéter: piel → dermis → hipodermis → pared venosa → lumen.
// Mismas dimensiones que la escena de inserción (mm): vena de 3,2 mm (3,8 con ligadura) a 4 mm de profundidad.
const V = (x, y, z = 0) => new THREE.Vector3(x, y, z);
const C = -4, R = 1.6 * 1.19, W = 0.32, TH = THREE.MathUtils.degToRad(15);
const VALVE_X = 58;

export function vvpJourney({ gauge = 20, hubColor = 0xf06eaa }) {
  const od = GAUGES[gauge].od, r = od / 2;
  const dir = V(Math.cos(TH), -Math.sin(TH));
  const P = k => dir.clone().multiplyScalar(k);
  const rail = [P(-26), P(-12), P(0), P(7), P(11.2), V(15.6, -3.55), V(21, -3.95), V(30, -4), V(48, -4), V(66, -4), V(74, -4)];
  const vein = [V(-40, C), V(0, C), V(40, C), V(80, C), V(120, C)];
  const segs = [
    { s0: -5, s1: VALVE_X + 34, r: R, kind: 'vein', color: [0.72, 0.3, 0.36] },
    { s0: VALVE_X + 34, s1: 200, r: R * 1.06, kind: 'vein', color: [0.72, 0.3, 0.36] },
  ];
  const rl = { curve: new THREE.CatmullRomCurve3(rail, false, 'centripetal') }; rl.L = rl.curve.getLength();
  const sSkin = crossing(rl, p => p.y), sDer = crossing(rl, p => p.y + 0.35), sHyp = crossing(rl, p => p.y + 1.5);
  const sWall = crossing(rl, p => Math.abs(p.y - C) - (R + W)), sLum = crossing(rl, p => Math.abs(p.y - C) - R);
  const sValve = crossing(rl, p => p.x - (VALVE_X - 7));
  const zones = [
    { s0: -1, s1: sSkin, name: 'Aproximación', sub: 'Bisel hacia arriba y ángulo bajo, en general 10–30° según la profundidad de la vena. La ligadura distiende la vena y la hace más fácil de puncionar.', fog: [0x0b0d14, 0.03], map: '#94a3b8' },
    { s0: sSkin, s1: sDer, name: 'Epidermis', sub: 'Epitelio sin vasos sanguíneos. La antisepsia con clorhexidina alcohólica, ya seca, reduce las bacterias que la punta podría arrastrar hacia adentro.', fog: [0x8a5a48, 0.9], map: '#f59e0b' },
    { s0: sDer, s1: sHyp, name: 'Dermis', sub: 'Colágeno, capilares y terminaciones nerviosas: aquí duele la punción. Por eso se atraviesa con un movimiento decidido.', fog: [0x8c4b4b, 0.75], map: '#fb7185' },
    { s0: sHyp, s1: sWall, name: 'Tejido subcutáneo (hipodermis)', sub: 'Lóbulos de grasa. Las venas superficiales del brazo corren en esta capa.', fog: [0x6b5a24, 0.42], map: '#eab308' },
    { s0: sWall, s1: sLum, name: 'Pared venosa', sub: 'Adventicia, media e íntima. Al atravesarla, la sangre entra por el bisel y aparece el flash.', fog: [0x4a1424, 0.6], alert: true, map: '#a855f7' },
    { s0: sLum, s1: sLum + 6, name: 'Lumen venoso: flash', sub: 'La punta del bisel está dentro, pero la del catéter queda 1–2 mm atrás. Se baja el ángulo y se avanza un poco antes de deslizar el catéter.', fog: [0x2a0508, 0.16], map: '#ef4444' },
    { s0: sLum + 6, s1: sValve, name: 'Se retira la aguja', sub: 'El catéter de poliuretano sale de la aguja y sigue el eje de la vena; a 37 °C se ablanda. La aguja se retira y queda protegida.', fog: [0x2a0508, 0.14], map: '#ef4444' },
    { s0: sValve, s1: 1e9, name: 'Válvula venosa', sub: 'Las válvulas dejan pasar la sangre solo hacia el corazón. Si al avanzar el catéter se siente resistencia, puede ser una válvula: no forzar.', fog: [0x2a0508, 0.14], map: '#22d3ee' },
  ];
  const J = createJourney({
    rail, zones, light: 3.2, speed: 6, fov: 75,
    walls: [{ pts: vein, segs, outer: 0x8d4a68, opt: { density: 3, around: 64, vScale: 4, uRep: 1 } }],
    device: { r, color: 0xf4f7fb, clear: true, back: 20, camBack: r * 1.6, camLift: r * 1.5, lookAhead: 9, needle: true, needleRatio: 0.8, needleExt: 1.5 },
    finale: { length: 22, pos: [62, C + 0.75, 1.35], look: [82, C - 0.1, -0.2], up: [0, 1, 0] },
    map: { plane: 'xy' },
    extras(api) {
      const sc = api.scene;
      // piel vista desde arriba
      const skin = new THREE.Mesh(new THREE.PlaneGeometry(200, 120).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ map: TEX.skin(), roughness: 0.75 }));
      skin.material.map.repeat.set(14, 8); sc.add(skin);
      const skinUnder = new THREE.Mesh(new THREE.PlaneGeometry(200, 120).rotateX(Math.PI / 2), new THREE.MeshStandardMaterial({ color: 0x9c5a4c, roughness: 0.8 }));
      skinUnder.position.y = -0.35; sc.add(skinUnder);
      // fibras de colágeno (dermis)
      const NF = 900, fib = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.014, 0.014, 1, 6), new THREE.MeshStandardMaterial({ color: 0xf6d2cb, roughness: 0.5, transparent: true, opacity: 0.8 }), NF);
      const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), v = new THREE.Vector3(), s3 = new THREE.Vector3();
      for (let i = 0; i < NF; i++) {
        v.set(-4 + Math.random() * 14, -0.4 - Math.random() * 1.05, -2.5 + Math.random() * 5);
        e.set(Math.random() * 0.6, Math.random() * Math.PI, Math.PI / 2 + (Math.random() - 0.5) * 0.5); q.setFromEuler(e);
        m4.compose(v, q, s3.set(1, 0.6 + Math.random() * 1.6, 1)); fib.setMatrixAt(i, m4);
      }
      sc.add(fib);
      // lóbulos de grasa (hipodermis): se apartan del trayecto y de la vena
      const NL = 700, fat = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 16, 12), new THREE.MeshPhysicalMaterial({ color: 0xf2c55c, roughness: 0.35, clearcoat: 0.6, sheen: 0.5, sheenColor: new THREE.Color(0xfff2b0) }), NL);
      const tmp = new THREE.Vector3(); let n = 0;
      for (let k = 0; k < 6000 && n < NL; k++) {
        v.set(-6 + Math.random() * 30, -1.55 - Math.random() * 6, -4 + Math.random() * 8);
        const rr = 0.18 + Math.random() * 0.4;
        if (Math.hypot(v.y - C, v.z) < R + W + rr + 0.05) continue;
        const t = THREE.MathUtils.clamp(v.dot(dir), 0, 14);
        if (tmp.copy(dir).multiplyScalar(t).distanceTo(v) < rr + r * 1.6) continue;
        m4.compose(v, q.identity(), s3.set(rr, rr * (0.8 + Math.random() * 0.3), rr)); fat.setMatrixAt(n++, m4);
      }
      fat.count = n; sc.add(fat);
      // válvula venosa (dos valvas abiertas en el sentido del flujo)
      const vm = new THREE.MeshPhysicalMaterial({ color: 0xf0b6be, roughness: 0.35, transparent: true, opacity: 0.82, side: THREE.DoubleSide, clearcoat: 0.6 });
      for (const sgn of [1, -1]) {
        const cusp = new THREE.Mesh(new THREE.ConeGeometry(R * 0.97, 4.2, 40, 1, true, 0, Math.PI), vm);
        cusp.rotation.z = -Math.PI / 2; cusp.rotation.x = sgn > 0 ? 0 : Math.PI; cusp.scale.set(1, 1, 0.62);
        cusp.position.set(VALVE_X, C, 0); sc.add(cusp);
      }
      // glóbulos rojos (aumentados ~×30 para que se vean) que fluyen hacia el corazón
      const NR = 900, rbc = new THREE.InstancedMesh(rbcGeometry(0.11), new THREE.MeshPhysicalMaterial({ color: 0xb3121f, roughness: 0.4, clearcoat: 0.5, emissive: 0x220003 }), NR);
      const cells = Array.from({ length: NR }, () => ({ x: -20 + Math.random() * 130, rr: Math.sqrt(Math.random()) * (R - 0.2), a: Math.random() * Math.PI * 2, rx: Math.random() * 3, ry: Math.random() * 3 }));
      sc.add(rbc);
      // suero fisiológico desde la punta del catéter (toma final)
      const NI = 420, inf = new THREE.InstancedMesh(new THREE.SphereGeometry(0.085, 10, 8), new THREE.MeshBasicMaterial({ color: 0x7cc8ff, transparent: true, opacity: 0.85 }), NI);
      const ip = Array.from({ length: NI }, () => ({ age: Math.random() * 2.2, x: 0, rr: 0, a: 0 })); sc.add(inf);
      const tipP = new THREE.Vector3();
      return {
        labels(s, f) {
          const L = [];
          if (s > sLum + 8 && f < 0.05) L.push(['Válvula venosa', V(VALVE_X, C + 1.1, 0.4)]);
          if (s < sSkin) L.push(['Piel', V(10, 0, -3)]);
          return L;
        },
        update(dt, t, s, f) {
          // la aguja se retira al pasar la zona del flash
          api.st.needle = 1 - THREE.MathUtils.smoothstep(s, sLum + 6, sLum + 12);
          const inVein = s > sWall - 0.5;
          skin.visible = !inVein || s < sWall + 1; fib.visible = s < sHyp + 6; fat.visible = s < sLum + 4;
          for (let i = 0; i < NR; i++) {
            const c = cells[i];
            c.x += (5.5 * (1 - (c.rr / R) ** 2) + 0.4) * dt; if (c.x > 110) c.x = -20;
            c.rx += dt * 0.7;
            e.set(c.rx, c.ry, 0); q.setFromEuler(e);
            m4.compose(v.set(c.x, C + c.rr * Math.cos(c.a), c.rr * Math.sin(c.a)), q, s3.setScalar(1)); rbc.setMatrixAt(i, m4);
          }
          rbc.instanceMatrix.needsUpdate = true; rbc.visible = s > sHyp;
          inf.visible = f > 0.05;
          if (inf.visible) {
            api.rail.curve.getPointAt(1, tipP);
            for (let i = 0; i < NI; i++) {
              const p = ip[i]; p.age += dt;
              if (p.age > 2.2) { p.age = 0; p.x = tipP.x; p.y0 = tipP.y; p.rr = 0; p.a = Math.random() * Math.PI * 2; }
              p.x += (4.5 + 7 * Math.exp(-p.age * 3)) * dt; p.rr = Math.min(R - 0.15, p.rr + dt * 0.75);
              const y = THREE.MathUtils.lerp(p.y0, C, Math.min(1, p.age / 1.2)) + p.rr * Math.cos(p.a);
              m4.compose(v.set(p.x, y, p.rr * Math.sin(p.a)), q.identity(), s3.setScalar(f * Math.max(0, 1 - p.age / 2.3))); inf.setMatrixAt(i, m4);
            }
            inf.instanceMatrix.needsUpdate = true;
          }
          api.st.zoneExtra = f > 0.05 ? 'Lavado con SF: se mezcla con la sangre que pasa alrededor del catéter (hemodilución)' : '';
        },
      };
    },
  });
  J.hubColor = hubColor;
  return J;
}
