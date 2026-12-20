import * as THREE from 'three';
import { createJourney, chamber, crossing, wetMaterial } from '../shared/fpv.js';
import { frMM } from './data.js';

// Viaje desde la narina: esófago → estómago (ruta correcta) o laringe → tráquea → bronquio (desvío).
// Corte sagital esquemático (mm): +x anterior, +y craneal, z lateral.
const V = (x, y, z = 0) => new THREE.Vector3(x, y, z);
const PHAR = [[100, 0], [75, 0.5], [50, 0], [28, -2], [12, -5], [0, -14], [-6, -30], [-8, -50], [-8, -70], [-5, -88]];
const ESO = [[-12.5, -88.6], [-12.5, -96], [-12.5, -112], [-12, -140], [-15, -220], [-14, -290], [-9, -345], [-3, -368], [6, -380], [14, -388], [18, -392]];
const AIR = [[2.5, -88.6], [4, -94], [7, -100], [10, -105], [13, -112], [17, -130], [20, -160], [22, -200], [22, -238], [19, -258], [14, -280], [8, -305], [2, -330]];
const STOM = V(40, -432), SR = 48;

const COL = {
  nasal: [0.86, 0.4, 0.44], naso: [0.86, 0.5, 0.52], oro: [0.9, 0.56, 0.56], eso: [0.94, 0.74, 0.72], les: [0.9, 0.58, 0.55],
  stom: [0.88, 0.44, 0.34], lar: [0.92, 0.7, 0.68], cords: [0.98, 0.93, 0.88], trach: [0.93, 0.76, 0.76],
};
const toV = a => a.map(([x, y]) => V(x, y));
const railOf = pts => { const curve = new THREE.CatmullRomCurve3(pts, false, 'centripetal'); return { curve, L: curve.getLength() }; };

function flatWet(geo, color, uniforms) {
  const n = geo.attributes.position.count;
  const c = new Float32Array(n * 3); for (let i = 0; i < n; i++) c.set(color, i * 3);
  geo.setAttribute('color', new THREE.BufferAttribute(c, 3));
  geo.setAttribute('aS', new THREE.BufferAttribute(new Float32Array(n), 1));
  geo.setAttribute('aK', new THREE.BufferAttribute(new Float32Array(n), 1));
  return new THREE.Mesh(geo, wetMaterial(uniforms, { side: THREE.DoubleSide }));
}

