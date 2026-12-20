// Biblioteca de materiales: los mismos polímeros y metales aparecen en distintos dispositivos.
// Las cadenas causales vienen de los módulos de cada dispositivo (ya verificadas); aquí se comparan.
import { MOLECULES as VM } from '../vvp/data.js';
import { MOLECULES as FM } from '../foley/data.js';

export const PVC = {
  nombre: 'PVC plastificado (policloruro de vinilo)',
  sub: 'Cadenas –CH₂–CHCl– rígidas por sí solas; el plastificante (ámbar) se mete entre ellas y las separa. Mueve el control (tiempo).',
  cadena: [
    ['Molécula', 'El cloro de cada unidad hace que las cadenas de PVC se atraigan y queden rígidas. Un plastificante (históricamente DEHP, un ftalato) se intercala entre ellas y las separa: así el tubo se vuelve flexible.'],
    ['Propiedad', 'El plastificante no está unido químicamente al PVC: migra hacia afuera con el tiempo y el uso. Sin plastificante, el PVC es rígido (es el mismo polímero de las cañerías). Si lo pierde, el tubo tiende a endurecerse; cuánto y en cuánto tiempo depende de cada producto.'],
    ['Diseño', 'Por eso el PVC se clasifica para uso de corta duración (SNG de descompresión, tubuladuras) y el poliuretano para larga duración. Hay PVC con plastificantes alternativos ("sin DEHP").'],
    ['Cuerpo', 'Un tubo que se endurece roza y presiona más la mucosa. El DEHP que migra puede llegar al paciente: la FDA (2002) recomendó limitar la exposición de recién nacidos y fetos masculinos, y el comité científico de la UE (SCENIHR) evaluó el riesgo en neonatos.'],
    ['Clínica', 'Manda el plazo de recambio del fabricante. Si el envase no lo indica, la guía del Royal Children’s Hospital de Melbourne sugiere un máximo de 4 semanas para el PVC y de 8 semanas para el poliuretano. Revisar la mucosa nasal en cada turno.'],
  ],
};

const LINK_VVP = k => ({ label: 'VVP · escala molecular', hash: `vvp-molecular-${k}` });
const LINK_FOL = k => ({ label: 'Foley · escala molecular', hash: `foley-molecular-${k}` });
const LINK_SNG = k => ({ label: 'SNG · escala molecular', hash: `sng-molecular-${k}` });

// rig37: comportamiento mecánico a temperatura corporal
export const MATERIALS = [
  { id: 'pu', src: 'vvp', kind: 'pu', mol: VM.pu, corto: 'Poliuretano', donde: ['VVP', 'SNG'], rol: 'Cánula de VVP; sondas finas de alimentación',
    rig37: 'Se ablanda (termosensible)', ventaja: 'Rígido al entrar, blando dentro del cuerpo; pared delgada y lumen mayor', limite: 'Requiere técnica: se acoda si se fuerza antes de ablandarse', links: [LINK_VVP('pu'), LINK_SNG('pu')] },
  { id: 'fep', src: 'vvp', kind: 'fep', mol: VM.fep, corto: 'FEP (Teflon®)', donde: ['VVP'], rol: 'Cánula de algunas VVP',
    rig37: 'Sigue rígido', ventaja: 'Superficie muy lisa: entra con poca fricción', limite: 'No se ablanda: roza más el endotelio (flebitis mecánica)', links: [LINK_VVP('fep')] },
  { id: 'acero', src: 'vvp', kind: 'steel', mol: VM.steel, corto: 'Acero inoxidable', donde: ['VVP'], rol: 'Aguja introductora',
    rig37: 'Rígido', ventaja: 'Bisel afilado y capa pasiva de óxido de cromo que resiste la corrosión', limite: 'Cortopunzante: por eso las agujas actuales tienen seguridad pasiva', links: [LINK_VVP('steel')] },
  { id: 'silicona', src: 'foley', kind: 'pdms', mol: FM.pdms, corto: 'Silicona (PDMS)', donde: ['Foley', 'VVP', 'SNG'], rol: 'Foley 100 % silicona; septum y lubricante de la VVP; algunas SNG de descompresión (Salem Sump™ de silicona)',
    rig37: 'Blanda a cualquier temperatura', ventaja: 'Biocompatible, sin proteínas de látex; pared fina en la Foley', limite: 'Deja pasar agua lentamente: el balón pierde volumen con los días', links: [LINK_FOL('pdms'), LINK_VVP('pdms'), LINK_SNG('pdms')] },
  { id: 'latex', src: 'foley', kind: 'latex', mol: FM.latex, corto: 'Látex natural', donde: ['Foley'], rol: 'Cuerpo y balón de Foley recubiertas',
    rig37: 'Elástico', ventaja: 'Gran elasticidad: balón confiable y bajo costo', limite: 'Alergia a proteínas del látex; la vaselina lo debilita', links: [LINK_FOL('latex')] },
  { id: 'hidrogel', src: 'foley', kind: 'hidrogel', mol: FM.hidrogel, corto: 'Hidrogel', donde: ['Foley'], rol: 'Recubrimiento de Foley de látex',
    rig37: 'Se hidrata y se vuelve resbaladizo', ventaja: 'Superficie más suave sobre la mucosa', limite: 'Es una capa: si se daña, queda expuesto el material de abajo', links: [LINK_FOL('hidrogel')] },
  { id: 'plata', src: 'foley', kind: 'plata', mol: FM.plata, corto: 'Plata y metales nobles', donde: ['Foley'], rol: 'Recubrimiento antimicrobiano',
    rig37: 'Capa metálica muy fina', ventaja: 'Libera iones que dificultan la adhesión bacteriana', limite: 'Baja la bacteriuria, pero no se ha demostrado de forma consistente que baje la ITU sintomática', links: [LINK_FOL('plata')] },
  { id: 'pvc', src: 'foley', kind: 'pvc', mol: PVC, corto: 'PVC plastificado', donde: ['SNG'], rol: 'SNG de descompresión (Levin, Salem); tubuladuras',
    rig37: 'Flexible mientras conserva el plastificante', ventaja: 'Barato, transparente y firme para calibres grandes', limite: 'El plastificante migra: tiende a endurecerse; uso de corta duración', links: [LINK_SNG('pvc')] },
];

