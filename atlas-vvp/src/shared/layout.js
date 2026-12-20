// Área libre para la escena según el ancho y el modo clase (sin paneles).
export const isClass = () => document.body.classList.contains('clase');
export function viewLayout(w, h) {
  const cls = isClass();
  const left = cls ? 0 : w > 1180 ? 250 : w > 820 ? 70 : 0;
  const right = cls ? 0 : w > 820 ? 394 : 0;
  return { offX: (right - left) / 2, offY: cls ? 0 : (w > 820 ? 0 : h * 0.1), sig: w + 'x' + h + (cls ? 'c' : '') };
}
export function fitCamera(camera, w, h) {
  const L = viewLayout(w, h);
  camera.aspect = w / h;
  camera.zoom = Math.min(1, camera.aspect / 0.85);
  camera.setViewOffset(w, h, L.offX, L.offY, w, h);
  camera.updateProjectionMatrix();
}
