// Complicaciones y "Encuentra el error" de la VVP.
// Fuente principal: INS Infusion Therapy Standards of Practice, 9.ª ed. (Nickel et al., J Infus Nurs 2024;47(1S)).
// Escala VIP: Jackson A. Nurs Times 1998;94(4):68–71 (tarjeta 3M).

export const INS_URL = 'https://pubmed.ncbi.nlm.nih.gov/38211609/';

export const VIP = [
  { n: 0, signos: 'Sitio sano', etapa: 'Sin signos de flebitis', accion: 'Observar el catéter' },
  { n: 1, signos: 'Uno de: dolor leve o enrojecimiento leve cerca del sitio', etapa: 'Posibles primeros signos', accion: 'Observar el catéter' },
  { n: 2, signos: 'Dos de: dolor cerca del sitio, eritema, edema', etapa: 'Flebitis inicial', accion: 'Retirar y reinstalar en otro sitio' },
  { n: 3, signos: 'Todos: dolor en el trayecto del catéter, eritema, induración', etapa: 'Flebitis moderada', accion: 'Reinstalar en otro sitio; considerar tratamiento' },
  { n: 4, signos: 'Todos y extensos: dolor en el trayecto, eritema, induración, cordón venoso palpable', etapa: 'Flebitis avanzada o inicio de tromboflebitis', accion: 'Reinstalar en otro sitio; considerar tratamiento' },
  { n: 5, signos: 'Todos y extensos, más fiebre', etapa: 'Tromboflebitis avanzada', accion: 'Iniciar tratamiento; reinstalar en otro sitio' },
];
export const VIP_NOTE = 'INS 2024 pide usar una escala estandarizada de forma consistente, reconociendo sus limitaciones: una revisión sistemática (Ray-Barruel 2014) no encontró escalas de flebitis con validez y confiabilidad bien demostradas. INS 2024 indica retirar el catéter periférico ante signos de flebitis (nivel V).';