export const LEGENDS = {
  pu: [['#6b7280', 'C'], ['#ef4444', 'O'], ['#3b82f6', 'N'], ['#f1f5f9', 'H'], ['#7dd3fc', '··· puente de H'], ['#ef4444', 'H₂O (37 °C)']],
  fep: [['#6b7280', 'C'], ['#7ee2a8', 'F']],
  steel: [['#9ca3af', 'Fe'], ['#5fa58c', 'Cr'], ['#d8d4c8', 'Ni'], ['#ef4444', 'O (capa Cr₂O₃)']],
  pdms: [['#e0b03a', 'Si'], ['#ef4444', 'O'], ['#6b7280', 'C (metilo)'], ['#f1f5f9', 'H']],
  hidrogel: [['#6b7280', 'C'], ['#ef4444', 'O'], ['#f1f5f9', 'H'], ['#ef4444', 'H₂O atrapada']],
  plata: [['#d9dde3', 'Ag'], ['#f5b82e', 'Au'], ['#8b95a5', 'Pd'], ['#e0f2fe', 'Ag⁺'], ['#22c55e', 'bacteria']],
  latex: [['#6b7280', 'C'], ['#f1f5f9', 'H'], ['#facc15', 'S (puente)'], ['#fb923c', 'proteína']],
  pvc: [['#6b7280', 'C'], ['#22c55e', 'Cl'], ['#f1f5f9', 'H'], ['#f59e0b', 'plastificante'], ['#ef4444', 'O']],
};

export const PATTERNS = [
  ['Rígido para entrar, blando para quedarse', 'La aguja de acero abre camino y la cánula de poliuretano se ablanda a 37 °C. En la SNG fina, un estilete da la rigidez que el poliuretano no tiene. El material que permanece en el cuerpo debe ser blando.'],
  ['La superficie decide qué se pega', 'En segundos, las proteínas cubren cualquier material: en la sangre se forma una vaina de fibrina y en la orina, un biofilm que puede incrustarse. Los recubrimientos (hidrogel, plata) intentan cambiar esa superficie.'],
  ['Lo que no está unido puede salir', 'El plastificante del PVC migra, las proteínas del látex se liberan y la plata entrega iones a propósito. Hay que preguntar siempre qué puede salir del material y llegar al paciente.'],
  ['Agua y grasas cambian el material', 'El poliuretano absorbe agua y se ablanda. El hidrogel la atrapa y la silicona deja pasar agua lentamente, por eso el balón pierde volumen. La vaselina, en cambio, debilita el látex.'],
];
