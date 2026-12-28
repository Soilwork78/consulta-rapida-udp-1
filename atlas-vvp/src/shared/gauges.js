// Indicadores didácticos en 3D, siempre visibles sobre la escena (depthTest off):
// transportador de ángulo (línea de referencia + arco + eje + rótulo) y rótulo de texto.
import * as THREE from 'three';

function textSprite(w = 300, h = 116) {
  const cv = document.createElement('canvas'); cv.width = w; cv.height = h;
  const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace;
  const spr = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, depthTest: false, transparent: true }));
  let key = '';
  function draw(big, sub, color = '#ffd166') {
    const k = big + '|' + sub + '|' + color; if (k === key) return; key = k;
    const c = cv.getContext('2d');
    c.clearRect(0, 0, w, h); c.fillStyle = 'rgba(12,18,32,0.9)'; c.beginPath(); c.roundRect(3, 3, w - 6, h - 6, 20); c.fill();
    c.strokeStyle = color; c.lineWidth = 4; c.stroke();
    c.textAlign = 'center';
    c.fillStyle = color; c.font = '700 ' + (sub ? 54 : 60) + 'px Inter, system-ui, sans-serif'; c.fillText(big, w / 2, sub ? 60 : 78);
    if (sub) { c.fillStyle = '#e8eef8'; c.font = '500 25px Inter, system-ui, sans-serif'; c.fillText(sub, w / 2, 96); }
    tex.needsUpdate = true;
  }
  spr.renderOrder = 21;
  return { spr, draw };
}

// Rótulo flotante (p. ej. "12 cm · introducidos"). size = alto en unidades de escena.
export function createBadge(size = 1) {
  const t = textSprite();
  t.spr.scale.set(size * 2.6, size, 1); t.spr.visible = false;
  return {
    sprite: t.spr,
    set(pos, big, sub, color) { t.spr.visible = true; t.spr.position.copy(pos); t.draw(big, sub, color); },
    hide() { t.spr.visible = false; },
  };
}

// Transportador en su plano local XY: la línea de referencia va por +X y el ángulo se abre hacia +Y.
// El que llama orienta y posiciona `group`. R = radio del arco.
export function createProtractor(R = 2.4, color = 0xffd166) {
  const group = new THREE.Group(); group.visible = false;
  const TB = R * 0.019;
  const yel = new THREE.MeshBasicMaterial({ color, depthTest: false, transparent: true });
  const wht = new THREE.MeshBasicMaterial({ color: 0xffffff, depthTest: false, transparent: true, opacity: 0.85 });
  for (let i = 0; i < 9; i++) { const d = new THREE.Mesh(new THREE.BoxGeometry(R * 0.175, TB * 1.6, TB * 1.6), wht); d.position.set(-R * 0.25 + i * R * 0.283, 0, 0); group.add(d); }
  const ax = new THREE.Mesh(new THREE.CylinderGeometry(TB, TB, 1, 8), yel); group.add(ax);
  const t = textSprite(); t.spr.scale.set(R * 0.73, R * 0.283, 1); group.add(t.spr);
  let arc = null, arcTh = -1;
  function set(th, sub) {
    group.visible = true;
    const r = th * Math.PI / 180;
    if (Math.abs(th - arcTh) > 0.2) {
      arcTh = th; if (arc) { group.remove(arc); arc.geometry.dispose(); }
      arc = new THREE.Mesh(new THREE.TorusGeometry(R, TB, 6, 48, Math.max(0.01, r)), yel); arc.renderOrder = 20; group.add(arc);
    }
    ax.position.set(Math.cos(r) * R * 1.42, Math.sin(r) * R * 1.42, 0); ax.scale.set(1, R * 2.83, 1); ax.rotation.z = r - Math.PI / 2;
    t.spr.position.set(Math.cos(r / 2) * (R + R * 0.62), Math.sin(r / 2) * (R + R * 0.3) + R * 0.12, 0);
    t.draw(Math.round(th) + '°', sub);
  }
  group.traverse(o => { o.renderOrder = 20; });
  return { group, set, hide() { group.visible = false; } };
}
