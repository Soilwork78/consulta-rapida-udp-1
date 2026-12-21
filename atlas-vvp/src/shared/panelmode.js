// Panel de explicaciones ocultable en tablet y computador.
// Oculto: la escena usa todo el ancho y una ficha compacta muestra el paso actual (título y texto breve).
// En tablet (pantalla táctil de hasta 1366 px) parte oculto; la preferencia se recuerda.
import { isLandscapePhone } from './layout.js';

const KEY = 'atlas.panel';
const $ = s => document.querySelector(s);
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
// Celulares conservan su propio comportamiento (hoja inferior o lateral).
const wide = () => window.innerWidth > 820 && !isLandscapePhone(window.innerWidth, window.innerHeight);

export function initPanelMode() {
  const body = document.body;
  const tab = document.createElement('button');
  tab.id = 'panelTab'; tab.type = 'button'; tab.innerHTML = '<span>◂</span> Explicación';
  tab.title = 'Mostrar el panel de explicaciones';
  document.body.appendChild(tab);
  const cap = document.createElement('div');
  cap.id = 'miniCap'; cap.hidden = true;
  document.body.appendChild(cap);

  let saved = null;
  try { saved = localStorage.getItem(KEY); } catch { /* sin almacenamiento */ }
  const tablet = window.matchMedia('(pointer: coarse)').matches && window.innerWidth <= 1366;
  if (wide() && (saved === 'closed' || (saved == null && tablet))) body.classList.add('panel-collapsed');

  const isCol = () => body.classList.contains('panel-collapsed');
  function setCol(c) {
    body.classList.toggle('panel-collapsed', c);
    try { localStorage.setItem(KEY, c ? 'closed' : 'open'); } catch { /* sin almacenamiento */ }
  }
  tab.onclick = () => setCol(false);
  cap.addEventListener('click', e => { if (e.target.closest('button')) setCol(false); });

  function sync() {
    const w = wide(), col = isCol();
    const tg = $('#panelToggle');
    if (tg) { tg.textContent = w ? 'Ocultar ▸' : '▾ panel'; tg.title = w ? 'Ocultar el panel y ampliar la escena' : ''; }
    renderCap();
    window.dispatchEvent(new Event('resize'));
  }
  function renderCap() {
    const busy = $('#pbar:not([hidden])') || $('#jbar:not([hidden])');
    const card = $('#panelBody .card.step');
    tab.hidden = !(wide() && isCol()) || body.classList.contains('clase');
    if (!wide() || !isCol() || body.classList.contains('clase') || busy || !card) { cap.hidden = true; return; }
    const ey = card.querySelector('.eyebrow')?.textContent || '';
    const h = card.querySelector('h3')?.textContent || '';
    const p = [...card.querySelectorAll(':scope > p')].find(x => !x.classList.contains('why') && !x.classList.contains('src'))?.textContent || '';
    if (!h && !p) { cap.hidden = true; return; }
    tab.hidden = true; // la ficha ya trae su botón para abrir el panel
    const key = ey + h + p;
    if (cap.dataset.k !== key) {
      cap.dataset.k = key;
      cap.innerHTML = `${ey ? `<small>${esc(ey)}</small>` : ''}${h ? `<b>${esc(h)}</b>` : ''}${p ? `<p>${esc(p)}</p>` : ''}<button type="button">Por qué y detalles ▸</button>`;
    }
    cap.hidden = false;
  }
  new MutationObserver(sync).observe(body, { attributes: true, attributeFilter: ['class'] });
  const mo = new MutationObserver(renderCap);
  const watch = () => {
    const pb = $('#panelBody'); if (pb) mo.observe(pb, { childList: true, subtree: true, characterData: true });
    for (const s of ['#pbar', '#jbar']) { const el = $(s); if (el) mo.observe(el, { attributes: true, attributeFilter: ['hidden'] }); }
  };
  watch(); setTimeout(watch, 1500);
  window.addEventListener('resize', renderCap);
  // el botón del panel también guarda la preferencia
  document.addEventListener('click', e => { if (e.target.closest('#panelToggle')) setTimeout(() => { try { localStorage.setItem(KEY, isCol() ? 'closed' : 'open'); } catch { /* */ } }, 0); });
  sync();
}
