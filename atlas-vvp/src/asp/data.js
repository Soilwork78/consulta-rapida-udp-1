// Aspiración de secreciones por tubo endotraqueal (TET), sistema abierto, a cuatro manos.
// Fuente principal: AARC Clinical Practice Guidelines: Artificial Airway Suctioning (Blakeman et al.,
// Respir Care 2022;67(2):258-271, doi:10.4187/respcare.09548). Definiciones de aspiración superficial
// y profunda y duración de la preoxigenación: AARC 2010 (Respir Care 2010;55(6):758-764).

export const SRC = {
  aarc: 'https://doi.org/10.4187/respcare.09548',
  aarc2010: 'https://rc.rcjournal.com/content/55/6/758',
  nts: 'https://www.aarc.org/wp-content/uploads/2014/08/09.04.1080.pdf',
  openrn: 'https://www.ncbi.nlm.nih.gov/books/NBK593189/',
};
export const FUENTE_NTS = 'AARC 2004, aspiración nasotraqueal';
export const FUENTE_ORN = 'Open RN Nursing Skills, cap. 22 (2023)';
export const DISCLAIMER_SINTET = 'Escena esquemática con fines docentes: proporciones simplificadas. Representa a un adulto consciente sin vía aérea artificial. No reemplaza el protocolo local ni la indicación clínica.';
export const FUENTE = 'AARC 2022 (Blakeman et al.)';
export const DISCLAIMER = 'Escena esquemática con fines docentes: proporciones simplificadas. Representa a un adulto intubado y la aspiración abierta con dos operadores. No reemplaza el protocolo local ni la indicación clínica.';

export const MODES = [
  { id: 'materiales', label: 'Materiales', escala: '1 : 1', unidad: 'carro de procedimiento', pregunta: '¿Qué necesito y por qué?' },
  { id: 'calibre', label: 'Sonda vs. TET', escala: '× 6', unidad: 'milímetros · corte', pregunta: '¿Qué sonda corresponde a este tubo?' },
  { id: 'tecnica', label: 'Técnica a cuatro manos', escala: '1 : 1', unidad: 'escena clínica', pregunta: '¿Cómo se aspira correctamente?' },
  { id: 'dentro', label: 'Dentro de la vía aérea', escala: '× 2', unidad: 'tráquea · carina', pregunta: '¿Qué pasa dentro del tubo?' },
  { id: 'sintet', label: 'Sin TET: boca y nariz', escala: '1 : 1', unidad: 'escena clínica', pregunta: '¿Y si el paciente no está intubado?' },
];

// Presión de aspiración sin vía aérea artificial (AARC 2004, nasotraqueal): no superar 150 mmHg.
export const PRESION_NTS = [
  ['Adultos', '100–150'], ['Niños', '100–120'], ['Lactantes', '80–100'], ['Neonatos', '60–80'],
];
export const NTS_CONTRA = {
  absoluta: 'Epiglotitis o crup',
  relativas: 'Fosas nasales obstruidas, epistaxis, trauma agudo de cabeza, cara o cuello, coagulopatía, laringoespasmo, vía aérea irritable o broncoespasmo, cirugía traqueal o gástrica alta reciente, infarto agudo de miocardio.',
};

