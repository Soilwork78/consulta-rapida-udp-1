// Toma de muestras de sangre venosa: orden de llenado, llenado y mezcla de los tubos.
// Fuente principal: Recomendación conjunta EFLM-COLABIOCLI para la toma de sangre venosa (Simundic et al.,
// Clin Chem Lab Med 2018;56:2015-38, doi 10.1515/cclm-2018-0602), respaldada por las 21 sociedades de COLABIOCLI.
// Orden de llenado: EFLM WG-PRE (Cornes et al., Clin Chem Lab Med 2017;55:27-31, doi 10.1515/cclm-2016-0426).
// Colores habituales de tapa: OMS 2010, Tabla 2.3 (los colores varían según el fabricante; ISO 6710 solo los recomienda).

export const SRC = {
  eflm: 'https://doi.org/10.1515/cclm-2018-0602',
  orden: 'https://doi.org/10.1515/cclm-2016-0426',
  oms: 'https://www.ncbi.nlm.nih.gov/books/NBK138665/',
};

export const MODES = [
  { id: 'tubos', label: 'Tubos y orden', escala: '1 : 1', unidad: 'centímetros', pregunta: '¿Qué lleva cada tubo y en qué orden se llena?' },
  { id: 'arrastre', label: 'Por qué el orden', escala: '× 3', unidad: 'milímetros', pregunta: '¿Qué pasa si un aditivo pasa al tubo siguiente?' },
  { id: 'llenado', label: 'Llenado y mezcla', escala: '× 2', unidad: 'mililitros', pregunta: '¿Por qué hay que llenar hasta la marca e invertir?' },
  { id: 'tecnica', label: 'Técnica paso a paso', escala: '1 : 1', unidad: 'centímetros', pregunta: '¿Cómo se toma la muestra correctamente?' },
  { id: 'errores', label: 'Errores y consecuencias', escala: '× 2', unidad: 'el mismo tubo', pregunta: '¿Qué le pasa a la muestra si me equivoco?' },
];

// n = posición en el orden EFLM. cap = color habitual de la tapa (OMS 2010). L = largo del tubo (cm). ml = volumen ilustrativo.
export const TUBES = [
  { id: 'hemo', n: 1, corto: 'Hemocultivos', nombre: 'Frascos de hemocultivo (aeróbico y anaeróbico)', cap: '#6b7c93', cap2: '#9b6bc4', bottle: true,
    aditivo: 'Caldo de cultivo', accion: 'Mantiene vivos los microorganismos para cultivarlos.', usos: 'Microbiología: bacterias y hongos en la sangre.',
    porque: 'Va primero porque debe recibir sangre sin contacto con tapones ni aditivos de otros tubos: cualquier contaminación puede dar un cultivo falso positivo. La piel se desinfecta dos veces y se deja secar al menos 60 s.' },
  { id: 'citrato', n: 2, corto: 'Citrato', nombre: 'Citrato de sodio 3,2 %', cap: '#7cc7ee', L: 7.5, ml: 2.7, additive: '#eef6fb', fill: true,
    aditivo: 'Citrato de sodio 3,2 % (líquido)', accion: 'Se une al calcio y frena la coagulación de forma reversible: el laboratorio vuelve a agregar calcio para medir cuánto tarda en coagular.', usos: 'Coagulación: TP/INR, TTPa, fibrinógeno.',
    porque: 'Va antes que los tubos de suero y de heparina: el activador de la coagulación o la heparina arrastrados a este tubo alterarían los tiempos de coagulación. Exige proporción exacta sangre:citrato de 9:1, por eso hay que llenarlo hasta la marca.' },
  { id: 'suero', n: 3, corto: 'Suero', nombre: 'Suero con activador de coágulo', cap: '#d6333f', L: 10, ml: 5, additive: '#e9e9e9', clot: true,
    aditivo: 'Activador de la coagulación (sílice en la pared)', accion: 'Acelera la formación del coágulo; al centrifugar queda el suero.', usos: 'Bioquímica, serología, inmunología.',
    porque: 'Va después del citrato y antes de los anticoagulantes: si heparina, EDTA u oxalato entraran a este tubo, el suero quedaría contaminado (por ejemplo, potasio falsamente alto con EDTA potásico).' },
  { id: 'gel', n: 3, corto: 'Suero con gel', nombre: 'Suero con activador y gel separador', cap: '#e8b22a', L: 10, ml: 5, gel: true, clot: true,
    aditivo: 'Activador de la coagulación y gel separador', accion: 'El gel queda entre el coágulo y el suero tras centrifugar.', usos: 'Bioquímica e inmunología.',
    porque: 'Ocupa el mismo lugar que el tubo de suero sin gel: los tubos de suero, con o sin gel, van entre el citrato y la heparina.' },
  { id: 'heparina', n: 4, corto: 'Heparina', nombre: 'Heparina de litio', cap: '#2f9e57', L: 10, ml: 4, additive: '#dfe9e2',
    aditivo: 'Heparina de litio (o de sodio)', accion: 'Potencia a la antitrombina e impide que se forme el coágulo: se obtiene plasma.', usos: 'Bioquímica en plasma: no hay que esperar a que se forme el coágulo.',
    porque: 'Va después del suero: la heparina arrastrada a un tubo de citrato o de suero prolonga los tiempos de coagulación o impide el coágulo.' },
  { id: 'edta', n: 5, corto: 'EDTA', nombre: 'EDTA K2', cap: '#8a5cc7', L: 7.5, ml: 3, additive: '#ece6f6',
    aditivo: 'EDTA dipotásico (K2EDTA)', accion: 'Atrapa el calcio de forma irreversible y conserva la forma de las células.', usos: 'Hemograma, grupo y Rh, HbA1c.',
    porque: 'Va casi al final porque contamina mucho: el EDTA es una sal de potasio que además atrapa calcio y magnesio. Arrastrado a suero o heparina da potasio falsamente alto y calcio falsamente bajo.' },
  { id: 'fluoruro', n: 6, corto: 'Fluoruro', nombre: 'Fluoruro de sodio / oxalato de potasio', cap: '#9aa3ad', L: 7.5, ml: 2, additive: '#e6e8ea',
    aditivo: 'Fluoruro de sodio + oxalato de potasio', accion: 'El fluoruro frena la glucólisis de las células y el oxalato anticoagula: la glucosa no baja en el tubo.', usos: 'Glucosa, lactato.',
    porque: 'Va al final: sodio, potasio y oxalato arrastrados a otros tubos elevarían falsamente el sodio o el potasio y bajarían el calcio.' },
];