export const COMPLICATIONS = [
  {
    id: 'mecanica', t: 'Flebitis mecánica', tl: 'Días', vip: true,
    resumen: 'El catéter roza y golpea la íntima en cada movimiento; el endotelio se inflama.',
    cadena: [
      ['Molécula', 'Un polímero rígido (o el poliuretano antes de ablandarse) no absorbe la energía del movimiento: la transmite a la pared.'],
      ['Propiedad', 'Rigidez del material, calibre grande para la vena y punta que apoya en la pared.'],
      ['Diseño', 'Por eso el poliuretano que se ablanda a 37 °C, el calibre más pequeño posible y una fijación que evite el vaivén.'],
      ['Cuerpo', 'Microtrauma repetido del endotelio → inflamación → la pared se engrosa y puede formarse un trombo (cordón palpable).'],
      ['Clínica', 'INS 2024 la asocia a alta relación catéter/vena, zona de flexión, ángulo o posición de la punta, infusión rápida, fijación inadecuada, trauma de inserción y rigidez del material (nivel II).'],
    ],
    signos: ['Dolor y eritema siguiendo la vena', 'Induración; en etapas avanzadas, cordón venoso palpable'],
    prevenir: ['Calibre más pequeño que cumpla la terapia (idealmente ≤ 45 % del diámetro venoso)', 'Evitar zonas de flexión; si no se puede, estabilizar la articulación', 'Fijación que impida el movimiento del catéter'],
    actuar: ['Retirar el catéter (INS 2024, nivel V)', 'Compresas tibias o frías, elevar la extremidad y analgesia según necesidad (nivel V)', 'Registrar el puntaje de la escala usada'],
  },
  {
    id: 'quimica', t: 'Flebitis química', tl: 'Horas', vip: true,
    resumen: 'El fármaco irrita el endotelio cuando la sangre no alcanza a diluirlo.',
    cadena: [
      ['Molécula', 'Extremos de pH u osmolaridad alteran las proteínas y deshidratan las células endoteliales.'],
      ['Propiedad', 'La dilución depende del flujo de sangre que pasa por fuera del catéter: más vena libre, más dilución.'],
      ['Diseño', 'Por eso un catéter pequeño en una vena grande y una infusión no más rápida de lo necesario.'],
      ['Cuerpo', 'Lesión endotelial aguas abajo de la punta → inflamación y trombosis.'],
      ['Clínica', 'INS 2024 menciona amiodarona, noradrenalina, dextrosa > 10 %, KCl, vancomicina, quimioterapia, entre otros; además hemodilución insuficiente, velocidad excesiva, partículas y antiséptico sin secar arrastrado a la vena (nivel II).'],
    ],
    signos: ['Dolor o ardor durante la infusión', 'Eritema y edema a lo largo de la vena'],
    prevenir: ['Infusión periférica isotónica y de pH fisiológico cuando sea posible; INS 2024: no existe un límite de pH u osmolaridad bien definido', 'Diluir y ajustar la velocidad', 'Elegir la vena de mayor flujo disponible'],
    actuar: ['Retirar el catéter (nivel V)', 'Reevaluar la necesidad de acceso, una alternativa, una velocidad menor o más dilución (nivel V)', 'Medidas de confort: compresas, elevar, analgesia'],
  },
  {
    id: 'infecciosa', t: 'Flebitis infecciosa', tl: 'Días', vip: true,
    resumen: 'Bacterias de la piel o del conector colonizan el catéter.',
    cadena: [
      ['Molécula', 'Las proteínas que cubren el catéter (fibrina, fibronectina) sirven de anclaje a las adhesinas bacterianas.'],
      ['Propiedad', 'Dos rutas: por fuera del catéter, desde la piel; por dentro, desde el conector manipulado.'],
      ['Diseño', 'Por eso antisepsia con clorhexidina alcohólica ≥ 2 % (INS 2024, nivel I), apósito transparente estéril y desinfección del conector antes de cada uso.'],
      ['Cuerpo', 'Biofilm → infección local → posible bacteriemia.'],
      ['Clínica', 'INS 2024: retirar ante eritema que se extiende ≥ 1 cm desde el sitio, induración, exudado, fiebre sin otra causa o dolor (nivel II).'],
    ],
    signos: ['Eritema ≥ 1 cm, induración, exudado o pus', 'Fiebre sin otra explicación'],
    prevenir: ['Higiene de manos y técnica aséptica', 'Clorhexidina alcohólica ≥ 2 %, dejar secar por completo', 'Desinfectar el conector sin aguja antes de cada acceso', 'Retirar lo antes posible un catéter instalado en urgencia'],
    actuar: ['Retirar el catéter', 'Cultivar el exudado purulento y la punta del catéter', 'Registrar y vigilar signos de infección sistémica (nivel V)'],
  },
  {
    id: 'infiltracion', t: 'Infiltración', tl: 'Minutos', infil: true,
    resumen: 'La punta salió de la vena: la solución no vesicante se acumula en el tejido.',
    cadena: [
      ['Molécula', 'El líquido sigue el camino de menor resistencia: si la punta está fuera del lumen, entra al intersticio.'],
      ['Propiedad', 'Punta desplazada, catéter corto para la profundidad de la vena, perforación de la pared posterior.'],
      ['Diseño', 'Por eso un catéter con suficiente longitud dentro de la vena y una buena fijación.'],
      ['Cuerpo', 'Edema que comprime capilares y nervios; piel fría, pálida y tensa.'],
      ['Clínica', 'INS 2024: mayor riesgo en mano, muñeca, pie, tobillo, fosa antecubital, zonas con poco tejido subcutáneo, flexión, mariposas de acero, mala fijación y manipulación del hub (nivel II).'],
    ],
    signos: ['Edema alrededor del sitio', 'Piel fría y pálida', 'La infusión se enlentece o no hay retorno de sangre'],
    prevenir: ['Valorar el sitio antes y durante cada infusión', 'Comprobar permeabilidad y retorno de sangre', 'Evitar zonas de flexión y fijar bien'],
    actuar: ['Detener la infusión de inmediato (nivel II)', 'No lavar el catéter: empujaría más solución al tejido', 'Desconectar, aspirar con jeringa pequeña y retirar el catéter (nivel II/IV)', 'Elevar la extremidad, salvo sospecha de síndrome compartimental (nivel II)'],
  },
  {
    id: 'extravasacion', t: 'Extravasación', tl: 'Minutos', infil: true, vesicante: true,
    resumen: 'Igual que la infiltración, pero con un vesicante: puede destruir el tejido.',
    cadena: [
      ['Molécula', 'Los vesicantes dañan el tejido por mecanismos distintos: los que se unen al ADN (antraciclinas) persisten en las células; los vasopresores producen isquemia.'],
      ['Propiedad', 'El daño depende del fármaco, la concentración y el volumen que escapa.'],
      ['Diseño', 'Por eso un vesicante por vía periférica exige un catéter recién instalado, con retorno de sangre comprobado y vigilancia estrecha; si no hay retorno, cambiar a un acceso más apropiado (INS 2024, consenso).'],
      ['Cuerpo', 'Ampollas, necrosis y posible compromiso de tendones y nervios.'],
      ['Clínica', 'La compresa depende del fármaco: frío para agentes que se unen al ADN y valproato; calor seco para los que no se unen al ADN; nunca frío con vasoconstrictores (INS 2024).'],
    ],
    signos: ['Dolor, ardor, eritema intenso, ampollas', 'Con vasopresores: palidez (blanqueamiento) del territorio'],
    prevenir: ['Identificar si el fármaco es vesicante antes de administrarlo', 'Comprobar retorno de sangre antes y durante la administración'],
    actuar: ['Detener, no lavar, desconectar y aspirar con jeringa pequeña', 'Elevar; notificar y activar el protocolo', 'Antídoto según el fármaco: dexrazoxano (antraciclinas, < 6 h), hialuronidasa (dispersión, idealmente < 1 h), tiosulfato de sodio (mecloretamina), fentolamina (vasopresores)', 'Etapa 3–4 (INS): puede mantenerse la cánula para aspirar o dar antídoto; en etapa 4, evaluación quirúrgica si el tejido está tenso o pálido'],
  },
  {
    id: 'oclusion', t: 'Oclusión', tl: 'Horas', ocl: true,
    resumen: 'Un trombo, un precipitado o un acodamiento impiden el flujo.',
    cadena: [
      ['Molécula', 'La sangre que refluye a la punta se coagula (fibrina); dos fármacos incompatibles pueden precipitar.'],
      ['Propiedad', 'Causas trombóticas, por precipitado o lípidos, y mecánicas (pinza, acodamiento, fijación, conector, mala posición).'],
      ['Diseño', 'Por eso válvulas antirreflujo, lavado con SF 0,9 % sin preservantes y conectores de presión neutra.'],
      ['Cuerpo', 'El trombo en la punta puede crecer y obstruir también la vena.'],
      ['Clínica', 'INS 2024: no empujar contra resistencia (Standard 48). En un periférico, ante oclusión, se evalúa el sitio y en general se retira.'],
    ],
    signos: ['Sin retorno de sangre o retorno lento', 'Resistencia al lavar o alarma de oclusión de la bomba', 'Edema o filtración en el sitio'],
    prevenir: ['Lavar antes y después de cada medicamento', 'Revisar compatibilidades', 'Evitar acodamientos y fijar bien'],
    actuar: ['No forzar el lavado (nivel V)', 'Revisar pinzas, conector y acodamientos', 'Se puede alternar aspiración suave con instilación suave de pequeños volúmenes de SF (nivel V)', 'Si no se resuelve, retirar e instalar otro'],
  },
];