// Técnica sin TET: oral con Yankauer y, si no basta, nasofaríngea con sonda estéril. Un operador.
export const SINTET = [
  { t: 'Valorar: ¿no puede toser las secreciones?', f: 'nts',
    d: 'Se aspira cuando hay secreciones audibles o visibles que persisten pese al mejor esfuerzo de tos: gorgoteo, roncus, más trabajo respiratorio, inquietud o caída de la SpO₂. Primero se pide al paciente que tosa.',
    porque: 'Aspirar sin vía aérea artificial es un procedimiento a ciegas y molesto, con riesgo de trauma, hipoxemia y arritmias. La guía lo reserva para cuando los métodos menos invasivos fallan.' },
  { t: 'Descartar contraindicaciones de la vía nasal', f: 'nts',
    d: 'Contraindicación absoluta: epiglotitis o crup. Relativas: fosas nasales obstruidas, epistaxis, trauma facial o de cráneo, coagulopatía, laringoespasmo, broncoespasmo.',
    porque: 'La sonda roza los cornetes y la mucosa: sangra fácil en un paciente con coagulopatía, y en una epiglotitis o crup puede desencadenar un laringoespasmo y cerrar la vía aérea.' },
  { t: 'Posición y protección', f: 'orn',
    d: 'Paciente consciente en semi-Fowler; si está inconsciente, en decúbito lateral mirando al operador. Toalla sobre el pecho, monitor de SpO₂ y FC a la vista, elementos de protección personal.',
    porque: 'La semi-Fowler facilita la tos y la expansión pulmonar; el decúbito lateral evita que el paciente inconsciente aspire si vomita. La aspiración puede provocar náuseas y salpicaduras.' },
  { t: 'Ajustar el vacío: adulto 100–150 mmHg', f: 'nts',
    d: 'Con la tubería ocluida, se ajusta el regulador: adultos 100–150 mmHg, niños 100–120, lactantes 80–100, neonatos 60–80. Nunca más de 150 mmHg.',
    porque: 'Sin un tubo que proteja la mucosa, la succión actúa directo sobre ella. Por encima de 150 mmHg aumentan el trauma, la hipoxemia y las atelectasias.' },
  { t: 'Oxigenar antes de aspirar', f: 'orn',
    d: 'Se aumenta el oxígeno suplementario según protocolo y se pide al paciente que respire profundo varias veces.',
    porque: 'La succión retira aire junto con las secreciones. Llegar con una reserva de oxígeno mayor reduce la hipoxemia, la causa principal de bradicardia y arritmias durante el procedimiento.' },
  { t: 'Boca primero: Yankauer por el costado', f: 'orn',
    d: 'La cánula Yankauer, rígida y con varios orificios, entra por el costado de la boca y avanza hacia la orofaringe sin presionar el fondo de la garganta. Succión máximo 15 s.',
    porque: 'Las secreciones de la boca suelen ser espesas y la Yankauer las arrastra bien. Por el costado se evita el reflejo nauseoso y el vómito; la punta roma protege la mucosa.' },
  { t: 'Si no basta: sonda estéril por la nariz', f: 'orn',
    d: 'Se abre la sonda estéril y se calzan guantes estériles. La mano dominante es estéril y solo toca la sonda; la otra es limpia y controla la válvula y la tubería.',
    porque: 'La sonda nasal puede llegar a la vía aérea baja, que es estéril, mientras la boca está colonizada. Por eso la sonda es estéril y una sonda que ya pasó por la boca no vuelve a la nariz.' },
  { t: 'Comprobar succión y lubricar', f: 'orn',
    d: 'Se humedece la sonda en agua estéril con la válvula ocluida para comprobar la succión. Luego se lubrican sus primeros 5–8 cm con lubricante hidrosoluble.',
    porque: 'El lubricante hidrosoluble reduce la fricción con los cornetes y, si llega a la vía aérea, no causa neumonía lipoidea como uno oleoso.' },
  { t: 'Introducir sin aspirar por el piso de la fosa nasal', f: 'orn',
    d: 'Se retira la mascarilla. La sonda avanza sin succión por el piso de la fosa nasal, paralela al paladar y girándola entre los dedos, unos 13–15 cm en el adulto hasta la faringe.',
    porque: 'El piso de la fosa nasal es el paso más amplio, bajo los cornetes. Dirigirla hacia arriba choca con ellos y hace sangrar. Sin succión al entrar no se lesiona la mucosa ni se roba oxígeno.' },
  { t: 'Aspirar al retirar, girando: máx. 15 s', f: 'nts',
    d: 'Se ocluye la válvula y se retira la sonda girándola. La succión dura como máximo 10–15 s por pase.',
    porque: 'La guía aplica la succión solo al retirar. Girar la sonda reparte los orificios sobre toda la pared y evita que uno se adhiera a la mucosa. El límite de 15 s acota la hipoxemia.' },
  { t: 'Reoxigenar y decidir otro pase', f: 'orn',
    d: 'Se repone la mascarilla y se pide al paciente que respire profundo. Si persisten las secreciones, se espera 30–60 s antes de otro pase, hasta tres en total.',
    porque: 'Entre pases la SpO₂ debe recuperarse. Pases seguidos sin pausa suman hipoxemia y estimulación vagal.' },
  { t: 'Evaluar y registrar', f: 'nts',
    d: 'Se ausculta de nuevo y se controlan SpO₂, FC y patrón respiratorio. Se registran cantidad, color y consistencia de las secreciones, sangrado y tolerancia.',
    porque: 'La eficacia se mide por mejores ruidos respiratorios, mejor SpO₂ y menos trabajo respiratorio. El sangrado o las secreciones purulentas cambian el plan de cuidados.' },
];

