// Anexo: árbol arterial y venoso en un cuerpo completo (posición anatómica, palmas hacia adelante).
// Coordenadas en cm: y hacia arriba (pies en 0), x hacia la izquierda del paciente, z hacia adelante.
// Trayectos esquemáticos según OpenStax Anatomy & Physiology 2e, cap. 20.5 (CC BY 4.0). Nombres según la Terminología Anatómica.

export const SRC = {
  openstax: 'https://openstax.org/books/anatomy-and-physiology-2e/pages/20-5-circulatory-pathways',
  ksl: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC12187494/',
  ins: 'https://pubmed.ncbi.nlm.nih.gov/38211609/',
};

export const MODES = [
  { id: 'cuerpo', label: 'Cuerpo completo', escala: '1 : 10', unidad: 'centímetros', pregunta: '¿Cómo sale la sangre del corazón y cómo vuelve?' },
  { id: 'cuello', label: 'Cuello y tórax', escala: '1 : 4', unidad: 'centímetros', pregunta: '¿Qué grandes vasos salen y llegan al corazón?' },
  { id: 'brazo', label: 'Miembro superior', escala: '1 : 3', unidad: 'centímetros', pregunta: '¿Qué vena elijo para un catéter o una muestra?' },
  { id: 'pierna', label: 'Miembro inferior', escala: '1 : 5', unidad: 'centímetros', pregunta: '¿Por dónde corren las safenas y los vasos femorales?' },
];

export const CAMS = {
  cuerpo: [[0, 95, 330], [0, 92, 0]],
  cuello: [[-18, 146, 92], [0, 141, 0]],
  brazo: [[-44, 110, 100], [-24, 111, 1]],
  pierna: [[-42, 48, 178], [-3, 47, 0]],
};

// ---- ayudas para ubicar puntos dentro del brazo y la pierna
const lerp = (a, b, t) => a + (b - a) * t;
function table(rows) { // [[k, ...vals]] ordenado por k
  return k => {
    if (k <= rows[0][0]) return rows[0].slice(1);
    for (let i = 0; i < rows.length - 1; i++) if (k <= rows[i + 1][0]) { const t = (k - rows[i][0]) / (rows[i + 1][0] - rows[i][0]); return rows[i].slice(1).map((v, j) => lerp(v, rows[i + 1][j + 1], t)); }
    return rows[rows.length - 1].slice(1);
  };
}
// brazo: eje del hombro (18; 145) a la muñeca (29; 86); radios lateral (ry) y anteroposterior (rz) según la altura
export const ARM = { y0: 145, y1: 86, x0: 18, x1: 29 };
export const armR = table([[86, 2.7, 1.9], [97, 3.6, 2.9], [106, 4.0, 3.3], [112, 4.0, 3.6], [125, 4.4, 4.2], [138, 4.9, 5.2], [145, 5.2, 5.6]]);
export const armX = y => lerp(ARM.x0, ARM.x1, (ARM.y0 - y) / (ARM.y0 - ARM.y1));
// u: −1 lateral … +1 medial; w: −1 posterior … +1 anterior
export function arm(sx, y, u, w, k = 0.9) {
  const [ry, rz] = armR(y); let a = u, b = w; const h = Math.hypot(a, b); if (h > 1) { a /= h; b /= h; }
  return [sx * (armX(y) - a * ry * k), y, b * rz * k];
}
// pierna: eje de la cadera (9,5; 90) a la rodilla (8; 48) y el tobillo (8; 6)
export const legX = table([[6, 8], [48, 8], [90, 9.5]]);
export const legR = table([[4, 3.0, 3.4], [9, 3.1, 3.5], [30, 5.0, 5.6], [42, 4.9, 5.2], [48, 4.9, 5.0], [60, 6.2, 6.6], [72, 7.4, 7.8], [84, 8.6, 8.8], [90, 9.2, 9.4]]);
export function leg(sx, y, u, w, k = 0.9) {
  const [ry, rz] = legR(y); let a = u, b = w; const h = Math.hypot(a, b); if (h > 1) { a /= h; b /= h; }
  return [sx * (legX(y) - a * ry * k), y, b * rz * k];
}

