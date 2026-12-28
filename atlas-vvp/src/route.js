// Enlaces directos a una escena: #dispositivo-modo-paso-marca-calibre-extra
// (solo letras, dígitos y guiones: es lo único que la plataforma deja pasar en el hash).
export const ATLAS_URL = 'https://claude.ai/artifact/4RTkp9NGg8Ufu1Fy5kZVPb';

export function readRoute(dev) {
  const p = decodeURIComponent(location.hash.slice(1)).toLowerCase().split('-');
  if (p[0] !== dev) return {};
  return { mode: p[1], step: p[2], brand: p[3], size: p[4], x: p[5] };
}

let written = '';
export function writeRoute(parts) {
  while (parts.length && (parts[parts.length - 1] === undefined || parts[parts.length - 1] === '')) parts.pop();
  const h = '#' + parts.map(v => String(v ?? '')).join('-');
  if (location.hash === h) return;
  written = h;
  try { location.replace(h); } catch { /* sin hash: no importa */ }
}
export const isOwnWrite = () => location.hash === written;

export const PUBLIC_URL = 'https://atlas-dispositivos-enfermeria.vercel.app/';
// Dentro de Claude: enlace al artefacto (privado). En Vercel o sin conexión: enlace público.
const inClaude = /claude/.test(location.hostname);
export function linkFor() { return (inClaude ? ATLAS_URL : PUBLIC_URL) + location.hash; }

// Botón "copiar enlace a esta escena"
export function linkButtonHTML() {
  return `<button type="button" class="linkbtn" id="copyLink">Copiar enlace a esta escena</button>`;
}
export function bindLinkButton() {
  const b = document.getElementById('copyLink');
  if (!b) return;
  b.onclick = async () => {
    const url = linkFor();
    try { await navigator.clipboard.writeText(url); b.textContent = 'Enlace copiado ✓'; }
    catch { b.textContent = url; b.classList.add('raw'); }
    setTimeout(() => { b.textContent = 'Copiar enlace a esta escena'; b.classList.remove('raw'); }, 2600);
  };
}

// Trazabilidad: cuándo se contrastó el contenido con las fichas oficiales.
export const VERIFIED = "19, 20, 21 y 28-12-2026";
export const REVIEW = 'pendiente';
export const verifHTML = () => `<p class="verif">Guías y fichas técnicas verificadas el ${VERIFIED}. Revisión por par experto: ${REVIEW}.</p>`;