// "Encuentra el error": la escena muestra el error; el panel ofrece opciones.
export const ERRORS = [
  {
    id: 'calibre', t: 'Catéter grande en vena pequeña',
    escena: { kind: 'mecanica', ratio: 0.85, t: 0.15 }, correcto: { kind: 'mecanica', ratio: 0.4, t: 0.15 },
    pregunta: 'Paciente estable que necesita antibiótico IV por 3 días. ¿Qué está mal en esta instalación?',
    opciones: [
      { txt: 'El catéter ocupa casi todo el lumen de la vena', ok: true },
      { txt: 'El ángulo de inserción es demasiado bajo', ok: false },
      { txt: 'La vena elegida es demasiado profunda', ok: false },
      { txt: 'No hay ningún error', ok: false },
    ],
    explica: 'Con el catéter ocupando ~85 % de la vena, la sangre no fluye alrededor: no diluye el fármaco, roza la íntima y aumenta el riesgo de flebitis y trombosis. Se recomienda el calibre más pequeño que cumpla la terapia, idealmente ≤ 45 % del diámetro venoso (Sharp 2015; NIVAS 2024).',
  },
  {
    id: 'antiseptico', t: 'Puncionar con el antiséptico húmedo',
    escena: { kind: 'quimica', wet: 1, t: 0.25 }, correcto: { kind: 'quimica', wet: 0, t: 0 },
    pregunta: 'Se aplicó clorhexidina alcohólica y se puncionó de inmediato. ¿Cuál es el problema?',
    opciones: [
      { txt: 'La clorhexidina debía ser acuosa', ok: false },
      { txt: 'No se dejó secar: el antiséptico no completó su acción y puede arrastrarse a la vena', ok: true },
      { txt: 'Faltó soplar para secar más rápido', ok: false },
      { txt: 'La clorhexidina está contraindicada en VVP', ok: false },
    ],
    explica: 'El antiséptico alcanza su efecto completo al secarse. Puncionar con la piel húmeda arrastra bacterias y antiséptico al vaso; INS 2024 menciona el antiséptico sin secar como causa de flebitis química. No se sopla ni se abanica: se espera.',
  },
  {
    id: 'lavar', t: 'Lavar una infiltración',
    escena: { kind: 'infiltracion', t: 0.55, flush: 1 }, correcto: { kind: 'infiltracion', t: 0.55, flush: 0 },
    pregunta: 'El sitio está edematoso y frío. La enfermera decide lavar el catéter con 10 mL de SF para "destaparlo". ¿Qué está mal?',
    opciones: [
      { txt: 'Debió usar 5 mL en vez de 10 mL', ok: false },
      { txt: 'Debió aplicar calor antes de lavar', ok: false },
      { txt: 'No se lava: la punta está fuera de la vena y el lavado empuja más líquido al tejido', ok: true },
      { txt: 'Debió aumentar la velocidad de la bomba', ok: false },
    ],
    explica: 'INS 2024: ante infiltración o extravasación, detener la infusión, no lavar, desconectar, aspirar con jeringa pequeña, retirar el catéter y elevar la extremidad (salvo sospecha de síndrome compartimental).',
  },
  {
    id: 'frio', t: 'Frío sobre un vasopresor extravasado',
    escena: { kind: 'extravasacion', t: 0.6, cold: 1 }, correcto: { kind: 'extravasacion', t: 0.6, cold: 0 },
    pregunta: 'Se extravasó noradrenalina por una VVP. Se aplica una compresa fría. ¿Es correcto?',
    opciones: [
      { txt: 'Sí, el frío siempre reduce el daño', ok: false },
      { txt: 'No: el frío está contraindicado con vasoconstrictores; el antídoto descrito es la fentolamina', ok: true },
      { txt: 'Sí, pero solo por 5 minutos', ok: false },
      { txt: 'No: debe lavarse el catéter primero', ok: false },
    ],
    explica: 'La noradrenalina produce isquemia por vasoconstricción; el frío la agrava. INS 2024: evitar el frío con agentes vasoconstrictores y usar fentolamina para la extravasación de vasopresores (terbutalina o nitroglicerina tópica como alternativas).',
  },
];