// Diámetro interno del TET (mm) disponible en el selector superior.
export const ETT = [6.0, 6.5, 7.0, 7.5, 8.0, 8.5, 9.0];
export const FR_SIZES = [6, 8, 10, 12, 14, 16];
// Fr = diámetro externo en mm × 3. Límite adulto: la sonda ocluye < 50 % del lumen (AARC 2022).
export const maxFr = mm => Math.floor((mm * 3) / 2);
export const pickFr = mm => FR_SIZES.filter(f => f <= maxFr(mm)).pop();
// Fracción del área del lumen ocupada (sonda de diámetro externo Fr/3 mm dentro de un lumen de `mm`).
export const occl = (fr, mm) => Math.pow((fr / 3) / mm, 2);
// La guía habla de ocluir < 50 % del lumen; la regla de bolsillo Fr ≤ DI×3/2 aplica ese 50 % al diámetro.

export const PRESION = { adulto: -200, pediatrico: -120, uso: -150 };

// ---------------------------------------------------------------------------
// Materiales (cada uno es un paso con cámara propia en la escena)
// ---------------------------------------------------------------------------
export const SUPPLIES = [
  { id: 'indicacion', t: 'Antes de todo: ¿hay indicación?',
    d: 'Se aspira solo cuando hay signos: ruidos de secreciones a la auscultación, secreciones visibles en el tubo o curva en sierra en el ventilador. No se aspira "por horario".',
    porque: 'Cada aspiración produce hipoxemia, trauma de mucosa y reflejos vagales. Aspirar cuando no hay secreciones solo suma riesgo.' },
  { id: 'sonda', t: 'Sonda de aspiración estéril con válvula',
    d: 'Sonda de un solo uso, punta roma con orificio terminal y orificios laterales. En el extremo proximal tiene una válvula (orificio o botón) que el pulgar tapa para aspirar.',
    porque: 'La válvula permite introducir la sonda sin succión y aspirar solo al retirar. Los orificios laterales reparten la presión: si la punta se pega a la mucosa, sigue entrando aire por los lados y el trauma es menor.' },
  { id: 'regulador', t: 'Fuente de vacío y regulador con manómetro',
    d: 'Red de vacío o aspirador portátil con regulador. Se ajusta con la tubería ocluida, antes de conectar la sonda.',
    porque: 'La AARC recomienda mantener la presión por debajo de −200 mmHg en adultos (−120 mmHg en niños y neonatos). Más vacío no saca más secreción espesa: aumenta la atelectasia y el daño de la mucosa. Usa la menor presión que despeje.' },
  { id: 'frasco', t: 'Frasco recolector y tubería de conexión',
    d: 'Frasco con filtro antirreflujo entre el regulador y la sonda. La tubería queda lista para conectar al extremo de la sonda.',
    porque: 'El filtro protege la red de vacío de líquido y aerosoles. El frasco permite ver cantidad y aspecto de lo aspirado, dato que se registra.' },
  { id: 'guantes', t: 'Guantes estériles (A) y de procedimiento (B)',
    d: 'Operador A: guante estéril, porque toca la parte de la sonda que entra al tubo. Operador B: guantes de procedimiento. Ambos con mascarilla y protección ocular.',
    porque: 'La AARC indica técnica estéril en la aspiración abierta: la sonda entra directo a la vía aérea inferior, que debe permanecer sin contaminar. La protección ocular protege de salpicaduras y aerosoles al abrir el circuito.' },
  { id: 'agua', t: 'Agua estéril para lavar la tubería',
    d: 'Envase con agua estéril. Se aspira por la sonda al terminar cada pase, fuera del paciente, para limpiar la sonda y la tubería.',
    porque: 'Sirve para lavar, no para instilar. La AARC recomienda en general no instilar suero fisiológico en el tubo: no fluidifica las secreciones y puede desaturar y arrastrar bacterias hacia abajo.' },
  { id: 'oxigeno', t: 'Oxígeno al 100 %: ventilador o bolsa',
    d: 'Función de preoxigenación del ventilador (FiO₂ 100 %) o bolsa de reanimación con reservorio conectada a oxígeno. La AARC 2010 sugiere 30–60 s antes de abrir el circuito.',
    porque: 'La AARC recomienda preoxigenar en adultos y niños. Desconectar y aspirar retira oxígeno y volumen del pulmón; partir con más reserva evita la desaturación.' },
  { id: 'monitor', t: 'Monitor: SpO₂, frecuencia y ritmo',
    d: 'Oximetría de pulso y ECG visibles para el operador B durante todo el procedimiento.',
    porque: 'Los efectos adversos (desaturación, bradicardia por estímulo vagal, arritmias) aparecen en segundos. Si ocurren, se detiene y se reconecta.' },
  { id: 'fonendo', t: 'Fonendoscopio',
    d: 'Para auscultar antes (indicación) y después (resultado).',
    porque: 'Comparar antes y después es la forma de saber si la aspiración sirvió.' },
];

