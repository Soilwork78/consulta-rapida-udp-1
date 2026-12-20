// Modo clase: para proyectar en sala. Oculta paneles, deja la escena a pantalla completa
// y muestra un subtítulo grande con el paso actual. Teclado (y control remoto de presentación):
// → / AvPág paso siguiente · ← / RePág anterior · ↑ ↓ escala anterior/siguiente · F pantalla completa · Esc salir.
const $ = s => document.querySelector(s);

export function initClassMode() {
  const btn = document.createElement('button');
  btn.id = 'classBtn'; btn.type = 'button'; btn.title = 'Modo clase: pantalla completa para proyectar (C)';
  btn.innerHTML = '<span>⛶</span> Modo clase';
  document.body.appendChild(btn);

  const cap = document.createElement('div'); cap.id = 'classCap'; cap.hidden = true; document.body.appendChild(cap);
  const bar = document.createElement('div'); bar.id = 'classBar'; bar.hidden = true;
  bar.innerHTML = `<span id="classMode"></span><button type="button" data-a="prevm" title="Escala anterior (↑)">▲</button><button type="button" data-a="nextm" title="Escala siguiente (↓)">▼</button><button type="button" data-a="fs" title="Pantalla completa (F)">⛶</button><button type="button" data-a="cap" title="Mostrar u ocultar subtítulo (S)">Aa</button><button type="button" data-a="exit" class="exit">Salir <kbd>Esc</kbd></button>`;
  document.body.appendChild(bar);

  let on = false, showCap = true;
  const modes = () => [...document.querySelectorAll('#nav .mode')];
  function step(d) {
    const tl = $('#timeline');
    if (tl && !tl.hidden) { const b = $(d > 0 ? '#next' : '#prev'); if (b && !b.disabled) b.click(); return true; }
    return false;
  }
  function mode(d) {
    const ms = modes(), i = ms.findIndex(b => b.classList.contains('active'));
    const n = ms[Math.max(0, Math.min(ms.length - 1, i + d))]; if (n && n !== ms[i]) n.click();
  }
  function fs() {
    if (document.fullscreenElement) document.exitFullscreen?.();
    else document.documentElement.requestFullscreen?.().catch(() => {});
  }
  function caption() {
    if (!on) return;
    const ms = modes(), act = ms.find(b => b.classList.contains('active'));
    $('#classMode').textContent = act ? `${act.querySelector('.idx')?.textContent || ''} · ${act.querySelector('b')?.textContent || ''}` : '';
    const body = $('#panelBody');
    const c = body?.querySelector('.card.step') || body?.querySelector('.card');
    if (!c || !showCap || document.body.querySelector('#pbar:not([hidden])') || document.body.querySelector('#jbar:not([hidden])')) { cap.hidden = true; return; }
    const eb = c.querySelector('.eyebrow')?.textContent || '';
    const h = c.querySelector('h3')?.textContent || '';
    const ps = [...c.querySelectorAll(':scope > p')];
    const d = ps.find(p => !p.classList.contains('why'))?.textContent || '';
    const why = c.querySelector('.why')?.textContent || '';
    if (!h && !d) { cap.hidden = true; return; }
    cap.innerHTML = `${eb ? `<small>${esc(eb)}</small>` : ''}${h ? `<h2>${esc(h)}</h2>` : ''}${d ? `<p>${esc(d)}</p>` : ''}${why ? `<p class="why">${esc(why)}</p>` : ''}`;
    cap.hidden = false;
  }
  const mo = new MutationObserver(() => caption());
  function set(v) {
    on = v; document.body.classList.toggle('clase', on);
    bar.hidden = !on; btn.classList.toggle('active', on);
    if (on) { mo.observe($('#panelBody'), { childList: true, subtree: true, characterData: true }); mo.observe($('#nav'), { childList: true, subtree: true, attributes: true }); caption(); if (!document.fullscreenElement) fs(); }
    else { mo.disconnect(); cap.hidden = true; if (document.fullscreenElement) document.exitFullscreen?.(); }
    window.dispatchEvent(new Event('resize'));
  }
  btn.onclick = () => set(!on);
  bar.onclick = e => {
    const a = e.target.closest('button')?.dataset.a; if (!a) return;
    if (a === 'exit') set(false); if (a === 'fs') fs(); if (a === 'prevm') mode(-1); if (a === 'nextm') mode(1);
    if (a === 'cap') { showCap = !showCap; caption(); }
  };
  document.addEventListener('fullscreenchange', () => window.dispatchEvent(new Event('resize')));
  window.addEventListener('keydown', e => {
    if (e.target.closest?.('input,textarea,select')) return;
    const practice = !!document.querySelector('#pbar:not([hidden])');
    if (!on) { if ((e.key === 'c' || e.key === 'C') && !practice && !e.ctrlKey && !e.metaKey) set(true); return; }
    if (e.key === 'Escape') { set(false); return; }
    if (practice && ['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'f', 'F', ' '].includes(e.key)) return; // las teclas son de la práctica
    if (e.key === 'ArrowRight' || e.key === 'PageDown') { if (step(1)) e.preventDefault(); }
    else if (e.key === 'ArrowLeft' || e.key === 'PageUp') { if (step(-1)) e.preventDefault(); }
    else if (e.key === 'ArrowDown') { mode(1); e.preventDefault(); }
    else if (e.key === 'ArrowUp') { mode(-1); e.preventDefault(); }
    else if (e.key === 'f' || e.key === 'F') fs();
    else if (e.key === 's' || e.key === 'S') { showCap = !showCap; caption(); }
  });
}
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
