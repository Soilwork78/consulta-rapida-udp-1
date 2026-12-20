import * as THREE from 'three';
import { createJourney, chamber } from '../shared/fpv.js';
import { frMM } from './data.js';

// Viaje por la uretra hasta la vejiga, en la punta de la sonda. Coordenadas del corte
// sagital de la escena de instalación (mm): +x caudal, +y anterior.
const V = (x, y, z = 0) => new THREE.Vector3(x, y, z);
const MALE = [[64, 166], [64, 150], [64, 110], [64, 70], [64, 40], [64, 26], [60, 13], [52, 7], [42, 6], [30, 9], [22, 14], [16, 20], [10, 28]];
const FEMALE = [[46, 39], [34, 35], [22, 31], [10, 28]];
const BLAD = V(-15, 46, 0), BR = 30;
const INTO = [V(2, 34), V(-8, 41), V(-20, 49), V(-27, 53)]; // dentro de la vejiga: la sonda se avanza más allá del cuello

const C = {
  ureth: [0.94, 0.56, 0.6], prost: [0.92, 0.46, 0.5], memb: [0.9, 0.5, 0.56], fossa: [0.95, 0.62, 0.64],
  blad: [0.96, 0.78, 0.7], trig: [0.9, 0.5, 0.5],
};
const len = pts => { let L = 0; for (let i = 1; i < pts.length; i++) L += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]); return L; };

