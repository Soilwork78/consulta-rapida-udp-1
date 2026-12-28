// "Hazlo tú": controles (botones, botones que se mantienen presionados, interruptores y
// deslizadores), lecturas en vivo y avisos que explican el porqué de cada consecuencia.
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

export function createPracticeUI() {
  const bar = document.createElement('div'); bar.id = 'pbar'; bar.hidden = true; document.body.appendChild(bar);
  const hud = document.createElement('div'); hud.id = 'phud'; hud.hidden = true; document.body.appendChild(hud);
  const toasts = document.createElement('div'); toasts.id = 'ptoasts'; document.body.appendChild(toasts);
  let H = {}, ctrls = [], holding = new Set(), keyMap = {}, active = false;

  function show(controls, handlers) {
    ctrls = controls; H = handlers; holding.clear(); keyMap = {}; active = true;
    bar.innerHTML = controls.map(c => {
      if (c.kind === 'sep') return '<span class="psep"></span>';
      if (c.kind === 'range') return `<label class="prange" title="${esc(c.title || '')}"><span>${esc(c.label)} <b data-v="${c.id}">${c.value}${esc(c.unit || '')}</b></span><input type="range" data-id="${c.id}" min="${c.min}" max="${c.max}" step="${c.step || 1}" value="${c.value}"></label>`;
      const kb = c.key ? `<kbd>${esc(c.keyLabel || c.key)}</kbd>` : '';
      return `<button type="button" class="pbtn ${c.kind} ${c.cls || ''}" data-id="${c.id}" title="${esc(c.title || '')}">${c.icon ? `<i>${c.icon}</i>` : ''}<span>${esc(c.label)}</span>${kb}</button>`;
    }).join('');
    bar.hidden = false; hud.hidden = false;
    bar.querySelectorAll('button.pbtn').forEach(b => {
      const c = controls.find(x => x.id === b.dataset.id);
      if (c.key) keyMap[c.key] = c;
      if (c.kind === 'hold') {
        const on = e => { e.preventDefault(); if (b.disabled) return; holding.add(c.id); b.classList.add('down'); H.onHold?.(c.id, true); b.setPointerCapture?.(e.pointerId); };
        const off = () => { if (!holding.has(c.id)) return; holding.delete(c.id); b.classList.remove('down'); H.onHold?.(c.id, false); };
        b.addEventListener('pointerdown', on); b.addEventListener('pointerup', off); b.addEventListener('pointercancel', off); b.addEventListener('lostpointercapture', off);
        b.addEventListener('contextmenu', e => e.preventDefault());
      } else if (c.kind === 'toggle') b.onclick = () => { const v = !b.classList.contains('on'); b.classList.toggle('on', v); H.onToggle?.(c.id, v); };
      else b.onclick = () => H.onBtn?.(c.id);
    });
    bar.querySelectorAll('input[type=range]').forEach(inp => {
      const c = controls.find(x => x.id === inp.dataset.id);
      if (c.keyUp) { keyMap[c.keyUp] = { ...c, step: +c.step || 1, dir: 1 }; keyMap[c.keyDown] = { ...c, step: +c.step || 1, dir: -1 }; }
      inp.oninput = () => { bar.querySelector(`b[data-v="${c.id}"]`).textContent = inp.value + (c.unit || ''); H.onRange?.(c.id, +inp.value); };
    });
  }
  function hide() { active = false; bar.hidden = hud.hidden = true; toasts.innerHTML = ''; for (const id of holding) H.onHold?.(id, false); holding.clear(); }
  function set(id, p) {
    const b = bar.querySelector(`[data-id="${id}"]`); if (!b) return;
    if (b.tagName === 'INPUT') { if (p.value != null && document.activeElement !== b) { b.value = p.value; const c = ctrls.find(x => x.id === id); bar.querySelector(`b[data-v="${id}"]`).textContent = (+p.value).toFixed(0) + (c.unit || ''); } if (p.disabled != null) b.disabled = p.disabled; return; }
    if (p.on != null) b.classList.toggle('on', p.on);
    if (p.disabled != null) { b.disabled = p.disabled; if (p.disabled && holding.has(id)) { holding.delete(id); b.classList.remove('down'); H.onHold?.(id, false); } }
    if (p.label != null) b.querySelector('span').textContent = p.label;
    if (p.hint != null) b.classList.toggle('hint', p.hint);
  }
  function setHud(title, rows) {
    hud.innerHTML = `<div class="eyebrow">${esc(title)}</div>` + rows.map(([k, v, cls]) => `<div class="prow ${cls || ''}"><span>${esc(k)}</span><b>${esc(v)}</b></div>`).join('');
  }
  function toast(text, kind = 'info', ms = 7000) {
    const el = document.createElement('div'); el.className = 'ptoast ' + kind;
    el.innerHTML = `<i>${{ ok: '✓', bad: '✗', warn: '!', info: 'i' }[kind]}</i><span>${esc(text)}</span>`;
    toasts.prepend(el);
    while (toasts.children.length > 3) toasts.lastChild.remove();
    requestAnimationFrame(() => el.classList.add('in'));
    setTimeout(() => { el.classList.remove('in'); setTimeout(() => el.remove(), 400); }, ms);
  }
  // teclado: flechas y letras
  window.addEventListener('keydown', e => {
    if (!active || e.target.closest?.('input,textarea')) return;
    const c = keyMap[e.key] || keyMap[e.key.toLowerCase()]; if (!c) return;
    e.preventDefault();
    if (c.kind === 'range') {
      const inp = bar.querySelector(`input[data-id="${c.id}"]`); if (!inp || inp.disabled) return;
      inp.value = Math.max(+inp.min, Math.min(+inp.max, +inp.value + c.dir * c.step)); inp.oninput();
    } else if (c.kind === 'hold') { if (e.repeat || holding.has(c.id)) return; const b = bar.querySelector(`[data-id="${c.id}"]`); if (b.disabled) return; holding.add(c.id); b.classList.add('down'); H.onHold?.(c.id, true); }
    else if (!e.repeat) bar.querySelector(`[data-id="${c.id}"]`)?.click();
  });
  window.addEventListener('keyup', e => {
    const c = keyMap[e.key] || keyMap[e.key.toLowerCase()]; if (!c || c.kind !== 'hold' || !holding.has(c.id)) return;
    holding.delete(c.id); bar.querySelector(`[data-id="${c.id}"]`)?.classList.remove('down'); H.onHold?.(c.id, false);
  });
  return { show, hide, set, hud: setHud, toast, get active() { return active; }, isHeld: id => holding.has(id) };
}

// Resumen del intento (sin nota): qué se hizo y por qué importa.
export function debriefHTML(items, title = 'Resumen de tu intento') {
  return `<div class="card debrief"><div class="eyebrow">${esc(title)}</div><ul>${items.map(([st, t, why]) => `<li class="${st}"><i>${{ ok: '✓', bad: '✗', warn: '!', na: '·' }[st]}</i><div><b>${esc(t)}</b>${why ? `<small>${esc(why)}</small>` : ''}</div></li>`).join('')}</ul></div>`;
}
