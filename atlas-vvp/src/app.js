import { isOwnWrite } from './route.js';
import { initClassMode } from './shared/classmode.js';
import { initPanelMode } from './shared/panelmode.js';
// Atlas virtual de dispositivos: elige el módulo según el hash (#vvp, #foley) y lo carga.
const DEVICES = {
  vvp: { label: 'Vía venosa periférica', corto: 'VVP', load: () => import('./vvp/main.js') },
  foley: { label: 'Sonda Foley', corto: 'Foley', load: () => import('./foley/main.js') },
  sng: { label: 'Sonda nasogástrica', corto: 'SNG', load: () => import('./sng/main.js') },
  tubos: { label: 'Toma de muestras de sangre', corto: 'Muestras', load: () => import('./tubos/main.js') },
  med: { label: 'Administración de medicamentos', corto: 'Medicamentos', load: () => import('./med/main.js') },
};
const h = location.hash.slice(1).split('-')[0].toLowerCase();
const id = DEVICES[h] && !DEVICES[h].soon ? h : 'vvp';
const D = DEVICES[id];
document.body.dataset.device = id;
document.querySelector('#top .title b').textContent = D.label;
document.querySelector('#loading b').textContent = 'Atlas · ' + D.label;
document.title = 'Atlas virtual de dispositivos · ' + D.label;
const sel = document.querySelector('#devices');
sel.innerHTML = Object.entries(DEVICES).map(([k, d]) =>
  `<button class="dev ${k === id ? 'active' : ''}" data-d="${k}" ${d.soon ? 'disabled title="En preparación"' : ''}>${d.corto}${d.soon ? ' <small>pronto</small>' : ''}</button>`).join('');
sel.querySelectorAll('button').forEach(b => b.onclick = () => {
  if (b.disabled || b.dataset.d === id) return;
  location.hash = b.dataset.d;
});
window.addEventListener('hashchange', () => {
  if (isOwnWrite()) return;
  const nd = location.hash.slice(1).split('-')[0].toLowerCase();
  if ((DEVICES[nd] && !DEVICES[nd].soon ? nd : 'vvp') !== id) location.reload();
  else window.__atlas?.route?.();
});
D.load();
initPanelMode();
initClassMode();
