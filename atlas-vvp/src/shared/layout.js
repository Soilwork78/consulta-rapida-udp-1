// Área libre para la escena según el ancho y el modo clase (sin paneles).
export const isClass = () => document.body.classList.contains('clase');
// Celular en horizontal: poca altura y más ancho que alto.
export const isLandscapePhone = (w, h) => h <= 520 && w > h;
export function viewLayout(w, h) {
  const cls = isClass();
  const col = document.body.classList.contains('panel-collapsed');
  if (!cls && isLandscapePhone(w, h)) {
    const right = col ? 44 : Math.min(w * 0.42, 360) + 12;
    return { offX: (right - 46) / 2, offY: -10, free: (w - right - 46) / h, sig: w + 'x' + h + 'L' + (col ? 'k' : '') };
  }
  const left = cls ? 0 : w > 1180 ? 250 : w > 820 ? 70 : 0;
  const right = cls || (col && w > 820) ? 0 : w > 1366 ? 394 : w > 820 ? 344 : 0;
  return { offX: (right - left) / 2, offY: cls ? 0 : (w > 820 ? 0 : h * 0.1), free: (w - left - right) / h, sig: w + 'x' + h + (cls ? 'c' : '') + (col ? 'k' : '') };
}
export function fitCamera(camera, w, h) {
  const L = viewLayout(w, h);
  camera.aspect = w / h;
  // El encuadre depende del ancho libre (sin menú ni panel), no del ancho total.
  camera.zoom = Math.min(1, L.free / 1.15);
  camera.setViewOffset(w, h, L.offX, L.offY, w, h);
  camera.updateProjectionMatrix();
}
// Distancia de cámara para que un objeto de ancho `size` quepa en el ancho libre.
export function fitDistance(camera, w, h, size, margin = 1.14) {
  const half = Math.tan(camera.fov * Math.PI / 360) / Math.min(1, viewLayout(w, h).free / 1.15);
  return (size * margin) / (2 * half * viewLayout(w, h).free);
}
