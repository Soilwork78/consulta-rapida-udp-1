// Paneles compartidos para "Complicaciones" y "Encuentra el error" (todos los dispositivos).
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const chain = (cadena, title) => `<div class="chain"><div class="chain-title">${esc(title)}</div><ol>${cadena.map(([k, v]) => `<li><span class="ck">${esc(k)}</span><p>${esc(v)}</p></li>`).join('')}</ol></div>`;
const list = (title, items, cls = '') => `<div class="card ${cls}"><div class="eyebrow">${esc(title)}</div><ul class="blist">${items.map(i => `<li>${esc(i)}</li>`).join('')}</ul></div>`;

// comps: lista de complicaciones; cur: id actual; extra: HTML adicional (p. ej., escala VIP)
export function compPanelHTML(comps, cur, extra = '', sourceNote = '') {
  const c = comps.find(x => x.id === cur) || comps[0];
  let h = `<div class="clist" role="group" aria-label="Complicación">${comps.map(x => `<button data-c="${x.id}" class="${x.id === c.id ? 'active' : ''}">${esc(x.t)}</button>`).join('')}</div>`;
  h += `<div class="card step"><div class="eyebrow">Complicación · evoluciona en ${esc(c.tl.toLowerCase())}</div><h3>${esc(c.t)}</h3><p>${esc(c.resumen)}</p><p class="note">Mueve el control de abajo para ver cómo evoluciona.</p></div>`;
  h += extra;
  h += chain(c.cadena, '¿Por qué ocurre? · cadena causal');
  h += list('Qué se ve', c.signos);
  h += list('Cómo se previene', c.prevenir, 'prev');
  h += list('Qué hacer', c.actuar, 'act');
  if (sourceNote) h += `<p class="note src">${esc(sourceNote)}</p>`;
  return h;
}
export function bindCompPanel(onPick) {
  document.querySelectorAll('#panelBody .clist button').forEach(b => b.onclick = () => onPick(b.dataset.c));
}

// Escala por pasos (VIP, etc.): resalta el nivel actual
export function scaleHTML(title, rows, cur, note = '') {
  return `<div class="card scale"><div class="eyebrow">${esc(title)}</div><ol class="vip">${rows.map(r => `<li class="${r.n === cur ? 'on' : ''}"><b>${r.n}</b><div><strong>${esc(r.etapa)}</strong><small>${esc(r.signos)}</small><em>${esc(r.accion)}</em></div></li>`).join('')}</ol>${note ? `<p class="note">${esc(note)}</p>` : ''}</div>`;
}

// "Encuentra el error": S.errAns = índice elegido o null; S.errFix = mostrar escena corregida
export function errorPanelHTML(errs, i, ans, fixed) {
  const e = errs[i];
  let h = `<div class="card step"><div class="eyebrow">Encuentra el error · escena ${i + 1} de ${errs.length}</div><h3>${esc(fixed ? 'Escena corregida' : '¿Qué está mal?')}</h3><p>${esc(e.pregunta)}</p></div>`;
  h += `<div class="opts">${e.opciones.map((o, k) => {
    const cls = ans === null ? '' : o.ok ? 'ok' : k === ans ? 'bad' : 'dim';
    return `<button data-k="${k}" class="${cls}" ${ans !== null ? 'disabled' : ''}>${esc(o.txt)}</button>`;
  }).join('')}</div>`;
  if (ans !== null) {
    const good = e.opciones[ans].ok;
    h += `<div class="card ${good ? 'part' : 'warn'}"><div class="eyebrow">${good ? 'Correcto' : 'No es eso'}</div><p>${esc(e.explica)}</p>
      <div class="row2"><button type="button" class="ghost" id="errFix">${fixed ? 'Ver el error otra vez' : 'Ver la escena corregida'}</button><button type="button" class="ghost" id="errRetry">Intentar de nuevo</button></div></div>`;
  } else h += `<p class="note">Observa la escena, gírala y acércate antes de responder. No hay nota: es para razonar.</p>`;
  return h;
}
export function bindErrorPanel({ onAnswer, onFix, onRetry }) {
  document.querySelectorAll('#panelBody .opts button').forEach(b => b.onclick = () => onAnswer(+b.dataset.k));
  const f = document.getElementById('errFix'); if (f) f.onclick = onFix;
  const r = document.getElementById('errRetry'); if (r) r.onclick = onRetry;
}