export function sngJourney({ route = 'eso', fr = 16, color = 0xf3f6f8, clear = true }) {
  // --- faringe (común)
  const phR = railOf(toV(PHAR));
  const sCho = crossing(phR, p => p.x - 12), sNP = crossing(phR, p => p.y + 40), sOro = crossing(phR, p => p.y + 70);
  const pharSegs = [
    { s0: -5, s1: sCho, r: 6.5, kind: 'turbinate', color: COL.nasal },
    { s0: sCho, s1: sNP, r: 11, kind: 'plain', color: COL.naso },
    { s0: sNP, s1: sOro, r: 12.5, kind: 'plain', color: COL.oro },
    { s0: sOro, s1: phR.L + 5, r: 14.2, kind: 'plain', color: COL.oro },
  ];
  // --- ramas
  const esoPts = toV(ESO), airPts = toV(AIR);
  const eR = railOf(esoPts), aR = railOf(airPts);
  const eU = crossing(eR, p => p.y + 112), eL = crossing(eR, p => p.y + 358);
  const esoSegs = [
    { s0: -5, s1: eU, r: 5.6, kind: 'sphincter', color: COL.eso },
    { s0: eU, s1: eL, r: 8, kind: 'folds', color: COL.eso, peristalsis: 1 },
    { s0: eL, s1: eR.L - 4, r: 7, kind: 'sphincter', color: COL.les },
    { s0: eR.L - 4, s1: eR.L + 5, r: 9, kind: 'plain', color: COL.stom },
  ];
  const aC0 = crossing(aR, p => p.y + 99), aC1 = crossing(aR, p => p.y + 110), aCar = crossing(aR, p => p.y + 238);
  const airSegs = [
    { s0: -5, s1: aC0, r: 5.6, kind: 'plain', color: COL.lar },
    { s0: aC0, s1: aC1, r: 6.6, kind: 'cords', color: COL.cords },
    { s0: aC1, s1: aCar, r: 8, kind: 'rings', color: COL.trach },
    { s0: aCar, s1: aR.L + 5, r: 6.2, kind: 'rings', color: COL.trach },
  ];
  // --- riel de la cámara
  const lead = [V(135, 1), V(118, 0.6)];
  const branch = route === 'eso' ? esoPts : airPts;
  const tail = route === 'eso' ? [V(24, -399), V(31, -410), V(36, -419)] : [];
  const rail = [...lead, ...toV(PHAR).slice(0, -1), V(-6, -80), ...branch.slice(1), ...tail];
  const r = railOf(rail);
  const cut = (fn) => crossing(r, fn);
  const sN = cut(p => p.x - 100), sC = cut(p => p.x - 12), s40 = cut(p => p.y + 40), s72 = cut(p => p.y + 72), s92 = cut(p => p.y + 92);
  let zones;
  if (route === 'eso') {
    const s112 = cut(p => p.y + 112), s358 = cut(p => p.y + 358), sSt = cut(p => p.distanceTo(STOM) - (SR - 3));
    zones = [
      { s0: -1, s1: sN, name: 'Narina', sub: 'La sonda, lubricada, se introduce horizontal: por el piso de la fosa nasal, paralela al paladar y hacia la oreja; no hacia arriba.', fog: [0x0d0709, 0.008], map: '#f59e0b' },
      { s0: sN, s1: sC, name: 'Fosa nasal', sub: 'Los cornetes ocupan la pared lateral y la mucosa está muy irrigada: por eso se avanza sin forzar, para no causar epistaxis.', fog: [0x22090c, 0.018], map: '#fb7185' },
      { s0: sC, s1: s40, name: 'Nasofaringe', sub: 'El trayecto gira hacia abajo. Puede sentirse un leve tope: girar la sonda suavemente, nunca forzar.', fog: [0x22090c, 0.016], map: '#f472b6' },
      { s0: s40, s1: s72, name: 'Orofaringe', sub: 'Aquí se pide al paciente que trague (sorbos de agua si puede tragar con seguridad). Flexionar el cuello, mentón al pecho, ayuda a cerrar la vía aérea.', fog: [0x22090c, 0.014], map: '#f472b6' },
      { s0: s72, s1: s92, name: 'Hipofaringe: la bifurcación', sub: 'Adelante está la laringe (vía aérea) y atrás el esófago. Al tragar, la epiglotis cubre la laringe y el esfínter esofágico superior se abre.', fog: [0x22090c, 0.012], alert: true, map: '#ef4444' },
      { s0: s92, s1: s112, name: 'Esfínter esofágico superior', sub: 'Músculo cricofaríngeo: cerrado en reposo, se abre al tragar.', fog: [0x2a0d10, 0.02], map: '#a855f7' },
      { s0: s112, s1: s358, name: 'Esófago', sub: 'Tubo muscular colapsado de unos 25 cm con pliegues longitudinales. Las ondas peristálticas, al tragar, ayudan a que la sonda avance.', fog: [0x2a0d10, 0.02], map: '#22d3ee' },
      { s0: s358, s1: sSt, name: 'Unión esofagogástrica (cardias)', sub: 'Atraviesa el diafragma. Si la punta queda aquí o en el esófago, el aspirado suele tener pH > 5,5 y aumenta el riesgo de aspiración.', fog: [0x2a0d10, 0.02], map: '#a855f7' },
      { s0: sSt, s1: 1e9, name: 'Estómago', sub: 'Pliegues gástricos y contenido ácido. Un aspirado con pH entre 1 y 5,5 confirma la posición gástrica (NHS); si no se obtiene, radiografía.', fog: [0x2c120a, 0.009], map: '#22c55e' },
    ];
  } else {
    const s100 = cut(p => p.y + 99), s110 = cut(p => p.y + 110), s238 = cut(p => p.y + 238);
    zones = [
      { s0: -1, s1: sN, name: 'Narina', sub: 'Ruta de error: la punta tomará la vía aérea.', fog: [0x0d0709, 0.008], map: '#f59e0b' },
      { s0: sN, s1: sC, name: 'Fosa nasal', sub: 'Cornetes en la pared lateral, mucosa muy irrigada.', fog: [0x22090c, 0.018], map: '#fb7185' },
      { s0: sC, s1: s40, name: 'Nasofaringe', sub: 'El trayecto gira hacia abajo.', fog: [0x22090c, 0.016], map: '#f472b6' },
      { s0: s40, s1: s72, name: 'Orofaringe', sub: 'Sin tragar y sin flexionar el cuello, la laringe queda abierta frente a la punta.', fog: [0x22090c, 0.014], map: '#f472b6' },
      { s0: s72, s1: s92, name: 'Hipofaringe: la bifurcación', sub: 'La punta va hacia adelante, a la laringe, en vez de ir hacia atrás, al esófago.', fog: [0x22090c, 0.012], alert: true, map: '#ef4444' },
      { s0: s92, s1: s100, name: 'Laringe', sub: 'La punta entró a la vía aérea. La tos o la dificultad respiratoria pueden no aparecer en pacientes sedados o con la deglución alterada: no descartan la mala posición.', fog: [0x220b0e, 0.014], alert: true, map: '#ef4444' },
      { s0: s100, s1: s110, name: 'Cuerdas vocales', sub: 'La sonda las mantiene separadas: puede haber disfonía.', fog: [0x220b0e, 0.014], alert: true, map: '#ef4444' },
      { s0: s110, s1: s238, name: 'Tráquea', sub: 'Anillos de cartílago en C; la pared posterior, sin cartílago, limita con el esófago.', fog: [0x1c0c0e, 0.012], alert: true, map: '#ef4444' },
      { s0: s238, s1: 1e9, name: 'Bronquio principal derecho', sub: 'Más corto, ancho y vertical que el izquierdo: por eso las sondas mal ubicadas suelen ir a la derecha. Alimentar por aquí causa neumonía por aspiración; una punta rígida puede perforar la pleura (neumotórax).', fog: [0x1c0c0e, 0.012], alert: true, map: '#ef4444' },
    ];
  }
  const J = createJourney({
    rail, zones, light: 10, speed: 30, peristalsis: route === 'eso',
    walls: [
      { pts: toV(PHAR), segs: pharSegs, opt: { density: 1.2, vScale: 30 } },
      { pts: route === 'eso' ? esoPts : esoPts.slice(0, 4), segs: esoSegs, opt: { density: 1.2, vScale: 30 } },
      { pts: airPts, segs: airSegs, opt: { density: 1.6, vScale: 30 } },
    ],
    device: { r: frMM(fr) / 2, color, clear, back: 160, camBack: frMM(fr) * 0.7, camLift: frMM(fr) * 0.7, lookAhead: 30, eye: true },
    finale: route === 'eso' ? { length: 60, pos: STOM.clone().add(V(-6, 18, 26)).toArray(), look: V(32, -418).toArray(), up: [0, 1, 0] } : null,
    map: { plane: 'xy' },
    extras(api) {
      const U = api.uniforms;
      // tabique con los dos orificios: laringe (adelante) y esófago (atrás)
      const sh = new THREE.Shape(); sh.absarc(0, 0, 14.6, 0, Math.PI * 2);
      const hole = (x, rr) => { const h = new THREE.Path(); h.absarc(x, 0, rr, 0, Math.PI * 2, true); return h; };
      sh.holes.push(hole(-7.5, 5.3), hole(7.5, 5.3));
      const disc = flatWet(new THREE.ShapeGeometry(sh, 48).rotateX(-Math.PI / 2), COL.oro, U);
      disc.position.set(-5, -88.2, 0); api.scene.add(disc);
      // epiglotis: se inclina hacia atrás al tragar y cubre la laringe
      const epiG = new THREE.CylinderGeometry(7, 7, 11, 24, 4, true, -0.8, 1.6).translate(0, 5.5, 0).rotateY(-Math.PI / 2);
      const epi = flatWet(epiG, [0.96, 0.82, 0.72], U);
      const pivot = new THREE.Group(); pivot.position.set(8.5, -88.2, 0); pivot.add(epi); epi.position.set(7, 0, 0); api.scene.add(pivot);
      // estómago y contenido
      let fluid = null;
      if (route === 'eso') {
        const st = chamber(U, { R: SR, color: COL.stom, rugae: 1 }); st.position.copy(STOM); api.scene.add(st);
        fluid = new THREE.Mesh(new THREE.CircleGeometry(SR * 0.82, 64).rotateX(-Math.PI / 2), new THREE.MeshPhysicalMaterial({ color: 0xc8b450, roughness: 0.05, transmission: 0.3, transparent: true, opacity: 0.8, clearcoat: 1 }));
        fluid.position.copy(STOM).add(V(0, -SR * 0.56, 0)); api.scene.add(fluid);
      } else {
        // carina: cresta entre los dos bronquios
        const car = flatWet(new THREE.SphereGeometry(4, 24, 16).scale(1.6, 0.6, 1), COL.trach, U); car.position.set(23, -241, -3); api.scene.add(car);
      }
      const sBranch = crossing(railOf(rail), p => p.y + 80);
      const sStom = crossing(railOf(rail), p => p.distanceTo(STOM) - (SR - 3));
      return {
        labels(s) {
          if (s > sBranch - 70 && s < sBranch + 4) return [['Esófago (atrás)', V(-12.5, -89, 0)], ['Laringe (adelante)', V(2.5, -89, 0)], ['Epiglotis', V(10, -79, 0)]];
          if (route === 'air' && s > crossing(railOf(rail), p => p.y + 215)) return [['Carina', V(22, -243, 0)]];
          return [];
        },
        update(dt, t, s, f) {
          const near = THREE.MathUtils.smoothstep(s, sBranch - 40, sBranch - 5) * (1 - THREE.MathUtils.smoothstep(s, sBranch + 25, sBranch + 60));
          pivot.rotation.z = (route === 'eso' ? near : 0) * 1.05 + 0.15;
          if (fluid) fluid.position.y = STOM.y - SR * 0.56 + Math.sin(t * 1.3) * 0.4;
          api.head.intensity = route === 'eso' && s > sStom ? 34 : 10;
          api.st.zoneExtra = route === 'eso' && near > 0.3 && s < sBranch + 40 ? 'El paciente traga: la epiglotis baja y cubre la laringe' : '';
        },
      };
    },
  });
  return J;
}