// Escenarios de arrastre: aditivo del tubo A que pasa al tubo B por la aguja posterior del holder.
export const CARRY = {
  correcto: { t: 'Orden correcto', a: 'citrato', b: 'suero', ok: true,
    d: 'Citrato y luego suero: lo que pueda arrastrarse del citrato al suero no afecta las pruebas de bioquímica habituales. El orden está pensado para que el arrastre ocurra solo hacia tubos donde no daña.' },
  edta: { t: 'EDTA antes que suero', a: 'edta', b: 'suero', ok: false, res: 'K⁺ ↑  Ca²⁺ ↓',
    d: 'El EDTA dipotásico arrastrado al suero aporta potasio y atrapa calcio: potasio falsamente alto y calcio falsamente bajo. Puede llevar a tratar una hiperpotasemia que no existe.' },
  heparina: { t: 'Heparina antes que citrato', a: 'heparina', b: 'citrato', ok: false, res: 'TTPa ↑',
    d: 'La heparina arrastrada al tubo de citrato sigue inhibiendo la coagulación: TTPa falsamente prolongado. Puede llevar a suspender o ajustar mal un anticoagulante.' },
  activador: { t: 'Suero antes que citrato', a: 'suero', b: 'citrato', ok: false, res: 'TP · TTPa alterados',
    d: 'El activador de la coagulación arrastrado al tubo de citrato inicia la coagulación en la muestra y altera los tiempos de coagulación.' },
  fluoruro: { t: 'Fluoruro antes que suero', a: 'fluoruro', b: 'suero', ok: false, res: 'Na⁺ K⁺ ↑  Ca²⁺ ↓',
    d: 'El fluoruro de sodio y el oxalato de potasio arrastrados al suero elevan falsamente el sodio y el potasio, y el oxalato atrapa calcio.' },
};
export const CARRY_CHIPS = [['correcto', 'Orden correcto'], ['edta', 'EDTA antes'], ['heparina', 'Heparina antes'], ['activador', 'Suero antes'], ['fluoruro', 'Fluoruro antes']];

export const KEY = [
  ['Orden EFLM', 'hemocultivos → citrato → suero (± gel) → heparina → EDTA → fluoruro'],
  ['Llenado', 'hasta la marca; menos de 90 % se desaconseja'],
  ['Citrato', 'proporción sangre:citrato 9:1'],
  ['Mezcla', '1 inversión al sacar cada tubo + 4 al final (mínimo 5)'],
  ['Ligadura', '≈ 7,5 cm sobre el sitio, máximo 1 min'],
  ['Ángulo', '5–30° según la profundidad, bisel arriba'],
];

