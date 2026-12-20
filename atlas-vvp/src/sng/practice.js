import * as THREE from 'three';
import { debriefHTML } from '../shared/practice-ui.js';

// "Hazlo tú": instalación de la sonda nasogástrica en el corte sagital (mm).
// El estudiante mide (NEX), posiciona la cabeza, lubrica, avanza y pide que trague.
// En la bifurcación faringe-laringe, lo que pase en ese momento decide el camino:
// tragando → esófago; sin tragar con la cabeza hacia adelante → se enrolla en la faringe;
// sin tragar con el cuello neutro o extendido → vía aérea. En el paciente no es determinista:
// tragar y flexionar reducen el riesgo, no lo eliminan. Por eso siempre se verifica.
// Verificación según NHS England / RCH 2024: pH 1–5,5 o radiografía; "whoosh" no.
const fmt = (v, d = 1) => v.toFixed(d).replace('.', ',');
const cm = v => fmt(v / 10);

export function createSngPractice({ an, ui, L, onChange }) {
  const st = an.st;
  const P = {};
  const held = new Set();
  // punto donde se separan los caminos (faringe → esófago / laringe)
  let sDiv = 0;
  { const a = new THREE.Vector3(), b = new THREE.Vector3(); for (let s = 60; s < 200; s += 0.5) { an.pointAt('eso', s, a); an.pointAt('air', s, b); if (a.distanceTo(b) > 1.5) { sDiv = s - 4; break; } } }

  function reset(keepAttempt = false) {
    Object.assign(st, { d: 0, route: 'eso', tube: 1, ext: 1, nex: 0, lube: 0, swallow: 0, xray: 0, whoosh: 0, ph: 0, angle: 90, cough: 0, secure: 0, reflux: 0, nose: 0, ptx: 0 });
    Object.assign(P, {
      measured: false, flex: false, lube: false, loc: P.loc || false, sw: -9, route: null, cough: 0, coughT: 0, gag: false, pushedCough: false, pushedCoil: false,
      atMark: false, secured: false, ph: null, xray: false, whoosh: false, confirmed: false, fed: false, never: false, done: false,
      attempt: keepAttempt ? P.attempt + 1 : 1, said: new Set(), wrong: [],
    });
    onChange?.();
  }
  const once = (k, text, kind) => { if (P.said.has(k)) return; P.said.add(k); ui.toast(text, kind); onChange?.(); };
  const nex = () => an.nexLength();
  const truth = () => an.regionAt(st.route, st.d);

  let t = 0;
  function update(dt) {
    t += dt;
    const swallowing = t - P.sw < 1.6;
    st.swallow += ((swallowing ? 1 : 0) - st.swallow) * Math.min(1, dt * 6);
    st.lube += ((P.lube && st.d < 40 ? 1 : 0) - st.lube) * Math.min(1, dt * 2);
    st.nex += ((P.measured && !P.secured ? 1 : 0) - st.nex) * Math.min(1, dt * 2);
    st.secure = P.secured ? 1 : 0;
    st.whoosh += ((P.whoosh && t - P.whooshT < 4 ? 1 : 0) - st.whoosh) * Math.min(1, dt * 4);
    st.xray += ((P.xray ? 1 : 0) - st.xray) * Math.min(1, dt * 3);

    const v = (held.has('adv') ? 14 : 0) - (held.has('back') ? 18 : 0);
    if (v && !P.secured && !P.fed) {
      if (v > 0 && st.d === 0) {
        if (!P.measured) once('noNex', 'Introdujiste sin medir: sin la marca NEX no sabes cuánto avanzar.', 'warn');
        if (!P.lube) once('noLube', 'Sin lubricar: roce y dolor en la fosa nasal. Usa agua o lubricante hidrosoluble, nunca oleoso (RCH 2024).', 'warn');
      }
      let nd = st.d + v * dt;
      // bifurcación: decide el camino en el instante en que la punta la cruza
      if (P.route == null && st.d < sDiv && nd >= sDiv) {
        P.route = swallowing ? 'eso' : P.flex ? 'coil' : 'air';
        st.route = P.route;
        if (P.route === 'eso') ui.toast('Traga justo cuando la punta llega a la faringe: la epiglotis cubre la laringe y el esófago se abre.', 'ok');
        if (P.route === 'coil') { P.gag = true; once('coil' + P.attempt, 'Sin tragar, la punta choca con la pared posterior de la faringe: náuseas y la sonda se dobla. Retira hasta la nasofaringe y avanza mientras traga.', 'warn'); }
        if (P.route === 'air') {
          P.wrong.push('air');
          if (!P.loc) { P.cough = 1; once('air' + P.attempt, 'Tos, voz ronca y desaturación: la sonda entró a la laringe. Detén el avance y retira la sonda.', 'bad'); }
        }
      }
      if (st.d >= sDiv && nd < sDiv) { P.route = null; st.route = 'eso'; P.cough = 0; P.gag = false; }
      // límites de cada camino
      const max = st.route === 'coil' ? L.coil : st.route === 'air' ? L.air - 2 : L.eso;
      if (nd > max) { nd = max; if (st.route === 'coil' && v > 0) { P.pushedCoil = true; once('coilPush', 'La sonda no progresa: se enrolla en la boca o la faringe. Empujar más solo hace más asas.', 'bad'); } }
      if (v > 0 && st.route === 'air' && !P.loc && nd > sDiv + 30) { P.pushedCough = true; once('airPush', 'Seguiste avanzando con el paciente tosiendo: la sonda va hacia el bronquio. Riesgo de neumotórax.', 'bad'); }
      st.d = Math.max(0, nd);
      if (!P.atMark && P.measured && st.d >= nex() - 2) { P.atMark = true; ui.toast(`La marca NEX (${cm(nex())} cm) llegó a la narina. Fija y confirma la posición antes de usar la sonda.`, 'info'); }
    }
    P.cough = st.route === 'air' && !P.loc && st.d > sDiv ? 1 : 0;
    st.cough = P.cough;
    // tos: el cuerpo se sacude
    an.group.position.x = P.cough ? Math.sin(t * 38) * 1.4 * (Math.sin(t * 3) > 0 ? 1 : 0.2) : 0;

    ui.set('sw', { hint: P.route == null && st.d > sDiv - 25 && st.d < sDiv && !swallowing });
    ui.set('adv', { disabled: P.secured || P.fed, hint: P.measured && P.lube && P.route == null && st.d < sDiv - 25 });
    ui.set('fix', { disabled: P.secured || st.d < 100, hint: P.atMark && !P.secured });
    ui.set('ph', { disabled: !P.secured || P.fed, hint: P.secured && P.ph == null });
    ui.set('rx', { disabled: !P.secured || P.fed || P.xray });
    ui.set('wh', { disabled: !P.secured || P.fed });
    ui.set('feed', { disabled: !P.secured || P.fed, hint: P.confirmed && !P.fed });
    hud();
  }

  let hudT = 0;
  function hud() {
    if ((hudT = (hudT + 1) % 4)) return;
    // solo lo que la enfermera percibe; la ubicación real solo la dicen el pH o la radiografía
    const sign = st.d < sDiv ? '—' : st.route === 'air' ? (P.loc ? 'sin tos ni distrés' : 'tos y desaturación') : st.route === 'coil' ? 'náuseas; la sonda se enrolla' : 'tolera';
    ui.hud('En vivo · lo que percibes', [
      ['Sonda introducida (marca en la narina)', `${cm(st.d)} cm`, ''],
      ['Marca NEX', P.measured ? `${cm(nex())} cm` : 'sin medir', P.measured ? 'ok' : ''],
      ['Paciente', sign, st.route === 'air' && !P.loc && st.d > sDiv ? 'bad' : st.route === 'coil' && st.d > sDiv ? 'warn' : ''],
      ['Cabeza', P.flex ? 'levemente hacia adelante' : 'neutra', P.flex ? 'ok' : ''],
      ['Conciencia', P.loc ? 'disminuida (sin tos)' : 'alerta', P.loc ? 'warn' : ''],
      ['pH del aspirado', P.ph == null ? '—' : fmt(P.ph), P.ph == null ? '' : P.ph <= 5.5 ? 'ok' : 'bad'],
      ['Posición confirmada', P.confirmed ? 'sí' : 'no', P.confirmed ? 'ok' : ''],
      ['Intento', String(P.attempt), ''],
    ]);
  }

  function aspirate() {
    const r = truth();
    if (r === 'estómago') return 3.5;
    if (r === 'faringe' || r === 'fosa nasal') return null; // no se obtiene aspirado
    return r === 'tráquea' || r === 'bronquio' ? 7 : 6.5;
  }
  const handlers = {
    onHold(id, on) { if (on) held.add(id); else held.delete(id); },
    onToggle(id, on) {
      if (id === 'flex') { P.flex = on; ui.toast(on ? 'Cabeza levemente hacia adelante, sin hiperextender: ayuda a cerrar la vía aérea y abrir el esófago (RCH 2024).' : 'Cuello neutro: la laringe queda más alineada con la faringe.', 'info'); onChange?.(); }
      if (id === 'loc') { P.loc = on; ui.toast(on ? 'Paciente con compromiso de conciencia: puede no toser aunque la sonda esté en la vía aérea (RCH 2024).' : 'Paciente alerta.', on ? 'warn' : 'info'); onChange?.(); }
    },
    onBtn(id) {
      if (id === 'nex') { if (st.d > 0) { once('nexLate', 'La medición se hace antes de introducir la sonda.', 'warn'); return; } P.measured = true; ui.toast(`NEX: nariz → lóbulo de la oreja → apéndice xifoides = ${cm(nex())} cm. Es solo una guía inicial (BAPEN).`, 'info'); onChange?.(); }
      if (id === 'lube') { P.lube = true; ui.toast('Punta lubricada con agua o lubricante hidrosoluble.', 'info'); onChange?.(); }
      if (id === 'sw') { P.sw = t; if (P.loc) once('swLoc', 'Con compromiso de conciencia el paciente puede no tragar a la orden: mayor riesgo de vía aérea.', 'warn'); }
      if (id === 'fix') {
        if (st.d < 100) return;
        P.secured = true; ui.toast(`Fijada sin presionar el ala nasal. Registra la marca: ${cm(st.d)} cm en la narina. Nada entra por la sonda hasta confirmar la posición.`, 'info'); onChange?.();
      }
      if (id === 'ph') {
        const v = aspirate(); P.ph = v ?? P.ph;
        if (v == null) { once('noAsp' + P.attempt, 'No se obtiene aspirado. No usar la sonda: radiografía o reposicionar según protocolo.', 'warn'); return; }
        if (v <= 5.5) { P.confirmed = true; ui.toast(`pH ${fmt(v)}: en rango 1–5,5. Excluye la vía respiratoria (NHS England). Puedes usar la sonda.`, 'ok'); }
        else ui.toast(`pH ${fmt(v)}: fuera del rango 1–5,5. No usar la sonda; se requiere radiografía (NHS England).`, 'bad');
        onChange?.();
      }
      if (id === 'rx') {
        P.xray = true; const r = truth();
        if (r === 'estómago') { P.confirmed = true; ui.toast('Radiografía: la punta está bajo el diafragma, en el estómago. Posición confirmada.', 'ok'); }
        else ui.toast(`Radiografía: la punta está en ${r}. No usar la sonda: retirarla y reinstalar.`, 'bad');
        onChange?.();
      }
      if (id === 'wh') {
        P.whoosh = true; P.whooshT = t;
        once('whoosh', 'Se escucha el "whoosh" en el epigastrio… también con la punta en el pulmón o el esófago: el sonido se transmite. NHS England prohíbe este método.', 'bad');
      }
      if (id === 'feed') {
        P.fed = true; P.done = true; const r = truth();
        if (r === 'tráquea' || r === 'bronquio') { P.never = true; ui.toast('Nutrición en el pulmón: neumonía aspirativa y riesgo de muerte. Es un "Never Event" (NHS England).', 'bad'); }
        else if (!P.confirmed) ui.toast('Usaste la sonda sin confirmar su posición. Esta vez la punta estaba en ' + r + ', pero no lo sabías.', 'bad');
        else ui.toast('Posición confirmada antes de usar la sonda: correcto.', 'ok');
        onChange?.();
      }
      if (id === 'reset') { reset(true); ui.set('flex', { on: false }); ui.toast('Nuevo intento con la sonda retirada.', 'info'); }
    },
  };
  const controls = [
    { id: 'nex', kind: 'btn', label: 'Medir NEX', icon: '⟷', key: 'm', keyLabel: 'M' },
    { id: 'flex', kind: 'toggle', label: 'Cabeza adelante', icon: '◡', key: 'k', keyLabel: 'K' },
    { id: 'lube', kind: 'btn', label: 'Lubricar', icon: '◍', key: 'g', keyLabel: 'G' },
    { kind: 'sep' },
    { id: 'back', kind: 'hold', label: 'Retirar', icon: '◀', key: 'ArrowLeft', keyLabel: '←' },
    { id: 'adv', kind: 'hold', label: 'Avanzar', icon: '▶', key: 'ArrowRight', keyLabel: '→', cls: 'main' },
    { id: 'sw', kind: 'btn', label: 'Que trague', icon: '≋', key: ' ', keyLabel: 'Espacio' },
    { id: 'fix', kind: 'btn', label: 'Fijar', icon: '▭', key: 'f', keyLabel: 'F' },
    { kind: 'sep' },
    { id: 'ph', kind: 'btn', label: 'Aspirar y medir pH', icon: '⚗', key: 'p', keyLabel: 'P' },
    { id: 'rx', kind: 'btn', label: 'Radiografía', icon: '☢', key: 'x', keyLabel: 'X' },
    { id: 'wh', kind: 'btn', label: 'Auscultar aire', icon: '◎', key: 'w', keyLabel: 'W' },
    { id: 'feed', kind: 'btn', label: 'Usar la sonda', icon: '💧', key: 'u', keyLabel: 'U' },
    { kind: 'sep' },
    { id: 'loc', kind: 'toggle', label: 'Conciencia disminuida', icon: '◐' },
    { id: 'reset', kind: 'btn', label: 'Nuevo intento', icon: '↺' },
  ];

  function panelHTML() {
    let h = `<div class="card"><div class="eyebrow">Tu turno</div><p>Instala la sonda y confirma su posición. Arriba ves solo lo que percibirías junto a la cama; el corte muestra lo que no ves.</p>
      <ol class="blist small"><li>Mide NEX, cabeza levemente adelante, lubrica.</li><li>Mantén <b>Avanzar</b> (→) y pide que <b>trague</b> (espacio) justo cuando la punta llega a la faringe.</li><li>Fija en la marca.</li><li>Confirma con pH o radiografía antes de usarla.</li></ol></div>`;
    if (P.done || P.pushedCough || P.never) {
      const r = truth();
      h += debriefHTML([
        [P.said.has('noNex') ? 'warn' : 'ok', 'Medición NEX antes de introducir', P.said.has('noNex') ? 'Es la guía inicial del largo a introducir.' : 'Es solo una guía: Taylor et al. 2020 mostró que suele quedar corta.'],
        [P.said.has('noLube') ? 'warn' : 'ok', 'Lubricante hidrosoluble', ''],
        [P.wrong.includes('air') ? 'bad' : 'ok', P.wrong.includes('air') ? 'La sonda entró a la vía aérea' : 'Deglución en el momento justo', P.wrong.includes('air') ? 'Al tragar, la epiglotis cubre la laringe. Sin tragar, la laringe queda abierta frente a la punta.' : ''],
        P.loc && P.wrong.includes('air') ? ['warn', 'Sin tos que te alertara', 'Con compromiso de conciencia, la ausencia de tos o distrés no indica que la sonda esté bien ubicada (NHS England).'] :
        [P.pushedCough || P.pushedCoil ? 'bad' : 'ok', P.pushedCough ? 'Seguiste avanzando con tos' : P.pushedCoil ? 'Empujaste una sonda enrollada' : 'Te detuviste ante la tos o la resistencia', P.pushedCough ? 'Con tos o desaturación se detiene y se retira.' : ''],
        [P.whoosh ? 'bad' : 'ok', P.whoosh ? 'Usaste el "whoosh"' : 'No usaste métodos descartados', P.whoosh ? 'NHS England: no usar auscultación, tornasol ni burbujas.' : ''],
        [P.confirmed ? 'ok' : 'bad', P.confirmed ? `Posición confirmada (${P.xray ? 'radiografía' : 'pH ' + fmt(P.ph)})` : 'Sin confirmación válida', P.confirmed ? '' : 'Primera línea: pH 1–5,5; si no se logra, radiografía.'],
        [P.never ? 'bad' : P.fed && !P.confirmed ? 'bad' : P.fed ? 'ok' : 'na', P.never ? 'Nutrición en la vía aérea (Never Event)' : 'Nada por la sonda antes de confirmar', ''],
        ['na', `Ubicación real de la punta: ${r}`, P.measured && P.atMark && r !== 'estómago' && st.d < nex() + 5 ? 'En este modelo, el largo NEX deja la punta cerca del cardias: por eso nunca basta con medir.' : ''],
      ]);
    }
    h += `<p class="small muted">Corte sagital esquemático. Divergencia faringe–laringe a ~${cm(sDiv)} cm de la narina; NEX ${cm(nex())} cm; narina–cuerpo gástrico ${cm(L.eso)} cm. En el paciente real, tragar y flexionar la cabeza reducen el riesgo de vía aérea, pero no lo eliminan. Teclado: → avanzar · ← retirar · espacio tragar · M medir · K cabeza · G lubricar · F fijar · P pH · X radiografía · W auscultar · U usar.</p>`;
    return h;
  }

  return {
    start() { reset(); ui.show(controls, handlers); },
    stop() { ui.hide(); held.clear(); an.group.position.x = 0; Object.assign(st, { cough: 0, whoosh: 0, xray: 0 }); },
    update, panelHTML, reset, get sDiv() { return sDiv; },
    focus() { an.group.updateMatrixWorld(true); const p = an.pointAt(st.route, Math.max(20, st.d)); return p.applyMatrix4(an.body.matrixWorld); },
  };
}
