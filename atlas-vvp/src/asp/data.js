// Aspiración de secreciones por tubo endotraqueal (TET), sistema abierto, a cuatro manos.
// Fuente principal: AARC Clinical Practice Guidelines: Artificial Airway Suctioning (Blakeman et al.,
// Respir Care 2022;67(2):258-271, doi:10.4187/respcare.09548). Definiciones de aspiración superficial
// y profunda y duración de la preoxigenación: AARC 2010 (Respir Care 2010;55(6):758-764).

export const SRC = {
  aarc: 'https://doi.org/10.4187/respcare.09548',
  aarc2010: 'https://rc.rcjournal.com/content/55/6/758',
};
export const FUENTE = 'AARC 2022 (Blakeman et al.)';
export const DISCLAIMER = 'Escena esquemática con fines docentes: proporciones simplificadas. Representa a un adulto intubado y la aspiración abierta con dos operadores. No reemplaza el protocolo local ni la indicación clínica.';

export const MODES = [
  { id: 'materiales', label: 'Materiales', escala: '1 : 1', unidad: 'carro de procedimiento', pregunta: '¿Qué necesito y por qué?' },
  { id: 'calibre', label: 'Sonda vs. TET', escala: '× 6', unidad: 'milímetros · corte', pregunta: '¿Qué sonda corresponde a este tubo?' },
  { id: 'tecnica', label: 'Técnica a cuatro manos', escala: '1 : 1', unidad: 'escena clínica', pregunta: '¿Cómo se aspira correctamente?' },
  { id: 'dentro', label: 'Dentro de la vía aérea', escala: '× 2', unidad: 'tráquea · carina', pregunta: '¿Qué pasa dentro del tubo?' },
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
