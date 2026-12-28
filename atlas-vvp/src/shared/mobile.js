// Teléfono: aviso opcional para girar la pantalla y menú de escenas siempre a la vista.
const KEY = 'atlas.girar';
export function initMobile() {
  const nav = document.querySelector('#nav');
  const show = () => {
    const a = nav.querySelector('.mode.active');
    if (a && nav.scrollWidth > nav.clientWidth) nav.scrollLeft = a.offsetLeft - (nav.clientWidth - a.offsetWidth) / 2;
  };
  new MutationObserver(show).observe(nav, { childList: true, subtree: true, attributes: true, attributeFilter: ['class'] });
  window.addEventListener('resize', show); show();

  let seen = false;
  try { seen = !!localStorage.getItem(KEY); } catch { /* sin almacenamiento */ }
  const portrait = window.matchMedia('(max-width:600px) and (orientation:portrait) and (pointer:coarse)');
  if (seen || !portrait.matches) return;
  const el = document.createElement('div');
  el.id = 'girar'; el.setAttribute('role', 'status');
  el.innerHTML = '<svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><rect x="3" y="9" width="18" height="11" rx="2"/><path d="M8 5a6 6 0 0 1 8 0M16 2v3h-3"/></svg><span>Gira el teléfono para ver el dispositivo más grande.</span><button type="button" aria-label="Cerrar aviso">✕</button>';
  const close = () => { el.remove(); portrait.removeEventListener('change', close); try { localStorage.setItem(KEY, '1'); } catch { /* */ } };
  el.querySelector('button').onclick = close;
  portrait.addEventListener('change', close);
  document.body.appendChild(el);
}
