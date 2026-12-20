import * as THREE from 'three';
// Comparación lado a lado: apila dos modelos, encuadra la cámara y arma la tabla de diferencias.
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

export function stackPair(a, b, k = 1.25, pad = 5) {
  a.position.y = 0; b.position.y = 0;
  const ba = new THREE.Box3().setFromObject(a), bb = new THREE.Box3().setFromObject(b);
  const gap = Math.max(ba.max.y - ba.min.y, bb.max.y - bb.min.y) * k / 2 + pad;
  a.position.y = gap - (ba.min.y + ba.max.y) / 2;
  b.position.y = -gap - (bb.min.y + bb.max.y) / 2;
  b.position.x += -(bb.min.x + bb.max.x) / 2 + (ba.min.x + ba.max.x) / 2;
}
export function frame(obj, kx = 1.3, ky = 2.4, add = 24) {
  obj.updateMatrixWorld(true);
  const bb = new THREE.Box3().setFromObject(obj), c = bb.getCenter(new THREE.Vector3()), sz = bb.getSize(new THREE.Vector3());
  return [[c.x, c.y + sz.y * 0.08, Math.max(sz.x * kx, sz.y * ky) + add], [c.x, c.y, 0]];
}
// etiqueta sobre un objeto (posición local del objeto)
export function labelAbove(obj, html) {
  obj.updateMatrixWorld(true);
  const bb = new THREE.Box3().setFromObject(obj);
  const w = new THREE.Vector3(bb.min.x + (bb.max.x - bb.min.x) * 0.15, bb.max.y + (bb.max.y - bb.min.y) * 0.25 + 4, 0);
  const el = document.createElement('div'); el.className = 'lane-tag cmp'; el.innerHTML = html;
  return { el, obj, off: obj.worldToLocal(w) };
}
export function compareCardHTML({ key, title, none, opts, cur, heads, rows, note }) {
  let h = `<div class="card cmpcard"><div class="eyebrow">${esc(title)}</div><div class="chips" data-cmp="${key}"><button data-v="" class="${!cur ? 'active' : ''}">${esc(none)}</button>${opts.map(([v, l]) => `<button data-v="${esc(v)}" class="${cur === v ? 'active' : ''}">${esc(l)}</button>`).join('')}</div>`;
  if (cur && rows) {
    h += `<table class="cmpt"><thead><tr><th></th><th>${esc(heads[0])}</th><th>${esc(heads[1])}</th></tr></thead><tbody>${rows.map(([k, a, b]) => `<tr class="${a !== b ? 'diff' : ''}"><th>${esc(k)}</th><td>${esc(a)}</td><td>${esc(b)}</td></tr>`).join('')}</tbody></table>`;
    if (note) h += `<p class="small">${esc(note)}</p>`;
  }
  return h + '</div>';
}
export function bindCompare(onPick) {
  document.querySelectorAll('#panelBody [data-cmp] button').forEach(b => b.onclick = () => onPick(b.closest('[data-cmp]').dataset.cmp, b.dataset.v || null));
}
