import { Vector3 } from 'three';
import { fitCamera } from './layout.js';

// Controles del viaje en primera persona: barra de avance, HUD con la zona y minimapa.
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

export function createJourneyUI({ canvas }) {
  const hud = document.createElement('div'); hud.id = 'jhud'; hud.hidden = true; document.body.appendChild(hud);
  const bar = document.createElement('div'); bar.id = 'jbar'; bar.hidden = true; document.body.appendChild(bar);
  const tagL = document.createElement('div'); tagL.id = 'jtags'; document.body.appendChild(tagL);
  const pv = new Vector3(); let tagKey = '';
  let J = null, unbind = null, zone = null, onZone = null, mm = null, fmt = null, lastSig = '';

  function start(journey, opts = {}) {
    stop();
    J = journey; onZone = opts.onZone; fmt = opts.fmt || (s => `${(s / 10).toFixed(1).replace('.', ',')} cm`);
    unbind = J.bindLook(canvas);
    mm = J.minimap();
    hud.innerHTML = `<div class="jz"><small class="eyebrow">${esc(opts.title || 'Viaje en primera persona')}</small><b></b><span></span><i></i><em></em></div><div class="jmap">${mm.svg}<small>${esc(opts.mapLabel || 'Recorrido')}</small></div>`;
    hud.hidden = false;
    const ticks = (J.zonesList || []).map(z => `<i style="left:${(z.s0 / J.total() * 100).toFixed(2)}%" title="${esc(z.name)}"></i>`).join('');
    bar.innerHTML = `<button type="button" class="jplay" title="Reproducir / pausar">▶</button>
      <div class="jtrack"><input type="range" min="0" max="${J.total().toFixed(1)}" step="0.1" value="0" aria-label="Avance">${ticks}</div>
      <div class="jspeed" role="group" aria-label="Velocidad">${[0.5, 1, 2].map(v => `<button type="button" data-v="${v}" class="${v === 1 ? 'active' : ''}">×${String(v).replace('.', ',')}</button>`).join('')}</div>
      <button type="button" class="jrestart" title="Volver al inicio">↺</button>`;
    bar.hidden = false;
    const base = J.st.speed;
    bar.querySelector('.jplay').onclick = () => { if (J.st.s >= J.total() - 0.1) J.st.s = 0; J.st.playing = !J.st.playing; };
    bar.querySelector('input').oninput = e => { J.st.s = +e.target.value; J.st.playing = false; };
    bar.querySelectorAll('.jspeed button').forEach(b => b.onclick = () => { J.st.speed = base * +b.dataset.v; bar.querySelectorAll('.jspeed button').forEach(x => x.classList.toggle('active', x === b)); });
    bar.querySelector('.jrestart').onclick = () => { J.st.s = 0; J.st.playing = true; };
    zone = null; lastSig = '';
    if (opts.autoplay !== false) J.st.playing = true;
  }
  function stop() {
    if (!J) return;
    unbind?.(); J.dispose(); J = null; hud.hidden = bar.hidden = true; tagL.innerHTML = ''; tagKey = '';
  }
  function frame(renderer, dt, t) {
    if (!J) return;
    const w = canvas.clientWidth, h = canvas.clientHeight, sig = w + 'x' + h + document.body.className;
    if (sig !== lastSig) { lastSig = sig; fitCamera(J.camera, w, h); J.camera.zoom = 1; J.camera.updateProjectionMatrix(); }
    if (!Number.isFinite(J.st.s)) J.st.s = 0;
    J.update(dt, t);
    renderer.render(J.scene, J.camera);
    const s = J.st.s, sr = Math.min(s, J.rail.L);
    const z = J.zoneAt(sr >= J.rail.L ? J.rail.L - 0.01 : sr);
    if (z !== zone) {
      zone = z;
      hud.querySelector('.jz b').textContent = z?.name || '';
      hud.querySelector('.jz span').textContent = z?.sub || '';
      hud.classList.toggle('alert', !!z?.alert);
      onZone?.(z);
    }
    hud.querySelector('.jz em').textContent = fmt(sr);
    const xi = hud.querySelector('.jz i'); if (xi.textContent !== (J.st.zoneExtra || '')) xi.textContent = J.st.zoneExtra || '';
    const [x, y] = mm.dot(sr); const d = hud.querySelector('.mdot'); d.setAttribute('cx', x); d.setAttribute('cy', y);
    const inp = bar.querySelector('input'); if (document.activeElement !== inp) inp.value = s;
    bar.querySelector('.jplay').textContent = J.st.playing ? '❚❚' : '▶';
    // etiquetas anatómicas proyectadas
    const L = J.ext?.labels?.(J.st.s, J.st.f) || [];
    const key = L.map(l => l[0]).join('|');
    if (key !== tagKey) { tagKey = key; tagL.innerHTML = L.map(([n]) => `<div class="lane-tag anat jt">${esc(n)}</div>`).join(''); }
    const els = tagL.children;
    L.forEach(([, p], i) => {
      pv.copy(p).project(J.camera);
      const x = (pv.x * 0.5 + 0.5) * w, y = (-pv.y * 0.5 + 0.5) * h;
      els[i].style.transform = `translate(${x}px, ${y}px) translate(-50%, -50%)`;
      els[i].style.display = pv.z < 1 && Math.abs(pv.x) < 1.1 && Math.abs(pv.y) < 1.1 ? '' : 'none';
    });
  }
  return { start, stop, frame, get active() { return !!J; }, get J() { return J; } };
}
