import * as THREE from 'three';
import { debriefHTML } from '../shared/practice-ui.js';

// "Hazlo tú": punción venosa con la misma escena de inserción (mm).
// El estudiante controla la ligadura, la antisepsia, el ángulo, el avance de la aguja,
// el deslizamiento del catéter, el retiro de la aguja y el lavado. La escena responde
// con la geometría real: recorrido dentro del lumen = 2R / sen θ.
const W = 0.32;
const fmt = (v, d = 1) => v.toFixed(d).replace('.', ',');

export function createVvpPractice({ ins, ui, brand, onChange }) {
  const st = ins.st, C = ins.C, R0 = ins.R0;
  // hematoma y edema por infiltración
  const hema = new THREE.Mesh(new THREE.SphereGeometry(1, 32, 20), new THREE.MeshPhysicalMaterial({ color: 0x4c0a26, roughness: 0.5, transparent: true, opacity: 0.72, depthWrite: false }));
  const infil = new THREE.Mesh(new THREE.SphereGeometry(1, 32, 20), new THREE.MeshPhysicalMaterial({ color: 0xdbeafe, roughness: 0.2, transparent: true, opacity: 0.45, depthWrite: false, transmission: 0.3 }));
  hema.visible = infil.visible = false; ins.group.add(hema, infil);
  const P = {};
  const held = new Set();
  function reset(keepAttempt = false) {
    Object.assign(st, { theta: 20, sN: -6, tq: 0, k: 1, chg: 0, dress: 0, flush: 0, endo: 0, flash: 0, withdraw: 0, connect: 0 });
    st.sC = st.sN - ins.dev.tipExt;
    Object.assign(P, {
      tq: false, chg: 0, dry: 0, punct: null, inSkin: false, lumen: false, cathLumen: false, transfix: false, hema: 0, hemaAt: new THREE.Vector3(),
      threadStarted: false, threadOutside: false, wallHit: false, lowered: false, out: false, outT: 0, tqAtOut: null, cathInAtOut: null, threadedAtOut: 0,
      flushed: false, infil: 0, reinsert: false, done: false, attempt: keepAttempt ? P.attempt + 1 : 1, said: new Set(),
    });
    hema.visible = infil.visible = false; hema.scale.setScalar(0.001); infil.scale.setScalar(0.001);
    ui.set('tq', { on: false }); ui.set('ang', { value: 20 });
    onChange?.();
  }
  const once = (k, text, kind) => { if (P.said.has(k)) return; P.said.add(k); ui.toast(text, kind); onChange?.(); };

  // geometría
  const th = () => THREE.MathUtils.degToRad(st.theta);
  const at = s => new THREE.Vector2(Math.cos(th()) * s, -Math.sin(th()) * s);
  const Rv = () => R0 * st.k;
  function region(p) {
    if (p.y > 0) return ['fuera de la piel', ''];
    if (p.y > -0.35) return ['epidermis', ''];
    if (p.y > -1.5) return ['dermis', ''];
    const dy = p.y - C, R = Rv();
    if (Math.abs(dy) < R - 0.05) return ['lumen de la vena', 'ok'];
    if (Math.abs(dy) <= R + W) return [dy > 0 ? 'pared anterior' : 'pared posterior', 'warn'];
    if (dy < -(R + W)) return ['bajo la vena (transfixión)', 'bad'];
    return ['tejido subcutáneo', ''];
  }
  const inLumen = p => Math.abs(p.y - C) < Rv() - 0.05;

  function update(dt) {
    // ligadura y antisepsia
    st.tq += ((P.tq ? 1 : 0) - st.tq) * Math.min(1, dt * 3);
    st.k += ((P.tq ? 1.19 : 1) - st.k) * Math.min(1, dt * 1.5);
    if (P.chg === 1) { P.dry += dt; if (P.dry > 3) { P.chg = 2; ui.toast('Antiséptico seco: la clorhexidina alcohólica ya actúa. En la realidad, al menos 30 segundos (aquí acelerado).', 'ok'); onChange?.(); } }
    st.chg += ((P.chg ? (P.chg === 1 ? 1 : 0.55) : 0) - st.chg) * Math.min(1, dt * 2);
    const tipExt = ins.dev.tipExt, L = ins.dev.L;
    if (P.out) { P.outT = Math.min(1, P.outT + dt / 1.2); st.withdraw = P.outT; }
    // avance / retroceso de la aguja (con el catéter montado)
    if (!P.out) {
      const v = (held.has('adv') ? 2.6 : 0) - (held.has('back') ? 3 : 0);
      if (v) {
        st.sN = Math.max(-8, Math.min(L - 1, st.sN + v * dt));
        // sin deslizar, el catéter viaja montado en la aguja; ya deslizado, la aguja se mueve por dentro
        if (!P.threadStarted || st.sN - tipExt > st.sC) st.sC = st.sN - tipExt;
      }
      // deslizar el catéter (la aguja queda fija)
      if (held.has('thread') && st.sN > 0) {
        const tip = at(st.sC);
        if (!P.threadStarted) {
          P.threadStarted = true;
          if (!inLumen(tip)) { P.threadOutside = true; once('thrOut', 'Deslizaste el catéter antes de que su punta entrara a la vena: avanza por la pared o el tejido, no por el lumen. Primero baja el ángulo y avanza 1–2 mm después del flash.', 'bad'); }
        }
        let n = st.sC + 3 * dt;
        const floor = C - R0 + 0.35; // sin ligadura la vena se achica: la punta debe quedar dentro igual
        if (!P.threadOutside && st.sC > st.sN - tipExt && -Math.sin(th()) * n < floor) {
          if (st.theta <= 20) { // el catéter blando sigue la vena mientras se baja el conjunto
            const nt = THREE.MathUtils.radToDeg(Math.asin(Math.min(1, -floor / n)));
            st.theta = Math.max(4, Math.min(st.theta, nt)); ui.set('ang', { value: st.theta });
            if (!P.lowered) { P.lowered = true; once('lower', 'Mientras deslizas el catéter bajas el conjunto hacia la piel: el poliuretano, blando, sigue el eje de la vena.', 'info'); }
          } else { n = st.sC; P.wallHit = true; once('wall', `El catéter choca con la pared posterior: con ${Math.round(st.theta)}° no puede seguir la vena. Baja el ángulo antes de deslizarlo.`, 'bad'); }
        }
        st.sC = Math.min(L, n);
      }
    } else if (held.has('adv')) { P.reinsert = true; once('reins', 'Nunca reintroduzcas la aguja en el catéter: el bisel puede cortarlo y el fragmento viaja por la vena (embolia de catéter).', 'bad'); }
    // eventos según dónde está la punta
    const nt = at(st.sN), ct = at(st.sC);
    if (!P.inSkin && st.sN > 0) {
      P.inSkin = true; P.punct = st.theta;
      if (P.chg === 0) once('noAnt', 'Puncionaste sin antisepsia: la aguja arrastra bacterias de la piel hacia el torrente sanguíneo.', 'bad');
      else if (P.chg === 1) once('wet', 'El antiséptico aún estaba húmedo: la clorhexidina alcohólica necesita secarse para actuar y no arder.', 'warn');
      if (!P.tq) once('noTq', 'Sin ligadura la vena está menos distendida: es más pequeña y se colapsa con más facilidad.', 'warn');
      const chord = 2 * Rv() / Math.sin(th());
      if (st.theta > 30) once('steep', `Ángulo alto (${Math.round(st.theta)}°): la aguja recorre solo ${fmt(chord)} mm dentro de la vena antes de llegar a la pared posterior.`, 'warn');
      if (st.theta < 8) once('flat', `Ángulo muy bajo (${Math.round(st.theta)}°): la aguja avanza mucho por el subcutáneo antes de llegar a la vena.`, 'warn');
    }
    if (!P.out && inLumen(nt) && !P.lumen) { P.lumen = true; once('flash', 'Flash: la sangre entra por el bisel. La punta del catéter aún está 1–2 mm atrás: baja un poco el ángulo y avanza 1–2 mm más.', 'ok'); }
    if (!P.out && P.lumen && inLumen(ct) && !P.cathLumen) { P.cathLumen = true; once('cath', 'La punta del catéter también entró al lumen: ahora puedes deslizar el catéter fuera de la aguja.', 'ok'); }
    if (!P.out && nt.y - C < -(Rv() + W) && !P.transfix) {
      P.transfix = true; P.hemaAt.set(nt.x, C - Rv() - W - 0.3, -0.8);
      once('trans', 'Transfixión: la aguja atravesó la pared posterior y la sangre sale al tejido (hematoma). Retira la aguja, comprime y usa otro sitio, más proximal o en el otro brazo.', 'bad');
    }
    if (P.transfix) { P.hema = Math.min(1, P.hema + dt * (P.out ? 0.08 : 0.3)); hema.visible = true; hema.position.copy(P.hemaAt); hema.scale.set(0.6 + P.hema * 2.6, 0.4 + P.hema * 1.2, 0.6 + P.hema * 2.2); }
    // lavado
    if (P.flushed) {
      if (P.cathInAtOut && !P.tq) st.flush = Math.min(1, st.flush + dt);
      else { P.infil = Math.min(1, P.infil + dt * 0.35); infil.visible = true; infil.position.set(ct.x, ct.y + 0.2, -0.6); infil.scale.set(0.5 + P.infil * 3.6, 0.4 + P.infil * 1.6, 0.5 + P.infil * 3); }
    }
    // controles disponibles
    ui.set('thread', { disabled: P.out || st.sN <= 0 });
    ui.set('adv', { hint: !P.out && P.lumen && !P.cathLumen });
    ui.set('thread', { hint: P.cathLumen && !P.threadStarted });
    ui.set('out', { disabled: P.out || st.sN <= 0, hint: P.cathLumen && st.sC > st.sN - ins.dev.tipExt + 5 });
    ui.set('flush', { disabled: !P.out || P.flushed });
    hudUpdate(nt, ct);
  }

  let hudT = 0;
  function hudUpdate(nt, ct) {
    if ((hudT = (hudT + 1) % 4)) return;
    const [rn, cn] = P.out ? ['retirada', ''] : region(nt);
    const [rc, cc] = st.sC < 0 ? ['fuera de la piel', ''] : region(ct);
    const chord = 2 * Rv() / Math.sin(th());
    ui.hud('En vivo', [
      ['Ángulo', `${Math.round(st.theta)}°`, st.theta > 30 || st.theta < 8 ? 'warn' : ''],
      ['Punta de la aguja', rn, cn],
      ['Punta del catéter', rc, cc],
      ['Profundidad de la punta', `${fmt(Math.max(0, -(P.out ? ct : nt).y))} mm`, ''],
      ['Recorrido dentro de la vena a este ángulo', `${fmt(chord)} mm`, chord < 8 ? 'warn' : 'ok'],
      ['Ligadura', P.tq ? 'puesta' : 'suelta', ''],
      ['Antisepsia', ['no', 'secando…', 'seca'][P.chg], P.chg === 2 ? 'ok' : P.chg === 1 ? 'warn' : ''],
      ['Intento', `${P.attempt} (INS: máx. 2 por profesional)`, P.attempt > 2 ? 'bad' : ''],
    ]);
  }

  const handlers = {
    onHold(id, on) { if (on) held.add(id); else held.delete(id); },
    onToggle(id, on) { if (id === 'tq') { P.tq = on; if (!on && P.out && !P.flushed) {} onChange?.(); } },
    onRange(id, v) {
      if (id !== 'ang') return;
      if (P.out) { ui.set('ang', { value: st.theta }); return; }
      st.theta = v;
    },
    onBtn(id) {
      if (id === 'chg') { if (P.inSkin) { once('chgLate', 'La antisepsia se hace antes de puncionar, no con la aguja puesta.', 'warn'); return; } P.chg = 1; P.dry = 0; ui.toast('Clorhexidina 2 % en alcohol: fricción 30 s y dejar secar sin soplar ni secar con gasa.', 'info'); onChange?.(); }
      if (id === 'out') {
        if (P.out) return;
        P.out = true; P.outT = 0; P.tqAtOut = P.tq; P.cathInAtOut = inLumen(at(st.sC)) && !P.threadOutside; P.threadedAtOut = st.sC - (st.sN - ins.dev.tipExt);
        if (P.tq) once('tqOut', brand().controlSangre ? 'Retiraste la aguja con la ligadura puesta. El septum contiene la sangre, pero la presión venosa está alta: suelta la ligadura antes.' : 'Retiraste la aguja con la ligadura puesta: sin control de sangre, la sangre sale a presión por el hub. Suelta la ligadura y comprime la vena sobre la punta del catéter.', 'warn');
        else if (!brand().controlSangre) once('compress', 'Modelo sin control de sangre: comprime la vena sobre la punta del catéter mientras retiras la aguja.', 'info');
        if (!P.cathInAtOut) once('outBad', 'El catéter quedó fuera del lumen: si infundes, el líquido irá al tejido (infiltración).', 'bad');
        else if (P.threadedAtOut < 4) once('short', 'El catéter apenas salió de la aguja: con poco tramo dentro de la vena se sale con facilidad.', 'warn');
        else ui.toast('Aguja retirada; la punta queda protegida por el mecanismo de seguridad.', 'ok');
        onChange?.();
      }
      if (id === 'flush') {
        if (!P.out) { ui.toast('Primero retira la aguja.', 'info'); return; }
        if (P.tq) { once('tqFlush', 'Suelta la ligadura antes de infundir: con la vena ocluida el SF no avanza y la presión sube.', 'warn'); return; }
        P.flushed = true; P.done = true; st.connect = 1;
        if (P.cathInAtOut) ui.toast('Permeable: el SF entra sin resistencia, sin dolor y sin edema. Fija con apósito transparente estéril.', 'ok');
        else ui.toast('Infiltración: el SF se acumula en el tejido (edema frío y pálido). Detén la infusión y retira el catéter.', 'bad');
        onChange?.();
      }
      if (id === 'reset') { reset(true); ui.toast(P.attempt > 2 ? 'Tercer intento: INS 2024 recomienda máximo 2 intentos por profesional y 4 en total; luego, pedir ayuda o usar ecografía.' : 'Nuevo intento. Elige otro sitio de punción si hubo hematoma.', P.attempt > 2 ? 'warn' : 'info'); }
    },
  };
  const controls = [
    { id: 'tq', kind: 'toggle', label: 'Ligadura', icon: '◎', key: 'l', keyLabel: 'L', title: 'Poner o soltar la ligadura' },
    { id: 'chg', kind: 'btn', label: 'Antisepsia', icon: '✚', key: 'a', keyLabel: 'A' },
    { kind: 'sep' },
    { id: 'ang', kind: 'range', label: 'Ángulo', min: 3, max: 45, step: 1, value: 20, unit: '°', keyUp: 'ArrowUp', keyDown: 'ArrowDown' },
    { id: 'back', kind: 'hold', label: 'Retroceder', icon: '◀', key: 'ArrowLeft', keyLabel: '←' },
    { id: 'adv', kind: 'hold', label: 'Avanzar aguja', icon: '▶', key: 'ArrowRight', keyLabel: '→', cls: 'main' },
    { id: 'thread', kind: 'hold', label: 'Deslizar catéter', icon: '⇥', key: 'c', keyLabel: 'C' },
    { kind: 'sep' },
    { id: 'out', kind: 'btn', label: 'Retirar aguja', icon: '↤', key: 'r', keyLabel: 'R' },
    { id: 'flush', kind: 'btn', label: 'Conectar y lavar', icon: '💧', key: 'f', keyLabel: 'F' },
    { id: 'reset', kind: 'btn', label: 'Nuevo intento', icon: '↺' },
  ];

  function panelHTML() {
    let h = `<div class="card"><div class="eyebrow">Tu turno</div><p>Instala la vía como lo harías en el paciente. No hay nota: la escena responde a cada decisión y te dice por qué.</p>
      <ol class="blist small"><li>Ligadura y antisepsia (espera que seque).</li><li>Elige el ángulo y mantén presionado <b>Avanzar aguja</b> (o →).</li><li>Con el flash, baja el ángulo y avanza 1–2 mm.</li><li>Mantén <b>Deslizar catéter</b> (C).</li><li>Suelta la ligadura, retira la aguja y lava.</li></ol></div>`;
    if (P.done || P.transfix || (P.out && !P.cathInAtOut)) {
      const ang = P.punct;
      h += debriefHTML([
        [P.said.has('noTq') ? 'warn' : 'ok', 'Ligadura antes de puncionar', P.said.has('noTq') ? 'Distiende la vena: aumenta su diámetro y la hace más fácil de puncionar.' : ''],
        [P.said.has('noAnt') ? 'bad' : P.said.has('wet') ? 'warn' : 'ok', 'Antisepsia seca antes de puncionar', P.said.has('noAnt') || P.said.has('wet') ? 'La clorhexidina alcohólica actúa al secarse; húmeda, además, arde y se arrastra hacia adentro.' : ''],
        [ang == null ? 'na' : (ang >= 10 && ang <= 30 ? 'ok' : 'warn'), `Ángulo de punción: ${ang == null ? '—' : Math.round(ang) + '°'}`, ang != null && (ang < 10 || ang > 30) ? 'Para venas superficiales del antebrazo se usa en general 10–30° según la profundidad.' : ''],
        [P.lumen ? 'ok' : 'bad', P.lumen ? 'Flash obtenido' : 'Sin flash', P.lumen ? '' : 'La punta del bisel nunca llegó al lumen.'],
        [P.transfix ? 'bad' : 'ok', P.transfix ? 'Transfixión (hematoma)' : 'Sin transfixión', P.transfix ? 'A mayor ángulo, menor recorrido dentro de la vena antes de la pared posterior.' : ''],
        [P.threadOutside || P.wallHit ? 'bad' : P.cathInAtOut ? 'ok' : 'na', P.threadOutside ? 'Catéter deslizado fuera del lumen' : P.wallHit ? 'Catéter contra la pared posterior' : 'Catéter deslizado dentro de la vena', P.threadOutside ? 'Tras el flash falta avanzar 1–2 mm: la punta del catéter está detrás del bisel.' : ''],
        [P.tqAtOut == null ? 'na' : P.tqAtOut ? 'warn' : 'ok', 'Ligadura suelta antes de retirar la aguja', P.tqAtOut ? 'Con la vena ocluida, la presión hace refluir sangre al retirar la aguja.' : ''],
        [!P.flushed ? 'na' : P.cathInAtOut ? 'ok' : 'bad', !P.flushed ? 'Lavado pendiente' : P.cathInAtOut ? 'Lavado permeable' : 'Infiltración al lavar', ''],
        [P.reinsert ? 'bad' : 'ok', P.reinsert ? 'Intentaste reintroducir la aguja' : 'No se reintrodujo la aguja', P.reinsert ? 'Riesgo de cortar el catéter (embolia de catéter).' : ''],
      ]);
    }
    h += `<p class="small muted">Vena de ${fmt(R0 * 2)} mm (${fmt(R0 * 2 * 1.19)} mm con ligadura) a 4 mm de profundidad. Teclado: ↑ ↓ ángulo · → avanzar · ← retroceder · C catéter · L ligadura · A antisepsia · R retirar · F lavar.</p>`;
    return h;
  }

  return {
    start() { ui.show(controls, handlers); reset(); },
    stop() { ui.hide(); held.clear(); hema.visible = infil.visible = false; },
    update, panelHTML, reset,
    focus() { const p = at(P.out ? st.sC : Math.max(st.sN, 0)); return new THREE.Vector3(p.x, Math.min(-1.5, p.y), 0); },
  };
}