// ---- vasos
// t: 'a' arteria | 'v' vena; side: 'mid' | 'bi' (puntos del lado derecho, sx = −1) | 'R' | 'L'
// p(sx) devuelve los puntos en el sentido del flujo: arterias desde el corazón, venas hacia el corazón.
// r: radio inicial y final en cm. reg: región para mostrar el nombre. sup: vena superficial.
const S = sx => sx; // legibilidad
export const VESSELS = [
  // --- arterias del tronco
  { id: 'aoasc', t: 'a', n: 'Aorta ascendente', side: 'mid', r: [1.4, 1.35], reg: ['cuerpo', 'cuello'], major: true, p: () => [[0.4, 127, 4.2], [0.3, 131, 4.4], [0.3, 135, 4]] },
  { id: 'arco', t: 'a', n: 'Arco aórtico', side: 'mid', r: [1.3, 1.2], reg: ['cuello'], p: () => [[0.3, 135, 4], [0.6, 138.6, 3], [2, 140.2, 1], [3.4, 139.2, -1.4], [3.9, 136.5, -3.3]] },
  { id: 'aotor', t: 'a', n: 'Aorta torácica', side: 'mid', r: [1.15, 1.05], reg: ['cuerpo', 'cuello'], major: true, p: () => [[3.9, 136.5, -3.3], [3.4, 127, -5.4], [2.2, 117, -5.4], [1.4, 112, -4.8]] },
  { id: 'aoabd', t: 'a', n: 'Aorta abdominal', side: 'mid', r: [1.0, 0.85], reg: ['cuerpo'], major: true, p: () => [[1.4, 112, -4.8], [1, 105, -4.2], [0.5, 97, -3]] },
  { id: 'tbc', t: 'a', n: 'Tronco braquiocefálico', lab: 0.15, side: 'mid', r: [0.6, 0.55], reg: ['cuello'], p: () => [[0.3, 139.3, 2.6], [-1.6, 141.6, 1.8], [-3, 143, 1]] },
  { id: 'ccd', t: 'a', n: 'Arteria carótida común', side: 'R', r: [0.37, 0.35], reg: ['cuello'], p: () => [[-3, 143, 1], [-3.2, 149, 2], [-3.3, 155, 2.2]] },
  { id: 'cci', t: 'a', n: 'Arteria carótida común', side: 'L', r: [0.37, 0.35], reg: [], p: () => [[1.4, 140.2, 0.8], [2.6, 145, 1.4], [3.3, 155, 2.2]] },
  { id: 'cint', t: 'a', n: 'Arteria carótida interna', side: 'bi', r: [0.28, 0.25], reg: ['cuello'], p: sx => [[sx * 3.3, 155, 2.2], [sx * 3.6, 159.5, 0.6], [sx * 3.8, 164, -0.6]] },
  { id: 'cext', t: 'a', n: 'Arteria carótida externa', side: 'bi', r: [0.24, 0.18], reg: ['cuello'], p: sx => [[sx * 3.3, 155, 2.2], [sx * 4.2, 159, 3.4], [sx * 5.2, 163, 3.6], [sx * 6.3, 167.5, 1.4]] },
  { id: 'subd', t: 'a', n: 'Arteria subclavia', side: 'R', r: [0.48, 0.44], reg: ['cuello', 'brazo'], p: () => [[-3, 143, 1], [-6, 145.6, 0.6], [-9, 146.6, 0.3], [-14, 145.6, 0]] },
  { id: 'subi', t: 'a', n: 'Arteria subclavia', side: 'L', r: [0.48, 0.44], reg: [], p: () => [[3, 140.2, -0.9], [5, 144.2, -0.2], [9, 146.6, 0.3], [14, 145.6, 0]] },
  { id: 'vert', t: 'a', n: 'Arteria vertebral', side: 'bi', r: [0.2, 0.18], reg: ['cuello'], p: sx => [[sx * 6.5, 146.4, 0], [sx * 3.6, 151, -2.4], [sx * 2.8, 158, -2.8], [sx * 2.4, 164, -2.6]] },
  { id: 'axa', t: 'a', n: 'Arteria axilar', side: 'bi', r: [0.42, 0.38], reg: ['brazo'], p: sx => [[sx * 14, 145.6, 0], [sx * 16.6, 142.5, 0.2], arm(sx, 138, 0.55, 0.15)] },
  { id: 'braq', t: 'a', n: 'Arteria braquial', side: 'bi', r: [0.3, 0.24], reg: ['brazo'], p: sx => [arm(sx, 138, 0.55, 0.15), arm(sx, 126, 0.5, 0.35), arm(sx, 117, 0.3, 0.6), arm(sx, 111.5, 0.12, 0.72)] },
  { id: 'rad', t: 'a', n: 'Arteria radial', side: 'bi', r: [0.17, 0.14], reg: ['brazo'], p: sx => [arm(sx, 111.5, 0.12, 0.72), arm(sx, 104, -0.35, 0.6), arm(sx, 95, -0.6, 0.6), arm(sx, 87.5, -0.68, 0.72)] },
  { id: 'cub', t: 'a', n: 'Arteria cubital (ulnar)', side: 'bi', r: [0.18, 0.15], reg: ['brazo'], p: sx => [arm(sx, 111.5, 0.12, 0.72), arm(sx, 106, 0.45, 0.35), arm(sx, 96, 0.6, 0.4), arm(sx, 87.5, 0.62, 0.62)] },
  { id: 'celi', t: 'a', n: 'Tronco celíaco', side: 'mid', r: [0.38, 0.32], reg: ['cuerpo'], p: () => [[1.3, 111.4, -4.2], [1.4, 111.8, -1.4]] },
  { id: 'mess', t: 'a', n: 'Arteria mesentérica superior', side: 'mid', r: [0.36, 0.28], reg: ['cuerpo'], p: () => [[1.1, 109.8, -4], [0.9, 108, -1], [0.3, 101, 1.2]] },
  { id: 'ren', t: 'a', n: 'Arteria renal', side: 'bi', r: [0.32, 0.28], reg: ['cuerpo'], p: sx => [[1, 107.4, -4.3], [sx * 3.5, 107.2, -4.8], [sx * 5.6, 106.8, -4.6]] },
  { id: 'mesi', t: 'a', n: 'Arteria mesentérica inferior', side: 'mid', r: [0.22, 0.18], reg: [], p: () => [[0.8, 100.5, -3.4], [1.8, 98, -1.8], [3, 94.5, -1.2]] },
  { id: 'ilc', t: 'a', n: 'Arteria ilíaca común', side: 'bi', r: [0.58, 0.52], reg: ['cuerpo', 'pierna'], p: sx => [[0.5, 97, -3], [sx * 3, 93.8, -2.8], [sx * 6.3, 88.8, -1.6]] },
  { id: 'ili', t: 'a', n: 'Arteria ilíaca interna', side: 'bi', r: [0.32, 0.26], reg: ['pierna'], p: sx => [[sx * 6.3, 88.8, -1.6], [sx * 5.8, 85, -3.6], [sx * 5.2, 81.5, -5]] },
  { id: 'ile', t: 'a', n: 'Arteria ilíaca externa', side: 'bi', r: [0.47, 0.44], reg: ['pierna'], p: sx => [[sx * 6.3, 88.8, -1.6], [sx * 8, 85, 0.8], leg(sx, 80.5, 0.02, 0.88)] },
  { id: 'fem', lab: 0.62, t: 'a', n: 'Arteria femoral', side: 'bi', r: [0.44, 0.36], reg: ['cuerpo', 'pierna'], p: sx => [leg(sx, 80.5, 0.02, 0.88), leg(sx, 72, 0.25, 0.65), leg(sx, 63, 0.5, 0.25), leg(sx, 57, 0.4, -0.35)] },
  { id: 'femp', t: 'a', n: 'Arteria femoral profunda', side: 'bi', r: [0.32, 0.24], reg: ['pierna'], p: sx => [leg(sx, 76.5, 0.05, 0.72), leg(sx, 70, -0.15, 0.2), leg(sx, 60, -0.05, -0.35)] },
  { id: 'popa', t: 'a', n: 'Arteria poplítea', side: 'bi', r: [0.32, 0.28], reg: ['pierna'], p: sx => [leg(sx, 57, 0.4, -0.35), leg(sx, 50, 0.12, -0.55), leg(sx, 42.5, 0, -0.5)] },
  { id: 'tiba', t: 'a', n: 'Arteria tibial anterior', side: 'bi', r: [0.2, 0.15], reg: ['pierna'], p: sx => [leg(sx, 42.5, 0, -0.5), leg(sx, 40, -0.3, 0.1), leg(sx, 30, -0.3, 0.55), leg(sx, 9, -0.05, 0.78)] },
  { id: 'pedia', t: 'a', n: 'Arteria dorsal del pie (pedia)', side: 'bi', r: [0.15, 0.12], reg: ['pierna'], p: sx => [leg(sx, 9, -0.05, 0.78), [sx * 8.1, 5.2, 5.2], [sx * 7.6, 3.6, 10]] },
  { id: 'tibp', t: 'a', n: 'Arteria tibial posterior', side: 'bi', r: [0.2, 0.16], reg: ['pierna'], p: sx => [leg(sx, 42.5, 0, -0.5), leg(sx, 34, 0.2, -0.5), leg(sx, 20, 0.45, -0.45), leg(sx, 8, 0.8, -0.35)] },
  { id: 'pero', lab: 0.75, t: 'a', n: 'Arteria peronea (fibular)', side: 'bi', r: [0.17, 0.13], reg: ['pierna'], p: sx => [leg(sx, 38.5, 0.05, -0.5), leg(sx, 28, -0.35, -0.45), leg(sx, 12, -0.5, -0.35)] },

  // --- venas
  { id: 'vcs', t: 'v', n: 'Vena cava superior', side: 'mid', r: [1.0, 1.05], reg: ['cuerpo', 'cuello'], major: true, p: () => [[-2.6, 140.4, 2.6], [-2.8, 134, 3], [-2.5, 128.5, 3.2]] },
  { id: 'bcd', t: 'v', n: 'Vena braquiocefálica', lab: 0, side: 'R', r: [0.65, 0.75], reg: ['cuello'], p: () => [[-4.6, 143.6, 1.6], [-3.6, 142, 2.2], [-2.6, 140.4, 2.6]] },
  { id: 'bci', t: 'v', n: 'Vena braquiocefálica', side: 'L', r: [0.65, 0.75], reg: [], p: () => [[4.6, 143.6, 1.6], [2, 142.6, 3], [-0.6, 141.4, 3.1], [-2.6, 140.4, 2.6]] },
  { id: 'yugi', t: 'v', n: 'Vena yugular interna', side: 'bi', r: [0.5, 0.6], reg: ['cuello'], p: sx => [[sx * 4.4, 164, -0.9], [sx * 4.8, 159, 1], [sx * 4.8, 152, 2], [sx * 4.6, 143.6, 1.6]] },
  { id: 'yuge', t: 'v', n: 'Vena yugular externa', side: 'bi', r: [0.22, 0.28], reg: ['cuello'], sup: true, p: sx => [[sx * 7, 166, 0.2], [sx * 6.8, 160, 2.6], [sx * 6.6, 152, 3.1], [sx * 7.6, 146.5, 2.4], [sx * 8.4, 145.4, 1.8]] },
  { id: 'subv', t: 'v', n: 'Vena subclavia', side: 'bi', r: [0.55, 0.6], reg: ['cuello', 'brazo'], p: sx => [[sx * 14, 145, 0.8], [sx * 10, 145.4, 1.8], [sx * 7, 144.8, 2], [sx * 4.6, 143.6, 1.6]] },
  { id: 'axv', t: 'v', n: 'Vena axilar', side: 'bi', r: [0.5, 0.55], reg: ['brazo'], p: sx => [arm(sx, 138.5, 0.65, 0.05), [sx * 16.8, 142.4, 0.2], [sx * 14, 145, 0.8]] },
  { id: 'braqv', t: 'v', n: 'Venas braquiales', side: 'bi', r: [0.2, 0.26], reg: ['brazo'], p: sx => [arm(sx, 111.5, 0.32, 0.6), arm(sx, 120, 0.5, 0.45), arm(sx, 132, 0.66, 0.22), arm(sx, 138.5, 0.65, 0.05)] },
  { id: 'cef', t: 'v', n: 'Vena cefálica', side: 'bi', r: [0.17, 0.3], reg: ['brazo'], sup: true, p: sx => [[sx * 31.6, 83.6, -0.9], arm(sx, 87.5, -0.85, -0.2, 1), arm(sx, 94, -0.9, 0.5, 1), arm(sx, 102, -0.82, 0.8, 1), arm(sx, 109.5, -0.72, 0.9, 1), arm(sx, 120, -0.6, 0.92, 1), arm(sx, 132, -0.45, 0.95, 1), [sx * 17.4, 142, 4.6], [sx * 15.4, 144.4, 2.8], [sx * 14, 145, 0.8]] },
  { id: 'bas', t: 'v', n: 'Vena basílica', side: 'bi', r: [0.18, 0.34], reg: ['brazo'], sup: true, p: sx => [[sx * 27, 83.6, -0.9], arm(sx, 87.5, 0.85, -0.3, 1), arm(sx, 95, 0.9, 0.35, 1), arm(sx, 104, 0.85, 0.72, 1), arm(sx, 112, 0.75, 0.88, 1), arm(sx, 120, 0.72, 0.6, 1), arm(sx, 127, 0.7, 0.25), arm(sx, 135, 0.68, 0.1), arm(sx, 138.5, 0.65, 0.05)] },
  { id: 'medc', lab: 0.85, t: 'v', n: 'Vena mediana cubital', side: 'bi', r: [0.26, 0.28], reg: ['brazo'], sup: true, p: sx => [arm(sx, 109.5, -0.72, 0.9, 1), arm(sx, 111, -0.05, 1, 1.0), arm(sx, 112.3, 0.75, 0.88, 1)] },
  { id: 'meda', lab: 0.3, t: 'v', n: 'Vena mediana antebraquial', side: 'bi', r: [0.13, 0.17], reg: ['brazo'], sup: true, p: sx => [arm(sx, 88.5, 0.05, 1, 1), arm(sx, 97, 0.02, 1, 1), arm(sx, 105, 0.05, 1, 1), arm(sx, 111, -0.02, 1, 1)] },
  { id: 'dors', t: 'v', n: 'Red venosa dorsal de la mano', side: 'bi', r: [0.12, 0.15], reg: ['brazo'], sup: true, net: true, p: sx => [[sx * 27, 83.6, -0.9], [sx * 27.6, 80.2, -1.5], [sx * 29.4, 78.6, -1.7], [sx * 31.2, 80.2, -1.5], [sx * 31.6, 83.6, -0.9]] },
  { id: 'vci', t: 'v', n: 'Vena cava inferior', side: 'mid', r: [1.1, 1.3], reg: ['cuerpo'], major: true, p: () => [[-1.8, 95.5, -2.4], [-2, 104, -3.4], [-2.2, 112, -3.2], [-2.4, 120, -0.2], [-2.1, 125, 2.4]] },
  { id: 'renv', t: 'v', n: 'Vena renal', side: 'bi', r: [0.42, 0.48], reg: [], p: sx => [[sx * 5.6, 106.4, -4.2], [sx * 3.5, 106.6, -3.6], [-2, 106.6, -3.2]] },
  { id: 'ilcv', t: 'v', n: 'Vena ilíaca común', side: 'bi', r: [0.62, 0.68], reg: ['pierna'], p: sx => [[sx * 6, 88.4, -2], [sx * 3.6, 92.6, -2.8], [-1.8, 95.5, -2.4]] },
  { id: 'iliv', t: 'v', n: 'Vena ilíaca interna', side: 'bi', r: [0.38, 0.42], reg: [], p: sx => [[sx * 4.8, 81.5, -5.4], [sx * 5.4, 85, -4], [sx * 6, 88.4, -2]] },
  { id: 'ilev', t: 'v', n: 'Vena ilíaca externa', side: 'bi', r: [0.52, 0.58], reg: ['pierna'], p: sx => [leg(sx, 80.5, 0.36, 0.84), [sx * 7.2, 85, 0.4], [sx * 6, 88.4, -2]] },
  { id: 'femv', lab: 0.2, t: 'v', n: 'Vena femoral', side: 'bi', r: [0.45, 0.52], reg: ['cuerpo', 'pierna'], p: sx => [leg(sx, 57, 0.52, -0.32), leg(sx, 63, 0.66, 0.2), leg(sx, 72, 0.52, 0.6), leg(sx, 80.5, 0.36, 0.84)] },
  { id: 'popv', lab: 0.2, t: 'v', n: 'Vena poplítea', side: 'bi', r: [0.36, 0.42], reg: ['pierna'], p: sx => [leg(sx, 42.5, 0.12, -0.55), leg(sx, 50, 0.25, -0.6), leg(sx, 57, 0.52, -0.32)] },
  { id: 'safm', t: 'v', n: 'Vena safena mayor', side: 'bi', r: [0.18, 0.3], reg: ['cuerpo', 'pierna'], sup: true, p: sx => [[sx * 6.6, 3.2, 7], leg(sx, 8, 0.85, 0.55, 1), leg(sx, 20, 0.95, 0.35, 1), leg(sx, 35, 0.97, 0, 1), leg(sx, 48, 0.95, -0.3, 1), leg(sx, 60, 0.95, 0.05, 1), leg(sx, 71, 0.85, 0.55, 1), leg(sx, 78, 0.55, 0.88, 1), leg(sx, 79.6, 0.4, 0.86)] },
  { id: 'safn', lab: 0.3, t: 'v', n: 'Vena safena menor', side: 'bi', r: [0.15, 0.2], reg: ['pierna'], sup: true, p: sx => [leg(sx, 7, -0.9, -0.55, 1), leg(sx, 15, -0.6, -0.85, 1), leg(sx, 28, -0.15, -1, 1), leg(sx, 40, 0.02, -1, 1), leg(sx, 46, 0.12, -0.8), leg(sx, 48, 0.2, -0.62)] },
];