// ---------------------------------------------------------------------------
// Técnica a cuatro manos (A = operador estéril que aspira; B = asistente)
// ---------------------------------------------------------------------------
export const TECH = [
  { t: 'Valorar la indicación', who: 'A + B',
    d: 'Auscultar, mirar el tubo y la curva del ventilador. Indicaciones (AARC 2022): ruidos de secreciones, secreciones visibles en el tubo o curva de flujo en sierra.',
    porque: 'La aspiración es "según necesidad", no programada. Explicar al paciente lo que se hará aunque esté sedado.' },
  { t: 'Preparar y ajustar el vacío', who: 'B',
    d: 'Higiene de manos, mascarilla y protección ocular. B ocluye la tubería y ajusta el regulador: en adultos, menos de −200 mmHg; se usa la menor presión eficaz.',
    porque: 'Ajustar con la tubería ocluida muestra la presión real que llegará a la sonda.' },
  { t: 'Preoxigenar', who: 'B',
    d: 'B activa la preoxigenación del ventilador (FiO₂ 100 %) por 30–60 s antes de abrir el circuito. Se mira la SpO₂.',
    porque: 'La desconexión y la succión vacían oxígeno del alvéolo. Partir con FiO₂ 100 % amplía el margen de seguridad (AARC recomienda preoxigenar).' },
  { t: 'Calzarse el guante estéril', who: 'A',
    d: 'A se pone guantes estériles. B abre el envoltorio de la sonda por el extremo de la válvula y se lo presenta sin tocarla.',
    porque: 'Así la sonda pasa del envoltorio a la mano estéril sin contaminarse. La mano estéril de A no vuelve a tocar nada que no sea la sonda.' },
  { t: 'Conectar la sonda', who: 'A + B',
    d: 'A toma la sonda con la mano estéril y enrolla el cuerpo en ella. B sostiene la tubería de vacío y A conecta la válvula. Se comprueba la succión con el agua estéril.',
    porque: 'Enrollar la sonda en la mano evita que la punta roce la ropa o la cama. Comprobar antes evita abrir el circuito con un sistema que no aspira.' },
  { t: 'Desconectar el ventilador', who: 'B',
    d: 'B desconecta la pieza en Y del tubo, la sostiene protegida (sin apoyarla en la cama) y deja libre el conector del TET.',
    porque: 'En la técnica a cuatro manos B maneja todo lo "no estéril": circuito, ventilador y monitor. A solo maneja la sonda.' },
  { t: 'Introducir sin aspirar', who: 'A',
    d: 'Con la válvula abierta, A introduce la sonda hasta la profundidad prevista: superficial = largo del TET + conector. Profunda (solo si la superficial no basta): hasta notar resistencia y retirar 1 cm.',
    porque: 'Sin succión la sonda entra sin arrastrar mucosa. La AARC recomienda la aspiración superficial y dejar la profunda solo si la superficial no es eficaz: tocar la carina lesiona la mucosa y causa reflejos vagales.' },
  { t: 'Aspirar al retirar: máx. 15 s', who: 'A',
    d: 'A tapa la válvula con el pulgar y retira la sonda de forma continua, girándola entre los dedos. Todo el pase (de entrar a salir) dura como máximo 15 s.',
    porque: 'La AARC limita la succión a 15 s por procedimiento. Más tiempo aumenta la hipoxemia y el colapso alveolar. Girar la sonda reparte la succión por la pared.' },
  { t: 'Reconectar y vigilar', who: 'B',
    d: 'B reconecta el ventilador de inmediato y mantiene FiO₂ 100 % hasta que la SpO₂ vuelve a la basal; luego regresa a la FiO₂ indicada. Vigila ritmo y frecuencia.',
    porque: 'La recuperación tras la aspiración es el momento de mayor riesgo de desaturación y arritmias. Si aparecen durante el pase, se detiene y se reconecta.' },
  { t: 'Lavar y decidir si repetir', who: 'A',
    d: 'A aspira agua estéril para limpiar la sonda y la tubería. Solo si persisten secreciones y el paciente ya se recuperó se hace otro pase.',
    porque: 'Cada pase es un nuevo episodio de desconexión y succión: el número de pases se ajusta a la tolerancia, no a una cifra fija.' },
  { t: 'Boca al final y desechar', who: 'A',
    d: 'Si hace falta, aspirar después la boca y la orofaringe. Desechar la sonda envolviéndola en el guante; no vuelve a entrar al tubo.',
    porque: 'La boca está colonizada: una sonda que pasó por la boca contaminaría la vía aérea inferior. Por eso el orden es tubo → boca, nunca al revés.' },
  { t: 'Evaluar y registrar', who: 'A + B',
    d: 'Auscultar de nuevo. Registrar: indicación, cantidad, color y consistencia de las secreciones, presión usada, número de pases y tolerancia (SpO₂, FC, ritmo).',
    porque: 'El aspecto de las secreciones orienta (p. ej., purulentas, hemáticas) y el registro permite ver tendencias entre turnos.' },
];

