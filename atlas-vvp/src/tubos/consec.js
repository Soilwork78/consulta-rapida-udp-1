// Errores preanalíticos y su consecuencia visible: mismo tubo, técnica correcta (izquierda) frente a la técnica con el error (derecha).
import * as THREE from 'three';
import { makeTube } from './tubes.js';
import { TUBES } from './data.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const ease = t => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));

// Fuente: EFLM-COLABIOCLI 2018 (ligadura ≤ 1 min, inversión inmediata, sin agitar) y OMS 2010.
export const ERRORS = {
  coag: {
    chip: 'Sin invertir', tube: 'edta', titulo: 'Tubo de EDTA que no se invirtió',
    bien: 'Invertido al sacarlo', mal: 'Sin invertir', tiempo: 'minutos después',
    que: 'El EDTA queda en el fondo y no llega a toda la sangre. Donde no llega, la sangre coagula y forma microcoágulos.',
    efecto: [['Plaquetas', '↓', 'falsamente bajas: quedan atrapadas en los coágulos'], ['Muestra', '✗', 'coagulada: el laboratorio la rechaza y hay que volver a puncionar']],
    evitar: 'Una inversión suave apenas se saca cada tubo y 4 más al terminar (5 en total, o lo que indique el fabricante).',
  },
  ligadura: {
    chip: 'Ligadura > 1 min', tube: 'gel', titulo: 'Ligadura puesta más de 1 minuto',
    bien: 'Ligadura ≤ 1 min', mal: 'Ligadura 3 min', tiempo: 'tras centrifugar',
    que: 'Con la vena comprimida, el agua y las moléculas pequeñas salen del vaso hacia el tejido. Lo que queda (células, proteínas y lo que viaja unido a ellas) se concentra.',
    efecto: [['Proteínas totales y albúmina', '↑', 'falsamente altas'], ['Calcio y colesterol', '↑', 'falsamente altos: viajan unidos a proteínas'], ['Hematocrito', '↑', 'más células por volumen']],
    evitar: 'Soltar la ligadura apenas empieza a fluir la sangre; nunca más de 1 minuto. Pedir que no abra y cierre el puño.',
  },
  hemolisis: {
    chip: 'Agitar el tubo', tube: 'gel', titulo: 'Tubo agitado con fuerza',
    bien: 'Inversión suave', mal: 'Agitado', tiempo: 'tras centrifugar',
    que: 'El movimiento brusco rompe glóbulos rojos (hemólisis). Su contenido pasa al suero y lo tiñe de rojo.',
    efecto: [['Potasio', '↑', 'falsamente alto: el glóbulo rojo tiene mucho más potasio que el plasma'], ['LDH y AST', '↑', 'falsamente altas: salen del glóbulo rojo'], ['Muestra', '⚠', 'según el grado de hemólisis, el laboratorio la informa con alerta o la rechaza']],
    evitar: 'Invertir con suavidad, sin agitar. Otras causas de hemólisis: agujas muy finas, aspirar con fuerza con jeringa o pasar la sangre a presión al tubo.',
  },
};

const BLOOD = 0x7a0f1c, RBC = 0x5a0a14;