export function foleyJourney({ sex, fr, color, silicone }) {
  const P = sex === 'm' ? MALE : FEMALE;
  const wallPts = P.map(([x, y]) => V(x, y)).concat([V(6, 31)]); // entra 4 mm a la vejiga para sellar la unión
  const Lu = new THREE.CatmullRomCurve3(P.map(([x, y]) => V(x, y)), false, 'centripetal').getLength();
  const segs = sex === 'm' ? [
    { s0: -5, s1: 5, r: 2.4, kind: 'sphincter', color: C.fossa },
    { s0: 5, s1: 16, r: 3.9, kind: 'urethra', color: C.fossa },
    { s0: 16, s1: Lu - 66, r: 3.0, kind: 'urethra', color: C.ureth },
    { s0: Lu - 66, s1: Lu - 46, r: 4.2, kind: 'urethra', color: C.ureth },
    { s0: Lu - 46, s1: Lu - 31, r: 3.6, kind: 'sphincter', color: C.memb },
    { s0: Lu - 31, s1: Lu - 2, r: 4.3, kind: 'prostate', color: C.prost },
    { s0: Lu - 2, s1: Lu + 20, r: 5.2, kind: 'plain', color: C.trig },
  ] : [
    { s0: -5, s1: 4, r: 2.6, kind: 'sphincter', color: C.fossa },
    { s0: 4, s1: Lu - 2, r: 3.0, kind: 'urethra', color: C.ureth },
    { s0: Lu - 2, s1: Lu + 20, r: 5.0, kind: 'plain', color: C.trig },
  ];
  const zones = sex === 'm' ? [
    { s0: -60, s1: 5, name: 'Meato uretral externo', sub: 'La parte más estrecha de la uretra masculina: por eso se elige el calibre más pequeño que drene bien.', fog: [0x1a0a0e, 0.012], map: '#f59e0b' },
    { s0: 5, s1: 16, name: 'Fosa navicular', sub: 'Dilatación de la uretra dentro del glande.', fog: [0x2a0f14, 0.03], map: '#fb7185' },
    { s0: 16, s1: Lu - 66, name: 'Uretra esponjosa (peneana)', sub: 'Rodeada por el cuerpo esponjoso. El gel lubricante y anestésico se reparte por aquí antes de avanzar.', fog: [0x2a0f14, 0.03], map: '#fb7185' },
    { s0: Lu - 66, s1: Lu - 46, name: 'Uretra bulbar', sub: 'Se curva hacia arriba. Sostener el pene perpendicular al cuerpo rectifica la curva peno-escrotal y facilita el paso.', fog: [0x2a0f14, 0.03], map: '#f472b6' },
    { s0: Lu - 46, s1: Lu - 31, name: 'Esfínter uretral externo (uretra membranosa)', sub: 'Zona de resistencia: no forzar. Pedir al paciente que tosa o puje suavemente ayuda a que el esfínter se relaje.', fog: [0x2a0f14, 0.03], alert: true, map: '#ef4444' },
    { s0: Lu - 31, s1: Lu, name: 'Uretra prostática', sub: 'Atraviesa la próstata; con hiperplasia prostática puede estrecharse. El relieve de la pared posterior es el veru montanum.', fog: [0x2a0f14, 0.03], map: '#a855f7' },
    { s0: Lu, s1: 1e9, name: 'Vejiga', sub: 'Sale orina por la sonda. Se avanza 2–5 cm más (RCN 2025; BD/Bard indica hasta la bifurcación) para que el balón quede en la vejiga y no en la uretra.', fog: [0x3a2c0e, 0.012], map: '#eab308' },
  ] : [
    { s0: -60, s1: 4, name: 'Meato uretral externo', sub: 'Entre el clítoris y el introito vaginal. Separar los labios menores para verlo antes de introducir la sonda.', fog: [0x1a0a0e, 0.012], map: '#f59e0b' },
    { s0: 4, s1: Lu, name: 'Uretra femenina (~4 cm)', sub: 'Corta y casi recta: se avanza 5–6 cm hasta que sale orina.', fog: [0x2a0f14, 0.03], map: '#fb7185' },
    { s0: Lu, s1: 1e9, name: 'Vejiga', sub: 'Sale orina por la sonda. Se avanza 2–5 cm más (RCN 2025) antes de inflar el balón.', fog: [0x3a2c0e, 0.012], map: '#eab308' },
  ];
  // riel: entra desde fuera del meato y termina dentro de la vejiga
  const m0 = V(P[0][0], P[0][1]), m1 = V(P[1][0], P[1][1]);
  const outDir = m0.clone().sub(m1).normalize();
  const rail = [m0.clone().addScaledVector(outDir, 60), m0.clone().addScaledVector(outDir, 30), ...P.map(([x, y]) => V(x, y)), ...INTO];
  const lead = 60; // mm fuera del meato
  zones.forEach(z => { z.s0 += lead; z.s1 += lead; });
  segs.forEach(g => { g.s0 += 0; });
  const r = frMM(fr) / 2;
  const neck = V(10, 28, 0), toNeck = neck.clone().sub(BLAD).normalize();
  const J = createJourney({
    rail, zones, light: 8, speed: 16,
    walls: [{ pts: wallPts, segs, opt: { density: 2, vScale: 18 } }],
    device: { r, color, clear: silicone, back: 90, camBack: r * 1.4, camLift: r * 1.35, lookAhead: 22, eye: true },
    finale: { length: 90, pos: BLAD.clone().addScaledVector(toNeck, -17).add(V(0, 0, 17)).toArray(), look: BLAD.clone().addScaledVector(toNeck, 13).toArray(), up: [0, 1, 0] },
    map: { plane: 'xy' },
    extras(api) {
      const bl = chamber(api.uniforms, {
        R: BR, color: C.blad, trab: 1,
        tint: (d, c) => { const k = THREE.MathUtils.smoothstep(d.dot(toNeck), 0.72, 0.95); c.lerp(new THREE.Color(...C.trig), k); },
      });
      bl.position.copy(BLAD); api.scene.add(bl);
      // orificios ureterales (vértices superiores del trígono)
      const orif = new THREE.MeshBasicMaterial({ color: 0x2a0508 });
      for (const sgn of [1, -1]) {
        const d = toNeck.clone().applyAxisAngle(new THREE.Vector3(0, 0, 1), 0.42).applyAxisAngle(new THREE.Vector3(0, 1, 0), sgn * 0.42).normalize();
        const o = new THREE.Mesh(new THREE.CircleGeometry(1, 20), orif); o.scale.set(1.6, 0.6, 1);
        o.position.copy(BLAD).addScaledVector(d, BR - 0.6); o.lookAt(BLAD); api.scene.add(o);
      }
      // balón (10 mL de agua estéril) y orina en el lumen
      const Rb = Math.cbrt(3 * 10000 / (4 * Math.PI));
      const bm = new THREE.MeshPhysicalMaterial({ color: silicone ? 0xf6f8fb : color, roughness: 0.15, transmission: 0.55, thickness: 2, transparent: true, opacity: 0.9, clearcoat: 1 });
      const balloon = new THREE.Mesh(new THREE.SphereGeometry(1, 40, 28), bm); api.scene.add(balloon);
      const ballAt = s => api.rail.curve.getPointAt(Math.min(1, Math.max(0, s) / api.rail.L));
      const trig = BLAD.clone().addScaledVector(toNeck, BR - 2).add(V(-2, -6, 0));
      return {
        labels(s, f) {
          if (f < 0.05) return [];
          const L = [['Cuello vesical', neck.clone().add(V(-1, -2, 0))], ['Trígono', trig]];
          if (f > 0.25) L.push(['Balón: 10 mL de agua estéril', balloon.position.clone().add(V(0, 9, 6))]);
          return L;
        },
        update(dt, t, s, f) {
          const inflate = THREE.MathUtils.smoothstep(f, 0.25, 0.7), seat = THREE.MathUtils.smoothstep(f, 0.78, 1);
          const sb = Math.min(s, api.rail.L) - 16 - seat * 11.5;
          balloon.position.copy(ballAt(sb));
          const rr = r + (Rb - r) * inflate;
          balloon.scale.set(rr, rr * (1 - 0.18 * seat), rr);
          balloon.visible = s > lead && inflate > 0.001;
          api.devG.position.copy(api.T).multiplyScalar(-seat * 11.5);
          api.head.intensity = s > lead + Lu ? 14 : 8;
          if (f > 0) { api.camera.up.set(0, 1, 0); }
          api.st.zoneExtra = f > 0.2 ? (f < 0.75 ? 'Inflando el balón con 10 mL de agua estéril' : 'Tracción suave: el balón se apoya en el cuello vesical') : '';
        },
      };
    },
  });
  J.Lu = Lu; J.lead = lead;
  return J;
}