// Pasos del modo "Dentro de la vía aérea"
export const INSIDE = [
  { t: 'El tubo y sus secreciones', d: 'El TET llega a la tráquea media; el cuff sella contra la pared. Las secreciones se acumulan en el lumen y cerca de la punta, donde el paciente ya no puede toserlas.', st: { depth: 0, suck: 0, mode: 'sup', sec: 1 } },
  { t: 'Aspiración superficial: hasta la punta del TET', d: 'La sonda avanza sin succión hasta el largo del tubo más el conector. Es la recomendada por la AARC: limpia el lumen sin tocar la mucosa.', st: { depth: 1, suck: 0, mode: 'sup', sec: 1 } },
  { t: 'Succión solo al retirar', d: 'Al tapar la válvula, el vacío arrastra las secreciones dentro de la sonda mientras esta sale girando. Máximo 15 s.', st: { depth: 0, suck: 1, mode: 'sup', sec: 0.15 } },
  { t: 'Aspiración profunda: solo si la superficial no basta', d: 'La sonda avanza hasta la resistencia de la carina y se retira 1 cm antes de aspirar. Llega a secreciones bajas, pero roza la mucosa y estimula el vago.', st: { depth: 1, suck: 0, mode: 'prof', sec: 0.15 } },
  { t: 'Por qué la sonda debe ser delgada', d: 'Mientras aspira, el aire debe poder entrar alrededor de la sonda. Si la sonda ocupa más de la mitad del lumen, el vacío se transmite al pulmón y colapsa alvéolos.', st: { depth: 1, suck: 1, mode: 'sup', sec: 0.1, gap: 1 } },
];