// Capas del tubo: mezcla homogénea → separada (glóbulos rojos abajo, capa leucocitaria, gel, suero/plasma arriba).
function layered(tube, { gel = false }) {
  const r = 0.59, g = tube.group, H = tube.markY, y0 = 0.06;
  const mk = (c, o = {}) => new THREE.Mesh(new THREE.CylinderGeometry(r, r, 1, 32), new THREE.MeshPhysicalMaterial({ color: c, roughness: 0.25, clearcoat: 0.4, ...o }));
  const mix = mk(BLOOD, { transparent: true }), rbc = mk(RBC), buffy = mk(0xf1ede4, { roughness: 0.6 }), gelM = mk(0xf4efc8, { transmission: 0.4, transparent: true, opacity: 0.92 });
  const plasmaMat = new THREE.MeshPhysicalMaterial({ color: 0xf2c94c, roughness: 0.15, clearcoat: 0.6, transparent: true, opacity: 0.88 });
  const plasma = new THREE.Mesh(new THREE.CylinderGeometry(r, r, 1, 32), plasmaMat);
  for (const m of [mix, rbc, buffy, gelM, plasma]) g.add(m);
  gelM.visible = gel;
  const clots = new THREE.Group(); g.add(clots);
  const clotM = new THREE.MeshPhysicalMaterial({ color: 0x2a0408, roughness: 0.75, clearcoat: 0.2 });
  for (let i = 0; i < 9; i++) {
    const c = new THREE.Mesh(new THREE.IcosahedronGeometry(0.2 + (i % 3) * 0.07, 1), clotM);
    const a = Math.PI / 2 + (i - 4) * 0.28, rr = 0.42;
    c.position.set(Math.cos(a) * rr, y0 + 0.5 + i * (H - 1) / 9, Math.sin(a) * rr);
    c.scale.set(1.3, 0.7 + (i % 3) * 0.3, 1); c.rotation.set(i, i * 2, i * 3);
    clots.add(c);
  }
  const fib = new THREE.Mesh(new THREE.TorusKnotGeometry(0.28, 0.025, 120, 6, 2, 5), new THREE.MeshStandardMaterial({ color: 0xc9a9a9, roughness: 0.8 }));
  fib.position.y = H * 0.55; fib.scale.y = 2.4; clots.add(fib);
  function set({ sep = 0, hct = 0.42, plasmaColor = 0xf2c94c, clot = 0 }) {
    const s = ease(clamp(sep));
    mix.visible = s < 0.999; mix.material.opacity = 1; mix.scale.y = H; mix.position.y = y0 + H / 2;
    mix.material.opacity = (1 - s) * (clot > 0 ? 1 - 0.45 * clamp(clot) : 1); mix.material.depthWrite = clot <= 0 && s === 0;
    const hR = H * hct, hB = 0.08, hG = gel ? 0.45 : 0;
    rbc.visible = buffy.visible = plasma.visible = s > 0.001;
    rbc.scale.y = hR; rbc.position.y = y0 + hR / 2;
    buffy.scale.y = hB; buffy.position.y = y0 + hR + hB / 2;
    gelM.scale.y = Math.max(0.001, hG); gelM.position.y = y0 + hR + hB + hG / 2; gelM.visible = gel && s > 0.001;
    const hP = Math.max(0.001, H - hR - hB - hG);
    plasma.scale.y = hP; plasma.position.y = y0 + hR + hB + hG + hP / 2;
    plasmaMat.color.set(plasmaColor);
    clots.visible = clot > 0.01;
    clots.children.forEach((c, i) => c.scale.setScalar(0.001 + clamp(clot * 1.4 - i * 0.04)));
  }
  return { set };
}