// Ficha de cada vaso: recorrido breve y, en algunos, su relevancia para la enfermería.
export const INFO = {
  aoasc: { d: 'Sale del ventrículo izquierdo. De su raíz nacen las arterias coronarias.' },
  arco: { d: 'Da tres ramas: tronco braquiocefálico, carótida común izquierda y subclavia izquierda.' },
  aotor: { d: 'Baja por el mediastino posterior, a la izquierda de la columna, hasta el diafragma.' },
  aoabd: { d: 'Desde el diafragma hasta la 4.ª vértebra lumbar, donde se divide en las dos ilíacas comunes.' },
  tbc: { d: 'Solo existe a la derecha: se divide en carótida común y subclavia derechas.' },
  ccd: { d: 'Sube por el cuello junto a la yugular interna. A la altura del borde superior del cartílago tiroides se divide en interna y externa.', c: 'Su pulso se palpa a un lado de la tráquea. Se palpa un lado a la vez.' },
  cci: { d: 'Nace directo del arco aórtico.' },
  cint: { d: 'Irriga el encéfalo y el ojo. No da ramas en el cuello.' },
  cext: { d: 'Irriga la cara, el cuero cabelludo y el cuello.' },
  subd: { d: 'Pasa sobre la primera costilla y desde ahí se llama axilar.' },
  subi: { d: 'Nace directo del arco aórtico.' },
  vert: { d: 'Nace de la subclavia y sube por los agujeros de las vértebras cervicales hasta el cráneo.' },
  axa: { d: 'Desde la primera costilla hasta el borde inferior del redondo mayor, donde pasa a ser braquial.' },
  braq: { d: 'Baja por la cara medial del brazo. En el pliegue del codo queda bajo la aponeurosis del bíceps, junto al nervio mediano, y se divide en radial y cubital.', c: 'Es la arteria que se ausculta al tomar la presión arterial. Por estar en la parte medial del pliegue, la vena basílica es la última opción para puncionar.' },
  rad: { d: 'Corre por el lado del pulgar del antebrazo.', c: 'Su pulso se palpa en la muñeca, lateral. Es el sitio habitual para la punción arterial (gases en sangre).' },
  cub: { d: 'Corre por el lado del meñique del antebrazo y forma con la radial los arcos palmares.' },
  celi: { d: 'Primera rama ventral de la aorta abdominal: irriga estómago, hígado, bazo y páncreas.' },
  mess: { d: 'Irriga el intestino delgado y la mitad derecha del colon.' },
  ren: { d: 'Lleva a cada riñón cerca de una quinta parte del gasto cardíaco.' },
  mesi: { d: 'Irriga la mitad izquierda del colon y el recto superior.' },
  ilc: { d: 'Se divide en ilíaca interna (pelvis) e ilíaca externa (pierna).' },
  ili: { d: 'Irriga los órganos de la pelvis, el periné y los glúteos.' },
  ile: { d: 'Bajo el ligamento inguinal pasa a llamarse femoral.' },
  fem: { d: 'Baja por el muslo y atraviesa el hiato del aductor para llegar detrás de la rodilla.', c: 'En la ingle, de lateral a medial: nervio, arteria y vena femorales. Su pulso se palpa bajo el punto medio del ligamento inguinal.' },
  femp: { d: 'Principal irrigación de los músculos del muslo.' },
  popa: { d: 'Detrás de la rodilla. Se divide en tibial anterior y tibial posterior.', c: 'Su pulso se palpa en el hueco poplíteo con la rodilla un poco flexionada.' },
  tiba: { d: 'Pasa al compartimento anterior de la pierna y continúa como arteria dorsal del pie.' },
  pedia: { d: 'Recorre el dorso del pie.', c: 'Su pulso (pedio) se palpa en el dorso del pie, lateral al tendón del extensor largo del dedo gordo.' },
  tibp: { d: 'Baja por el compartimento posterior y pasa detrás del maléolo medial.', c: 'Su pulso se palpa detrás del maléolo medial.' },
  pero: { d: 'Rama de la tibial posterior; irriga el compartimento lateral.' },
  vcs: { d: 'Recibe la sangre de la cabeza, el cuello y los brazos y la lleva a la aurícula derecha.' },
  bcd: { d: 'Se forma por la unión de la yugular interna y la subclavia.' },
  bci: { d: 'Más larga que la derecha: cruza por delante de las ramas del arco aórtico.' },
  yugi: { d: 'Drena el encéfalo. Baja junto a la carótida común.' },
  yuge: { d: 'Superficial: cruza el músculo esternocleidomastoideo y termina en la subclavia.', c: 'Se ingurgita (se llena y se ve) cuando sube la presión venosa central.' },
  subv: { d: 'Continuación de la axilar; tras unirse con la yugular interna forma la braquiocefálica.' },
  axv: { d: 'Se forma donde la basílica se une a las venas braquiales.' },
  braqv: { d: 'Venas profundas: acompañan a la arteria braquial, una a cada lado.' },
  cef: { d: 'Superficial. Nace del lado del pulgar de la red dorsal de la mano, sube por la cara lateral del antebrazo y del brazo, y desemboca en la axilar.', c: 'Segunda opción para la toma de muestras. En el antebrazo es buena para un catéter periférico: recta y lejos de las articulaciones.' },
  bas: { d: 'Superficial. Nace del lado del meñique de la red dorsal, sube por la cara medial y a mitad del brazo se hace profunda.', c: 'Última opción para la toma de muestras: en el pliegue del codo corre cerca de la arteria braquial y del nervio mediano.' },
  medc: { d: 'Une la cefálica con la basílica por delante del pliegue del codo.', c: 'Primera opción para la toma de muestras: superficial, gruesa y fija. La aponeurosis del bíceps la separa de la arteria braquial y del nervio mediano.', go: [['Toma de muestras', '#tubos-tecnica-1'], ['Instalar una VVP', '#vvp-tecnica-1']] },
  meda: { d: 'Sube por el centro de la cara anterior del antebrazo. Su trayecto varía mucho entre personas.' },
  dors: { d: 'Red de venas en el dorso de la mano: de ella nacen la cefálica y la basílica.', c: 'Sitio accesible para un catéter periférico. En adultos, las normas INS 2024 prefieren las venas del antebrazo: el catéter dura más y molesta menos. Evitar las zonas de flexión.', go: [['Instalar una VVP', '#vvp-tecnica-1']] },
  vci: { d: 'Sube a la derecha de la aorta y lleva a la aurícula derecha la sangre del abdomen y las piernas.' },
  renv: { d: 'La izquierda es más larga: cruza por delante de la aorta.' },
  ilcv: { d: 'Las dos se unen a la derecha de la línea media para formar la vena cava inferior.' },
  iliv: { d: 'Drena la pelvis.' },
  ilev: { d: 'Continuación de la femoral sobre el ligamento inguinal.' },
  femv: { d: 'Vena profunda del muslo; acompaña a la arteria femoral por su lado medial.', c: 'En la ingle queda medial a la arteria femoral.' },
  popv: { d: 'Vena profunda detrás de la rodilla; recibe a la safena menor.' },
  safm: { d: 'La vena más larga del cuerpo. Pasa por delante del maléolo medial, sube por la cara medial de la pierna y del muslo y desemboca en la femoral, bajo la ingle.' },
  safn: { d: 'Pasa detrás del maléolo lateral, sube por la línea media de la pantorrilla y desemboca en la poplítea.' },
  corazon: { d: 'Bomba doble: el lado derecho envía la sangre a los pulmones y el izquierdo al resto del cuerpo.' },
};

// Accesos para técnicas: un anillo en la escena que lleva a la escena inmersiva.
export const SPOTS = [
  { id: 'fosa', n: 'Pliegue del codo', vessel: 'medc', at: sx => [sx * 24.3, 111, 3.6], go: '#tubos-tecnica-1', t: 'Toma de muestras' },
  { id: 'ante', n: 'Antebrazo', vessel: 'cef', at: sx => [sx * 28.3, 100, 2.8], go: '#vvp-tecnica-1', t: 'Instalar una VVP' },
];

export const DISCLAIMER = 'Modelo esquemático con fines educativos: trayectos simplificados de un adulto en posición anatómica, con calibres aumentados para que se vean. La anatomía venosa superficial varía mucho entre personas. Nombres según la Terminología Anatómica.';
