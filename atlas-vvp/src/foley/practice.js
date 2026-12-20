import * as THREE from 'three';
import { debriefHTML } from '../shared/practice-ui.js';

// "Hazlo tú": instalación de la sonda Foley sobre el corte sagital (mm).
// El estudiante limpia, instila el gel y espera, avanza la sonda, decide cuándo inflar,
// retrae hasta el cuello vesical y fija. La escena responde con la geometría del corte:
// los ojos están 9 mm detrás de la punta y el centro del balón, 28 mm.
// Criterios: RCN 2025 (Catheter care) y guías de inflado de fabricantes.
const fmt = (v, d = 1) => v.toFixed(d).replace('.', ',');
const EYE = 9, BAL = 28;

export function createFoleyPractice({ ins, ui, onChange }) {
  const st = ins.st;
  const blood = new THREE.Mesh(new THREE.SphereGeometry(1, 24, 16), new THREE.MeshPhysicalMaterial({ color: 0x9f1239, roughness: 0.4, transparent: true, opacity: 0.75, depthWrite: false }));
  blood.visible = false; ins.group.add(blood);
  const P = {};
  const held = new Set();
  let Z = null; // zonas de la uretra (s en mm desde el meato)

  function zones() {
    const L = ins.Lint;
    if (st.sex === 'f') return { sex: 'f', L, list: [[0, 4, 'meato'], [4, L, 'uretra'], [L, 1e9, 'vejiga']], sph: null };
    // s del camino más cercano a puntos anatómicos del corte (ver PATHS en scenes.js)
    const sAt = (x, y) => { let best = 0, bd = 1e9; for (let s = 0; s <= L; s += 0.5) { const p = ins.at(s); const d = (p.x - x) ** 2 + (p.y - y) ** 2; if (d < bd) { bd = d; best = s; } } return best; };
    const bulb = sAt(64, 40), memb0 = sAt(42, 6), memb1 = sAt(28, 10);
    return { sex: 'm', L, list: [[0, 6, 'meato y fosa navicular'], [6, bulb, 'uretra peneana'], [bulb, memb0, 'uretra bulbar'], [memb0, memb1, 'esfínter externo (membranosa)'], [memb1, L, 'uretra prostática'], [L, 1e9, 'vejiga']], sph: [memb0 - 2, memb1] };
  }
  const zoneOf = s => s < 0 ? 'fuera del meato' : (Z.list.find(([a, b]) => s >= a && s < b) || [0, 0, 'vejiga'])[2];

  function reset(keepAttempt = false) {
    Z = zones();
    Object.assign(st, { d: -14, inflate: 0, lube: 0, clean: 0, secure: 0, routes: 0, blad: 1, noUrine: 0, squash: 0 });
    Object.assign(P, {
      clean: false, gel: 0, gelT: 0, advanced: false, urineAt: null, maxD: -14, sphT: 0, cough: -9, forced: false,
      inflT: 0, inflAt: null, inflZone: null, deflated: false, seated: false, pulledHard: false, secured: false, done: false,
      attempt: keepAttempt ? P.attempt + 1 : 1, said: new Set(),
    });
    blood.visible = false; blood.scale.setScalar(0.001);
    onChange?.();
  }
  const once = (k, text, kind) => { if (P.said.has(k)) return; P.said.add(k); ui.toast(text, kind); onChange?.(); };
  const seatD = () => Z.L + ins.Rb + 27; // balón apoyado en el cuello vesical
  const balPos = () => st.d - BAL; // centro del balón (s)

  let t = 0;
  function update(dt) {
    t += dt;
    if (Z.sex !== st.sex || Math.abs(Z.L - ins.Lint) > 0.5) { ui.hide(); held.clear(); reset(); ui.show(controls(), handlers); }
    if (P.gel === 1) { P.gelT += dt; if (P.gelT > 4) { P.gel = 2; ui.toast('El gel ya actúa. En la realidad se esperan 3–5 minutos, según el fabricante (aquí acelerado).', 'ok'); onChange?.(); } }
    st.clean += ((P.clean ? 1 : 0) - st.clean) * Math.min(1, dt * 2);
    st.lube += ((P.gel ? 1 : 0) - st.lube) * Math.min(1, dt * 1.5);
    st.secure += ((P.secured ? 1 : 0) - st.secure) * Math.min(1, dt * 2);
    // inflado: se anima en ~2,5 s; en la uretra no cabe y se deforma
    const tgt = P.inflAt == null || P.deflated ? 0 : P.inflZone === 'uretra' ? 0.32 : 1;
    st.inflate += (tgt - st.inflate) * Math.min(1, dt * 1.4);
    st.squash += ((P.inflZone === 'uretra' && !P.deflated ? 1 : 0) - st.squash) * Math.min(1, dt * 2);

    const v = (held.has('adv') ? 9 : 0) - (held.has('back') ? 9 : 0);
    let inSph = false;
    if (v && !P.secured) {
      let nd = st.d + v * dt;
      const tip = st.d;
      // resistencia del esfínter externo (hombre): sin toser/pujar, la sonda no progresa
      if (v > 0 && Z.sph && tip >= Z.sph[0] && tip < Z.sph[1]) {
        inSph = true;
        if (t - P.cough < 3) nd = st.d + 4 * dt;
        else {
          nd = Math.min(nd, tip + 0.6 * dt);
          P.sphT += dt;
          once('sph', 'Resistencia en el esfínter externo. No fuerces: pide al paciente que tosa o puje suave, como para orinar, y mantén una presión suave y continua.', 'warn');
          if (P.sphT > 3 && !P.forced) { P.forced = true; once('force', 'Estás empujando contra el esfínter: forzar puede crear una falsa vía, sangrado y estenosis futura. Si la resistencia persiste, detente y pide ayuda experta.', 'bad'); }
        }
      }
      // con el balón inflado
      if (st.inflate > 0.5 && !P.deflated) {
        if (v < 0) {
          if (P.inflZone === 'uretra') { nd = st.d; once('pullU', 'No tracciones con el balón inflado dentro de la uretra: desínflalo primero.', 'bad'); }
          else if (nd <= seatD()) {
            nd = seatD();
            if (!P.seated) { P.seated = true; once('seat', 'Sientes un tope suave: el balón apoya en el cuello vesical. Los ojos quedan en la parte más baja de la vejiga.', 'ok'); }
            else if (held.has('back')) { P.pullT = (P.pullT || 0) + dt; if (P.pullT > 2.5 && !P.pulledHard) { P.pulledHard = true; once('pullHard', 'Basta: seguir traccionando con el balón inflado lesiona el cuello vesical y la uretra.', 'bad'); } }
          }
        }
      }
      if (nd > st.d && !P.advanced) {
        P.advanced = true;
        if (!P.clean) once('noClean', 'Avanzaste sin limpiar el meato: la sonda arrastra hacia adentro las bacterias del periné (vía extraluminal).', 'bad');
        if (!P.gel) once('noGel', 'Sin gel: la mucosa uretral se roza y sangra, y el procedimiento duele.', 'bad');
        else if (P.gel === 1) once('gelWait', 'El gel anestésico aún no actúa: hay que esperar 3–5 minutos antes de avanzar.', 'warn');
      }
      st.d = Math.max(-14, Math.min(Z.L + 75, nd));
      P.maxD = Math.max(P.maxD, st.d);
    }
    P.inSph = inSph;
    // orina: aparece cuando los ojos entran a la vejiga
    if (P.urineAt == null && st.d - EYE > Z.L + 0.5) { P.urineAt = st.d; once('urine', 'Sale orina: los ojos ya están en la vejiga, pero el balón todavía no. Avanza 2–5 cm más antes de inflar (RCN 2025).', 'ok'); }
    // sangrado si el balón se infló en la uretra
    if (P.inflZone === 'uretra') { const p = ins.at(P.inflS); blood.visible = true; blood.position.copy(p).add(new THREE.Vector3(0, 0, 3)); const k = Math.min(1, (P.bT = (P.bT || 0) + dt * 0.4)); blood.scale.setScalar(1.5 + k * 3.5); }

    ui.set('adv', { disabled: P.secured, hint: P.gel === 2 && P.clean && P.urineAt == null && !inSph });
    ui.set('cough', { hint: inSph && t - P.cough > 3, disabled: st.sex === 'f' });
    ui.set('infl', { disabled: P.inflAt != null && !P.deflated, hint: P.urineAt != null && P.inflAt == null && st.d >= P.urineAt + 20 });
    ui.set('defl', { disabled: P.inflAt == null || P.deflated });
    ui.set('back', { hint: st.inflate > 0.9 && P.inflZone !== 'uretra' && !P.seated });
    ui.set('fix', { disabled: P.secured, hint: P.seated && !P.secured });
    hud();
  }

  let hudT = 0;
  function hud() {
    if ((hudT = (hudT + 1) % 4)) return;
    const bp = balPos(), bz = st.d < 0 ? 'fuera' : zoneOf(bp);
    ui.hud('En vivo', [
      ['Punta de la sonda', zoneOf(st.d), st.d > Z.L ? 'ok' : P.inSph ? 'warn' : ''],
      ['Introducida', `${fmt(Math.max(0, st.d) / 10)} cm (uretra: ${fmt(Z.L / 10)} cm)`, ''],
      ['Orina por la sonda', P.urineAt != null ? 'sí' : 'no', P.urineAt != null ? 'ok' : ''],
      ['Avance desde que salió orina', P.urineAt == null ? '—' : `${fmt((st.d - P.urineAt) / 10)} cm`, P.urineAt == null ? '' : st.d - P.urineAt >= 20 ? 'ok' : 'warn'],
      ['Centro del balón', bz, bz === 'vejiga' ? 'ok' : st.d > 0 ? 'warn' : ''],
      ['Balón', P.inflAt == null || P.deflated ? 'desinflado' : P.inflZone === 'uretra' ? 'inflado en la uretra' : '10 mL de agua estéril', P.inflZone === 'uretra' && !P.deflated ? 'bad' : ''],
      ['Meato limpio · gel', `${P.clean ? 'sí' : 'no'} · ${['no', 'actuando…', 'listo'][P.gel]}`, P.clean && P.gel === 2 ? 'ok' : ''],
      ['Intento', String(P.attempt), ''],
    ]);
  }

  const handlers = {
    onHold(id, on) { if (on) held.add(id); else { held.delete(id); if (id === 'back') P.pullT = 0; } },
    onBtn(id) {
      if (id === 'clean') {
        if (st.d > 0) { once('cleanLate', 'La limpieza del meato se hace antes de introducir la sonda.', 'warn'); return; }
        P.clean = true; ui.toast(st.sex === 'm' ? 'Meato limpio con suero fisiológico 0,9 %, con el prepucio retraído (RCN 2025).' : 'Labios separados y meato limpio con suero 0,9 %, en trazos únicos de arriba hacia abajo (RCN 2025).', 'info'); onChange?.();
      }
      if (id === 'gel') {
        if (st.d > 0) { once('gelLate', 'El gel se instila antes de introducir la sonda.', 'warn'); return; }
        if (P.gel) return;
        P.gel = 1; P.gelT = 0; ui.toast(`Gel estéril con anestésico instilado en la uretra (RCN: ${st.sex === 'm' ? '11' : '6'} mL). Espera a que actúe.`, 'info'); onChange?.();
      }
      if (id === 'cough') { P.cough = t; if (P.inSph) ui.toast('El paciente tose o puja suave: el esfínter externo se relaja y la sonda avanza.', 'ok'); }
      if (id === 'infl') {
        if (P.inflAt != null && !P.deflated) return;
        if (st.d < 0) { ui.toast('Primero introduce la sonda.', 'info'); return; }
        const bp = balPos(), L = Z.L, Rb = ins.Rb;
        P.inflAt = st.d; P.inflS = bp; P.deflated = false; P.seated = false;
        P.urineBefore = P.urineAt != null; P.extra = P.urineAt == null ? null : st.d - P.urineAt;
        if (bp < L - 2) {
          P.inflZone = 'uretra'; P.bT = 0;
          once('inflU' + P.attempt, P.urineAt == null
            ? 'Inflaste sin que saliera orina: el balón está en la uretra. Dolor intenso y desgarro de la mucosa. Desinfla de inmediato.'
            : 'Salía orina, pero el balón seguía en la uretra: por eso se avanzan 2–5 cm más. Dolor intenso y desgarro. Desinfla de inmediato.', 'bad');
        } else if (bp - Rb * 0.5 < L) {
          P.inflZone = 'cuello';
          once('inflN', 'El paciente refiere molestia: parte del balón está en el cuello vesical. Detente, desinfla y avanza un poco más (RCN 2025).', 'warn');
        } else {
          P.inflZone = 'vejiga';
          ui.toast('El balón se infla sin dolor dentro de la vejiga. Ahora retrae con suavidad hasta sentir el tope.', 'ok');
        }
        onChange?.();
      }
      if (id === 'defl') { if (P.inflAt == null || P.deflated) return; P.deflated = true; if (P.inflZone !== 'vejiga') P.inflZone = P.inflZone + '-corregido'; ui.toast('Desinflado pasivo: la jeringa vacía recibe el agua. Avanza antes de volver a inflar.', 'info'); onChange?.(); }
      if (id === 'fix') {
        if (!(st.inflate > 0.9 && P.inflZone === 'vejiga')) { ui.toast('Primero infla el balón en la vejiga y retrae hasta el cuello.', 'info'); return; }
        if (!P.seated) once('fixNoSeat', 'Fijaste sin retraer: el balón no está apoyado en el cuello y los ojos quedan altos (más orina residual).', 'warn');
        P.secured = true; P.done = true; ui.toast('Sonda fijada al muslo sin tensión y bolsa bajo el nivel de la vejiga: sistema cerrado (CDC 2009).', 'ok'); onChange?.();
      }
      if (id === 'reset') { reset(true); ui.toast('Nuevo intento con una sonda estéril nueva.', 'info'); }
    },
  };
  const controls = () => [
    { id: 'clean', kind: 'btn', label: 'Limpiar meato', icon: '✚', key: 'h', keyLabel: 'H' },
    { id: 'gel', kind: 'btn', label: 'Gel anestésico', icon: '◍', key: 'g', keyLabel: 'G' },
    { kind: 'sep' },
    { id: 'back', kind: 'hold', label: 'Retraer', icon: '◀', key: 'ArrowLeft', keyLabel: '←' },
    { id: 'adv', kind: 'hold', label: 'Avanzar sonda', icon: '▶', key: 'ArrowRight', keyLabel: '→', cls: 'main' },
    ...(st.sex === 'm' ? [{ id: 'cough', kind: 'btn', label: 'Que tosa o puje', icon: '≋', key: 't', keyLabel: 'T' }] : []),
    { kind: 'sep' },
    { id: 'infl', kind: 'btn', label: 'Inflar balón', icon: '◉', key: 'i', keyLabel: 'I' },
    { id: 'defl', kind: 'btn', label: 'Desinflar', icon: '○', key: 'd', keyLabel: 'D' },
    { id: 'fix', kind: 'btn', label: 'Fijar', icon: '▭', key: 'f', keyLabel: 'F' },
    { id: 'reset', kind: 'btn', label: 'Nuevo intento', icon: '↺' },
  ];

  function panelHTML() {
    const m = st.sex === 'm';
    let h = `<div class="card"><div class="eyebrow">Tu turno · ${m ? 'hombre' : 'mujer'}</div><p>Instala la sonda como lo harías en el paciente. No hay nota: la escena responde y explica el porqué.</p>
      <ol class="blist small"><li>Limpia el meato e instila el gel; espera que actúe.</li><li>Mantén presionado <b>Avanzar sonda</b> (→).${m ? ' Si hay resistencia, pide que tosa o puje.' : ''}</li><li>Cuando salga orina, avanza 2–5 cm más.</li><li>Infla el balón, retrae hasta el tope y fija.</li></ol>
      <div class="seg" id="psex"><button type="button" data-s="m" class="${m ? 'active' : ''}">Hombre</button><button type="button" data-s="f" class="${!m ? 'active' : ''}">Mujer</button></div></div>`;
    if (P.done || P.inflZone === 'uretra') {
      const ex = P.extra;
      h += debriefHTML([
        [P.said.has('noClean') ? 'bad' : 'ok', 'Meato limpio antes de introducir', P.said.has('noClean') ? 'La mayoría de las bacterias entra por fuera de la sonda, desde el meato (vía extraluminal).' : ''],
        [P.said.has('noGel') ? 'bad' : P.said.has('gelWait') ? 'warn' : 'ok', 'Gel instilado y tiempo de espera', P.said.has('noGel') || P.said.has('gelWait') ? 'El gel lubrica toda la uretra y el anestésico necesita 3–5 minutos para actuar.' : ''],
        ...(m ? [[P.forced ? 'bad' : P.said.has('sph') ? 'ok' : 'na', P.forced ? 'Forzaste contra el esfínter' : 'Sin forzar en el esfínter externo', P.forced ? 'Toser o pujar suave relaja el esfínter; forzar crea falsas vías.' : '']] : []),
        [P.urineBefore ? 'ok' : 'bad', P.urineBefore ? 'Inflaste después de ver orina' : 'Inflaste sin ver orina', P.urineBefore ? '' : 'Sin orina no hay certeza de que la punta esté en la vejiga.'],
        [ex == null ? 'na' : ex >= 20 ? 'ok' : 'warn', `Avance tras la orina: ${ex == null ? '—' : fmt(ex / 10) + ' cm'}`, ex != null && ex < 20 ? 'Los ojos entran primero; el balón está más atrás. RCN 2025: 2–5 cm más.' : ''],
        [P.inflZone === 'uretra' ? 'bad' : P.said.has('inflN') ? 'warn' : P.inflZone ? 'ok' : 'na', P.inflZone === 'uretra' ? 'Balón inflado en la uretra' : 'Balón inflado en la vejiga', P.inflZone === 'uretra' ? 'Desgarro uretral: hematuria, dolor y riesgo de estenosis.' : ''],
        [P.seated && !P.pulledHard ? 'ok' : P.pulledHard ? 'bad' : 'na', 'Retracción suave hasta el cuello vesical', P.pulledHard ? 'Con el balón inflado solo se retrae hasta el tope.' : ''],
        [P.secured ? 'ok' : 'na', 'Sonda fijada y sistema cerrado', ''],
      ]);
    }
    h += `<p class="small muted">Corte sagital esquemático. Uretra de ${fmt(Z ? Z.L / 10 : 0)} cm en este modelo. Los ojos están a ${EYE} mm de la punta y el centro del balón a ${BAL} mm (balón de 10 mL: ${fmt(ins.Rb * 2 / 10)} cm de diámetro). Teclado: → avanzar · ← retraer${m ? ' · T toser' : ''} · H limpiar · G gel · I inflar · D desinflar · F fijar.</p>`;
    return h;
  }

  return {
    start() { reset(); ui.show(controls(), handlers); },
    stop() { ui.hide(); held.clear(); blood.visible = false; },
    restart() { ui.hide(); held.clear(); reset(); ui.show(controls(), handlers); },
    update, panelHTML, reset,
    focus() { const p = ins.at(Math.max(-10, Math.min(st.d - 10, Z.L + 20))); return p; },
  };
}