export function createConsequenceScene() {
  const group = new THREE.Group();
  const shelf = new THREE.Mesh(new THREE.BoxGeometry(16, 0.5, 6), new THREE.MeshStandardMaterial({ color: 0x1f2a3a, roughness: 0.8 }));
  shelf.position.y = -0.25; shelf.receiveShadow = true; group.add(shelf);
  const sides = [-3.2, 3.2].map((x, i) => {
    const pivot = new THREE.Group(); pivot.position.x = x; group.add(pivot);
    const plate = new THREE.Mesh(new THREE.CircleGeometry(2.3, 48), new THREE.MeshBasicMaterial({ color: i ? 0x5a1f2a : 0x174a3c, transparent: true, opacity: 0.55 }));
    plate.rotation.x = -Math.PI / 2; plate.position.y = 0.01; pivot.add(plate);
    return { pivot, tube: null, lay: null };
  });
  const st = { err: 'coag', t: 0 };
  function build() {
    const E = ERRORS[st.err], T = TUBES.find(t => t.id === E.tube);
    sides.forEach(s => {
      if (s.tube) s.pivot.remove(s.tube.group);
      s.tube = makeTube(T); s.tube.setBlood(0); s.pivot.add(s.tube.group);
      s.tube.group.children.forEach(c => { if (c.material?.map) c.visible = false; }); // sin etiqueta: se ve todo el contenido
      s.lay = layered(s.tube, { gel: !!T.gel });
    });
    st.t = 0;
  }
  function setError(e) { if (ERRORS[e]) { st.err = e; build(); } }
  // 0–1,2 s llenos y mezclados; 1,2–3 s "centrífuga" o tiempo; 3–6 s separación; 6–9 s resultado
  function update(dt) {
    st.t = (st.t + dt) % 15; // resultado visible de 6 a 15 s
    const t = st.t, E = st.err;
    sides.forEach((s, i) => {
      const bad = i === 1;
      if (E === 'coag') {
        s.pivot.rotation.y = 0;
        s.lay.set({ sep: 0, clot: bad ? clamp((t - 1.5) / 4) : 0 });
        // el tubo correcto se invierte una vez al inicio
        s.tube.group.rotation.z = !bad && t > 0.3 && t < 1.3 ? Math.sin((t - 0.3) * Math.PI) * Math.PI : 0;
        s.tube.group.position.y = !bad && t > 0.3 && t < 1.3 ? Math.sin((t - 0.3) * Math.PI) * s.tube.L * 0.5 : 0;
      } else {
        const spin = t > 1.2 && t < 3 ? (t - 1.2) / 1.8 : 0;
        s.pivot.rotation.y += spin ? dt * 18 * Math.sin(spin * Math.PI) : 0;
        if (!spin) s.pivot.rotation.y *= 0.9;
        const sep = clamp((t - 2.2) / 2.5);
        const hemo = E === 'hemolisis' && bad;
        const conc = E === 'ligadura' && bad;
        s.lay.set({ sep, hct: conc ? 0.47 : 0.42, plasmaColor: hemo ? new THREE.Color(0xf2c94c).lerp(new THREE.Color(0xc0182c), clamp((t - 3) / 2.5) * 0.85).getHex() : conc ? 0xe9b636 : 0xf2c94c });
        if (E === 'hemolisis' && bad) s.tube.group.rotation.z = t < 1.2 ? Math.sin(t * 24) * 0.5 * (1 - t / 1.2) : 0;
        else s.tube.group.rotation.z = 0;
        s.tube.group.position.y = 0;
      }
    });
  }
  function labels() {
    const E = ERRORS[st.err];
    group.updateMatrixWorld(true);
    const L = [];
    sides.forEach((s, i) => {
      const top = s.pivot.localToWorld(V(0, s.tube.L + 1.1, 0));
      L.push([(i ? '✗ ' : '✓ ') + (i ? E.mal : E.bien), top, i ? 'warn' : 'ok']);
    });
    const t = st.t;
    if (st.err === 'coag' && t > 4) L.push(['Microcoágulos', sides[1].pivot.localToWorld(V(1.5, sides[1].tube.markY * 0.5, 0)), 'warn']);
    if (st.err === 'hemolisis' && t > 5) L.push(['Suero rojo: hemólisis', sides[1].pivot.localToWorld(V(1.4, sides[1].tube.markY * 0.85, 0)), 'warn']);
    if (st.err === 'ligadura' && t > 5) L.push(['Más células, menos plasma (ilustrativo)', sides[1].pivot.localToWorld(V(1.4, sides[1].tube.markY * 0.45, 0)), 'warn']);
    if (st.err !== 'coag' && t > 1.2 && t < 3) L.push(['Centrifugando', V(0, 9.5, 0)]);
    return L;
  }
  build();
  return { group, st, setError, update, labels };
}
