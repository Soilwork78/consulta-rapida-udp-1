// Complicaciones y "Encuentra el error" de la sonda Foley.
// Fuentes: CDC/HICPAC 2009 (actualizada 2019) ITU-CA; RCN Catheter Care (2025); EAUN 2012 (Geng et al.) citada por UCC Today;
// Stickler (encrustación por Proteus mirabilis); guías de inflado de fabricantes.
export const CDC_URL = 'https://www.cdc.gov/infection-control/hcp/cauti/index.html';
export const RCN_URL = 'https://www.rcn.org.uk/-/media/Royal-College-Of-Nursing/Documents/Publications/2025/December/010-988.pdf';

export const COMPLICATIONS = [
  {
    id: 'uretra', t: 'Balón inflado en la uretra', tl: 'Segundos', male: true,
    resumen: 'En el hombre, la orina aparece cuando los ojos entran a la vejiga, pero el balón aún puede estar en la uretra prostática.',
    cadena: [
      ['Molécula', 'El agua no se comprime: los 10 mL que entran al balón tienen que hacerse espacio a costa de la pared que lo rodea.'],
      ['Propiedad', 'La vejiga se distiende sin daño; la uretra prostática, un conducto estrecho, no.'],
      ['Diseño', 'El balón está detrás de los ojos de drenaje: ver orina no garantiza que el balón esté en la vejiga.'],
      ['Cuerpo', 'Desgarro de la mucosa uretral, sangrado y posible falsa vía o estenosis posterior.'],
      ['Clínica', 'Por eso, en el hombre, avanzar hasta la bifurcación antes de inflar, y detenerse si al inflar hay dolor o resistencia (guías de inflado de fabricantes).'],
    ],
    signos: ['Dolor intenso al inflar', 'Resistencia en la jeringa', 'Sangre en el meato o en la orina (hematuria)'],
    prevenir: ['En el hombre, avanzar hasta la bifurcación antes de inflar', 'Inflar lento y observar al paciente'],
    actuar: ['Detenerse ante dolor o resistencia', 'Desinflar por completo y avanzar más antes de reintentar', 'Si hay sangrado o dificultad, no forzar: avisar y pedir evaluación urológica'],
  },
  {
    id: 'bloqueo', t: 'Obstrucción por incrustación', tl: 'Días – semanas',
    resumen: 'Bacterias productoras de ureasa alcalinizan la orina y los cristales tapan los ojos y el lumen.',
    cadena: [
      ['Molécula', 'La ureasa de Proteus mirabilis transforma la urea en amoníaco: el pH sube y precipitan estruvita y fosfato de calcio.'],
      ['Propiedad', 'Los cristales quedan atrapados en el biofilm sobre la sonda y crecen hasta cerrar el paso.'],
      ['Diseño', 'Ningún material es inmune; la silicona, con lumen más ancho, puede tardar más en taparse (CDC 2009 la considera en pacientes de larga duración con obstrucción frecuente).'],
      ['Cuerpo', 'La orina no sale: la vejiga se distiende, aparece dolor y la orina escapa alrededor de la sonda.'],
      ['Clínica', 'CDC 2009: si se obstruye y el material contribuye, cambiar la sonda. No irrigar de rutina.'],
    ],
    signos: ['Diuresis baja o nula con globo vesical', 'Orina que escapa alrededor de la sonda', 'Sedimento o arenilla en la bolsa'],
    prevenir: ['Mantener el flujo de orina sin obstáculos (CDC 2009)', 'Hidratación adecuada si no hay contraindicación', 'Registrar cuánto dura cada sonda en pacientes de larga permanencia para anticipar el cambio'],
    actuar: ['Revisar acodamientos y la posición de la bolsa', 'Si está obstruida, cambiar la sonda (CDC 2009)', 'Evitar irrigaciones de rutina'],
  },
  {
    id: 'bypass', t: 'Escape de orina alrededor', tl: 'Horas',
    resumen: 'La orina sale por fuera de la sonda en vez de por dentro.',
    cadena: [
      ['Molécula', 'La orina sigue la vía de menor resistencia: si el lumen está tapado o la vejiga se contrae con fuerza, sale entre la sonda y la uretra.'],
      ['Propiedad', 'Causas: obstrucción, espasmos vesicales, acodamiento, estreñimiento o sonda mal ubicada.'],
      ['Diseño', 'Un calibre más grande no lo soluciona: irrita más la vejiga y la uretra. Un balón mayor deja más orina residual y puede aumentar los espasmos.'],
      ['Cuerpo', 'El detrusor reacciona al balón y a una sonda que se mueve: contracciones involuntarias y dolor.'],
      ['Clínica', 'RCN 2025: el balón debe ser de 10 mL salvo tras cirugía prostática. Una sonda sin fijar se mueve en la vejiga y provoca espasmos, dolor, escape y expulsión (EAUN 2012).'],
    ],
    signos: ['Ropa o apósitos mojados con la bolsa vacía o casi vacía', 'Dolor tipo cólico suprapúbico (espasmo)'],
    prevenir: ['Menor calibre que drene bien; balón de 10 mL', 'Fijar la sonda', 'Prevenir el estreñimiento'],
    actuar: ['Comprobar que la sonda drena: acodamientos, obstrucción, bolsa', 'Evaluar estreñimiento', 'Si hay espasmos, informar: puede requerir tratamiento médico', 'No aumentar el calibre "para que no filtre"'],
  },
  {
    id: 'traccion', t: 'Tracción y erosión', tl: 'Días',
    resumen: 'Una sonda sin fijar tira del balón contra el cuello vesical y roza el meato.',
    cadena: [
      ['Molécula', 'La presión sostenida sobre un tejido supera la presión de los capilares: llega menos oxígeno.'],
      ['Propiedad', 'Cada tirón concentra la fuerza en dos puntos: el balón contra el cuello vesical y la sonda contra el meato.'],
      ['Diseño', 'Por eso existen los dispositivos de fijación y se fija con un poco de holgura.'],
      ['Cuerpo', 'Isquemia, erosión del meato (puede llegar a hendirlo) y daño del cuello vesical; espasmos y riesgo de expulsión con el balón inflado.'],
      ['Clínica', 'CDC 2009: fijar correctamente la sonda después de instalarla para evitar movimiento y tracción uretral. RCN 2025 incluye la erosión del meato y la vejiga entre las complicaciones a revisar.'],
    ],
    signos: ['Meato enrojecido, ulcerado o hendido', 'Dolor; sangrado', 'Sonda que "sale" más que al instalarla'],
    prevenir: ['Fijar al muslo (o abdomen en el hombre, según protocolo) con holgura', 'Revisar la fijación en cada turno'],
    actuar: ['Fijar de nuevo sin tensión', 'Registrar y valorar el meato', 'Si hay lesión, reevaluar la necesidad de la sonda'],
  },
  {
    id: 'reflujo', t: 'Bolsa sobre el nivel de la vejiga', tl: 'Minutos', bag: true,
    resumen: 'Si la bolsa queda más alta que la vejiga, la orina de la bolsa vuelve hacia la vejiga.',
    cadena: [
      ['Molécula', 'La orina es un líquido: fluye de mayor a menor altura (presión hidrostática).'],
      ['Propiedad', 'La bolsa más alta que la vejiga invierte el gradiente: el flujo se detiene o se devuelve.'],
      ['Diseño', 'Por eso las bolsas tienen válvula antirreflujo y un soporte para colgarlas bajo el nivel de la cama; la válvula ayuda, pero no reemplaza la posición correcta.'],
      ['Cuerpo', 'La orina que estuvo en la bolsa, con bacterias, vuelve a la vejiga: vía intraluminal de infección.'],
      ['Clínica', 'CDC 2009: mantener la bolsa siempre bajo el nivel de la vejiga y sin tocar el suelo; vaciarla con un recipiente limpio individual, sin que la llave lo toque.'],
    ],
    signos: ['Bolsa sobre el abdomen o en el portasueros durante un traslado', 'La orina del tubo retrocede'],
    prevenir: ['Bolsa siempre bajo la vejiga, también al trasladar o movilizar', 'Pinzar solo si el protocolo lo indica durante un traslado y despinzar de inmediato', 'Nunca apoyar la bolsa en el suelo'],
    actuar: ['Bajar la bolsa de inmediato', 'Revisar que el sistema siga cerrado', 'Vigilar signos de infección'],
  },
];