export const STEPS = [
  { t: 'Identificar y preparar al paciente', d: 'Pedir que diga su nombre y fecha de nacimiento y compararlos con la orden. Verificar ayuno y preparación (exámenes de rutina: 12 h de ayuno, de 7 a 9 de la mañana). Preguntar si le teme a la punción.',
    porque: 'La identificación activa (preguntar, no afirmar) evita muestras de otro paciente. Preguntar por el miedo detecta riesgo de síncope.' },
  { t: 'Reunir insumos y rotular', d: 'Tubos según los exámenes, ya ordenados; aguja de seguridad, holder, ligadura desechable, alcohol 70 %, gasa, parche y contenedor de cortopunzantes. Rotular o identificar los tubos frente al paciente.',
    porque: 'Rotular en presencia del paciente asegura la trazabilidad. Tener los tubos ordenados evita equivocar el orden durante la punción.' },
  { t: 'Higiene de manos y guantes', d: 'Higiene de manos y guantes antes de poner la ligadura.',
    porque: 'Ponerse los guantes después de la ligadura alarga el tiempo de compresión por encima de 1 minuto.' },
  { t: 'Poner la ligadura', d: 'Unos 7,5 cm (un ancho de mano) sobre el sitio, firme para frenar el retorno venoso pero no el flujo arterial. Máximo 1 minuto. Pedir que no abra y cierre el puño.',
    porque: 'Más de 1 minuto de ligadura saca agua y moléculas pequeñas del vaso y concentra la muestra. Bombear el puño libera potasio del músculo: potasio falsamente alto.' },
  { t: 'Elegir la vena', d: 'Brazo extendido hacia abajo. Primera elección: venas de la fosa antecubital, en especial la mediana cubital. Palpar.',
    porque: 'La mediana cubital suele ser la más prominente, no se desplaza bajo la piel y está en el mismo lugar en la mayoría de las personas. Las venas de la muñeca se desaconsejan.' },
  { t: 'Limpiar el sitio', d: 'Alcohol 70 % en una sola pasada, sin repetir la gasa, y dejar secar. No volver a tocar el sitio.',
    porque: 'Evita contaminar la muestra con la flora de la piel. Para hemocultivos: desinfectar dos veces y dejar secar al menos 60 s.' },
  { t: 'Puncionar la vena', d: 'Traccionar la piel bajo el sitio. Bisel hacia arriba, ángulo de 5 a 30° según la profundidad, al menos 0,5 cm de aguja dentro de la vena. Apoyar la mano que sostiene el holder.',
    porque: 'El bisel arriba duele menos y reduce el riesgo de atravesar la pared posterior. Traccionar la piel impide que la vena se desplace.' },
  { t: 'Primer tubo y soltar la ligadura', d: 'Insertar el primer tubo en el holder: el vacío aspira la sangre. Soltar la ligadura apenas empieza a fluir. Si el citrato es el primer tubo y se usa mariposa, antes llenar un tubo de descarte.',
    porque: 'Soltar la ligadura al empezar el flujo evita la hemoconcentración. Con mariposa, el aire del tubo alargador ocuparía parte del vacío y el citrato quedaría con poca sangre.' },
  { t: 'Llenar en orden e invertir', d: 'Dejar que cada tubo se llene hasta que se detenga el flujo (la marca). Al sacarlo, invertirlo una vez con suavidad y seguir con el siguiente tubo del orden, sin cambiar de mano.',
    porque: 'El orden evita que un aditivo pase al tubo siguiente. Una inversión inmediata mezcla sangre y aditivo antes de que se formen microcoágulos. Agitar fuerte produce hemólisis.' },
  { t: 'Retirar la aguja y desecharla', d: 'Retirar el último tubo, luego la aguja con una gasa sin presionar. Activar el mecanismo de seguridad y desechar en el contenedor, que debe estar al alcance de la mano.',
    porque: 'Retirar primero el tubo libera el vacío antes de sacar la aguja de la vena. La EFLM exige agujas con dispositivo de seguridad y el contenedor al alcance: caminar con una aguja usada no es aceptable.' },
  { t: 'Presionar y cubrir', d: 'Presión suave con la gasa y el brazo extendido, sin doblarlo: habitualmente hasta 2 minutos, hasta 10 si está anticoagulado. Comprobar que no sangra y poner un parche.',
    porque: 'La EFLM recomienda no doblar el brazo para reducir el riesgo de hematoma y de sangrado prolongado.' },
  { t: 'Mezclar, retirar guantes y enviar', d: 'Invertir todos los tubos 4 veces más (5 en total, o lo que indique el fabricante) y dejarlos de pie. Retirar guantes, higiene de manos y enviar las muestras.',
    porque: 'La mezcla completa distribuye el aditivo en toda la sangre. La EFLM indica dejarlos de pie hasta procesarlos.' },
];

export const DISCLAIMER = 'Modelos 3D esquemáticos con fines educativos. Orden de llenado, llenado y mezcla según la recomendación conjunta EFLM-COLABIOCLI 2018 (sistema cerrado al vacío). Los colores de tapa son los habituales según la OMS (2010), pero varían según el fabricante: verificar siempre con el laboratorio local. Volúmenes de los tubos ilustrativos. No reemplaza los protocolos de cada institución.';