export const ERRORS = [
  {
    id: 'inflar', t: 'Inflar al primer signo de orina',
    escena: { kind: 'uretra', t: 0.85 }, correcto: { kind: 'uretra', t: 0.85, fixed: 1 },
    pregunta: 'Hombre de 70 años. Al ver orina en el embudo, la enfermera infla de inmediato los 10 mL. El paciente se queja de dolor. ¿Qué pasó?',
    opciones: [
      { txt: 'El balón quedó en la uretra prostática: debió avanzar hasta la bifurcación antes de inflar', ok: true },
      { txt: 'Faltó más lubricante: el dolor es por roce', ok: false },
      { txt: 'Debió inflar con 20 mL para fijar mejor', ok: false },
      { txt: 'Es normal: el dolor pasa en unos minutos', ok: false },
    ],
    explica: 'La orina aparece cuando los ojos de drenaje entran a la vejiga, pero el balón está más atrás. En el hombre se avanza hasta la bifurcación antes de inflar y se detiene el inflado ante dolor o resistencia. Inflar en la uretra puede desgarrarla.',
  },
  {
    id: 'bolsa', t: 'Bolsa sobre la vejiga',
    escena: { kind: 'reflujo', t: 0.9 }, correcto: { kind: 'reflujo', t: 0.1 },
    pregunta: 'Durante el traslado a pabellón, la bolsa viaja sobre las piernas del paciente. ¿Cuál es el problema?',
    opciones: [
      { txt: 'Ninguno, si la bolsa tiene válvula antirreflujo', ok: false },
      { txt: 'La bolsa está sobre el nivel de la vejiga: la orina puede devolverse con bacterias', ok: true },
      { txt: 'La bolsa debe ir en el suelo de la camilla', ok: false },
      { txt: 'Debió vaciarse cada 2 horas', ok: false },
    ],
    explica: 'La bolsa siempre va bajo el nivel de la vejiga y sin tocar el suelo (CDC 2009). La válvula antirreflujo ayuda, pero no reemplaza la posición correcta.',
  },
  {
    id: 'fijacion', t: 'Sonda sin fijar',
    escena: { kind: 'traccion', t: 0.85 }, correcto: { kind: 'traccion', t: 0, fixed: 1 },
    pregunta: 'Paciente que se moviliza, con la sonda colgando libre hacia la bolsa. ¿Qué está mal?',
    opciones: [
      { txt: 'Debería tener un balón más grande para que no se salga', ok: false },
      { txt: 'Debería ser de silicona', ok: false },
      { txt: 'Falta fijarla: cada tirón lleva el balón contra el cuello vesical y erosiona el meato', ok: true },
      { txt: 'Debería pinzarse mientras camina', ok: false },
    ],
    explica: 'CDC 2009: fijar la sonda después de instalarla para evitar movimiento y tracción uretral. Un balón más grande no lo resuelve: aumenta los espasmos y la orina residual (RCN 2025: 10 mL salvo tras cirugía prostática).',
  },
  {
    id: 'calibre', t: 'Subir el calibre porque filtra',
    escena: { kind: 'bypass', t: 0.8, big: 1 }, correcto: { kind: 'bypass', t: 0.1 },
    pregunta: 'La sonda de 16 Fr filtra orina alrededor. Se decide cambiarla por una de 22 Fr con balón de 30 mL. ¿Es correcto?',
    opciones: [
      { txt: 'Sí: más calibre sella mejor la uretra', ok: false },
      { txt: 'No: primero se busca la causa (obstrucción, espasmo, acodamiento, estreñimiento); más calibre y balón irritan más', ok: true },
      { txt: 'Sí, pero con balón de 10 mL', ok: false },
      { txt: 'No: debió irrigarse la vejiga cada 8 horas', ok: false },
    ],
    explica: 'El escape suele deberse a obstrucción o espasmos. Un calibre mayor irrita la uretra y las glándulas periuretrales, y un balón mayor deja más orina residual y aumenta los espasmos. Se usa el menor calibre que drene bien, con balón de 10 mL (RCN 2025).',
  },
];
