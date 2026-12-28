// Administración de medicamentos por vía subcutánea, intramuscular y endovenosa.
// Fuentes verificadas (diciembre 2026):
//  - Open RN, Nursing Skills (2.ª ed.), cap. 18.5 (subcutánea) y 18.6 (intramuscular).
//  - Open RN, Nursing Advanced Skills, cap. 2 "Administer IV Push Medications" (NCBI NBK594489).
//  - CDC/ACIP, Vaccine Administration: Needle Gauge and Length (largo de aguja según peso).
//  - ISMP, Safe Practice Guidelines for Adult IV Push Medications (2015).
//  - RNAO, Vascular Access, 2.ª ed. (2021): valoración sistemática y revisión diaria del CVP.
// La RNAO no tiene una guía de buenas prácticas específica para inyecciones SC o IM.

export const SRC = {
  sc: 'https://med.libretexts.org/Bookshelves/Nursing/Nursing_Skills_(OpenRN)/18%3A_Administration_of_Parenteral_Medications/18.05%3A_Administering_Subcutaneous_Medications',
  im: 'https://med.libretexts.org/Bookshelves/Nursing/Nursing_Skills_(OpenRN)/18%3A_Administration_of_Parenteral_Medications/18.06%3A_Administering_Intramuscular_Medications',
  ev: 'https://www.ncbi.nlm.nih.gov/books/NBK594489/',
  cdc: 'https://www.cdc.gov/vaccines/hcp/admin/downloads/vaccine-administration-needle-length.pdf',
  ismp: 'https://www.ismp.org/sites/default/files/attachments/2017-11/ISMP97-Guidelines-071415-3.%20FINAL.pdf',
  rnao: 'https://rnao.ca/bpg/guidelines/vascular-access-second-edition',
};

export const MODES = [
  { id: 'jeringa', label: 'Jeringas y agujas', escala: '1 : 1', unidad: 'milímetros', pregunta: '¿Qué hace cada parte y qué jeringa elijo?' },
  { id: 'capas', label: 'Capas y ángulos', escala: '× 4', unidad: 'mm · tejido', pregunta: '¿Dónde queda la punta?' },
  { id: 'absorcion', label: 'Absorción', escala: '× 4', unidad: 'minutos', pregunta: '¿Por qué EV es inmediata y SC lenta?' },
  { id: 'errores', label: 'Errores y consecuencias', escala: '× 2', unidad: 'el mismo tejido', pregunta: '¿Qué pasa en el cuerpo si me equivoco?' },
  { id: 'tecnica', label: 'Técnica paso a paso', escala: '1 : 1', unidad: 'escena clínica', pregunta: '¿Cómo se administra correctamente?' },
];

// Colores de cono según ISO 6009 (agujas hipodérmicas).
export const NEEDLES = [
  { id: 'n18', g: 18, mm: 38, od: 1.27, color: '#f4a3b8', uso: 'Cargar', d: 'Aguja gruesa para cargar desde el vial o la ampolla. Se cambia por la aguja de administración: nunca se inyecta con ella.' },
  { id: 'n22', g: 22, mm: 38, od: 0.72, color: '#1f2430', uso: 'IM · ventroglúteo', d: 'IM en ventroglúteo (adulto): 38 mm, para atravesar la grasa de la cadera. También en deltoides de personas de mayor peso.' },
  { id: 'n23', g: 23, mm: 25, od: 0.64, color: '#2b56c6', uso: 'IM · deltoides', d: 'IM en deltoides, adulto de hasta 70 kg: 25 mm. Soluciones acuosas: 20–25 G; oleosas: 18–21 G.' },
  { id: 'n25', g: 25, mm: 16, od: 0.51, color: '#f08a24', uso: 'SC', d: 'SC: 25–31 G y 13–16 mm (½–⅝ pulgada). Corta y fina: deposita el fármaco en la grasa, no en el músculo. Para insulina se prefieren aún más cortas: 4 mm en lápiz y 6 mm en jeringa.' },
];

export const ROUTE_CHIPS = {
  jeringa: [['partes', 'Partes de la jeringa'], ['tipos', 'Tipos de jeringa'], ['agujas', 'Agujas']],
  capas: [['sc45', 'SC 45°'], ['sc90', 'SC 90°'], ['im', 'IM 90°'], ['ev', 'EV']],
  absorcion: [['ev', 'EV'], ['im', 'IM'], ['sc90', 'SC']],
};

// Geometría de cada vía en el corte de tejido (mm).
export const ROUTE_GEOM = {
  sc45: { ang: 45, len: 13, g: 25, target: 'sc', nombre: 'Subcutánea a 45°' },
  sc90: { ang: 90, len: 13, g: 25, target: 'sc', nombre: 'Subcutánea a 90°' },
  im: { ang: 90, len: 25, g: 23, target: 'mus', nombre: 'Intramuscular a 90°' },
  ev: { ang: 18, len: 32, g: 20, target: 'vena', nombre: 'Endovenosa por VVP' },
};

export const LAYER_NAMES = { epi: 'Epidermis', der: 'Dermis', sc: 'Tejido subcutáneo (grasa)', fas: 'Fascia', mus: 'Músculo', vena: 'Vena' };

export const KEY = {
  sc: [
    ['Aguja', '25–31 G · 13–16 mm (½–⅝")'],
    ['Insulina', 'aguja de 4 mm (lápiz) o 6 mm (jeringa)'],
    ['Ángulo', '90° adulto normal u obeso · 45° delgado'],
    ['Volumen', '≤ 1 mL adulto · ≤ 0,5 mL niño'],
    ['Velocidad', '10 s por mL, sin mover la jeringa'],
    ['Después', 'presión suave, sin masaje'],
  ],
  im: [
    ['Aguja', 'acuosa 20–25 G · oleosa 18–21 G'],
    ['Largo', 'deltoides: 25 mm hasta 70 kg, 25–38 mm sobre 70 kg · ventroglúteo: 38 mm'],
    ['Ángulo', '90°, como dardo, piel estabilizada (sin pellizcar)'],
    ['Volumen', 'adulto 2–5 mL según sitio · deltoides ≈ 1 mL'],
    ['Velocidad', '≈ 10 s por mL (revisar el fármaco)'],
  ],
  ev: [
    ['Conector', 'fricción ≥ 5 s con alcohol 70 % o CHG-alcohol, secar'],
    ['Permeabilidad', 'jeringa 10 mL SF: aspirar retorno, lavar sin forzar'],
    ['Velocidad', 'la del fabricante o guía de fármacos, con reloj'],
    ['Lavado final', 'SF a la misma velocidad que el fármaco'],
    ['Volumen de lavado', '≥ 2 veces el volumen interno de la vía'],
  ],
};

export const ROUTES = {
  sc: {
    nombre: 'Subcutánea', sitio: 'Abdomen, a más de 5 cm del ombligo',
    steps: [
      { t: 'Verificar la indicación', d: 'Comprobar paciente, fármaco, dosis, vía y hora contra la prescripción, y preguntar por alergias. La heparina y la insulina son de alto riesgo: muchas instituciones exigen doble verificación.', porque: 'Un error de dosis por vía SC no se puede retirar. En fármacos de alto riesgo, un segundo par de ojos detecta errores que el primero no ve.' },
      { t: 'Preparar la jeringa', d: 'Higiene de manos. Jeringa con aguja 25–31 G de 13–16 mm. Volumen máximo 1 mL en adultos. La insulina se administra solo con jeringa de insulina o lápiz, con aguja de 4 a 6 mm.', porque: 'Una aguja corta y fina deja el fármaco en la grasa. Más de 1 mL distiende el tejido, duele y se absorbe mal.' },
      { t: 'Elegir y rotar el sitio', d: 'Abdomen entre el reborde costal y la cresta ilíaca, a más de 5 cm del ombligo. Otros sitios: cara externa del brazo y cara anterior del muslo. Rotar entre inyecciones.', porque: 'Alrededor del ombligo hay tejido fibroso y vasos. Repetir el mismo punto produce lipohipertrofia, que hace errática la absorción.' },
      { t: 'Limpiar la piel', d: 'Limpiar 30 segundos con movimiento circular firme y dejar secar por completo.', porque: 'El antiséptico necesita tiempo de contacto. Si se inyecta con la piel húmeda, el alcohol entra al tejido y arde.' },
      { t: 'Formar el pliegue', d: 'Con la mano no dominante, tomar y pellizcar la piel del sitio. Retirar el capuchón tirando en línea recta.', porque: 'El pliegue separa la grasa del músculo: aumenta la distancia de seguridad para que la punta no llegue al músculo.' },
      { t: 'Insertar como un dardo', d: 'Sostener la jeringa como un dardo e insertar rápido a 90° en un adulto normal u obeso, o a 45° si es delgado.', porque: 'La inserción rápida duele menos. El ángulo se elige según el grosor de la grasa: a 45° la punta queda más superficial.' },
      { t: 'Inyectar lento', d: 'Soltar el pliegue e inyectar a 10 segundos por mL sin mover la jeringa. Con heparina o lápiz de insulina, mantener el pliegue hasta justo antes de retirar.', porque: 'Inyectar lento deja que el tejido acomode el volumen. Mover la jeringa daña el tejido y favorece el hematoma.' },
      { t: 'Retirar sin masajear', d: 'Retirar rápido en el mismo ángulo. Presión suave con gasa estéril. No masajear.', porque: 'Masajear, sobre todo tras heparina, favorece el hematoma y acelera la absorción de forma imprevisible.' },
      { t: 'Desechar con seguridad', d: 'No reencapuchar. Activar el dispositivo de seguridad y desechar en el contenedor de cortopunzantes.', porque: 'Reencapuchar es la causa clásica de pinchazos con aguja contaminada.' },
      { t: 'Registrar y observar', d: 'Registrar fármaco, dosis, sitio y hora. Observar el sitio y la respuesta: glicemia tras insulina, sangrado tras heparina.', porque: 'El registro del sitio permite rotar. La respuesta clínica confirma el efecto y detecta efectos adversos.' },
    ],
  },
  im: {
    nombre: 'Intramuscular', sitio: 'Ventroglúteo, técnica en Z',
    steps: [
      { t: 'Verificar la indicación', d: 'Comprobar paciente, fármaco, dosis, vía y hora, y preguntar por alergias. Revisar si el fármaco es acuoso u oleoso y el volumen.', porque: 'El volumen y la viscosidad definen el calibre de la aguja y el sitio: un volumen grande no cabe en el deltoides.' },
      { t: 'Elegir la aguja', d: 'Calibre: acuosas 20–25 G, oleosas 18–21 G. Largo para ventroglúteo en adultos: 38 mm, ajustado según la grasa del sitio. Los 25 mm habituales son para deltoides.', porque: 'La aguja debe atravesar toda la grasa. Si es corta, el fármaco queda en el tejido subcutáneo: se absorbe distinto e irrita.' },
      { t: 'Posición del paciente', d: 'Higiene de manos y guantes. Paciente en decúbito lateral o supino, con la cadera expuesta y privacidad.', porque: 'Con el músculo relajado la inyección duele menos y la aguja entra recta.' },
      { t: 'Localizar el ventroglúteo', d: 'Mano derecha para la cadera izquierda. Palma sobre el trocánter mayor y pulgar hacia el ombligo. Índice sobre la espina ilíaca anterosuperior y dedo medio abierto hacia la cresta ilíaca. Se inyecta en la V entre ambos dedos.', porque: 'Es el sitio más seguro en adultos y niños: músculo glúteo medio y menor, grueso, sin nervios ni vasos grandes. El dorsoglúteo se evita por el nervio ciático.' },
      { t: 'Limpiar la piel', d: 'Limpiar el sitio con antiséptico y dejar secar.', porque: 'Reduce la carga bacteriana de la piel que la aguja arrastra al músculo.' },
      { t: 'Desplazar la piel (Z)', d: 'Con la mano no dominante, desplazar la piel y la grasa unos 2,5 cm hacia un lado y mantenerla así.', porque: 'Es la técnica en Z: al soltar la piel después, el trayecto de la aguja queda cortado en zigzag.' },
      { t: 'Insertar a 90°', d: 'Sostener la jeringa como un dardo e insertar rápido a 90° con un movimiento firme y continuo.', porque: 'A 90° la punta recorre la menor distancia hasta el músculo.' },
      { t: 'Aspirar solo si corresponde', d: 'Aspirar solo si la política institucional o el fabricante lo indican; en vacunas, el CDC ya no lo recomienda. Si aparece sangre, descartar y preparar de nuevo.', porque: 'En los sitios recomendados no hay vasos grandes; aspirar prolonga la inyección y el dolor.' },
      { t: 'Inyectar lento', d: 'Inyectar lento y constante, cerca de 10 segundos por mL, revisando la velocidad indicada para el fármaco.', porque: 'El músculo necesita tiempo para acomodar el volumen; inyectar rápido duele y daña fibras.' },
      { t: 'Esperar, retirar y soltar', d: 'Dejar la aguja 10 segundos, retirarla en el mismo ángulo y luego soltar la piel.', porque: 'La piel vuelve a su lugar y tapa el trayecto: el fármaco no se devuelve hacia la grasa ni mancha la piel.' },
      { t: 'Cubrir y desechar', d: 'Gasa estéril con presión suave. Sin reencapuchar: dispositivo de seguridad y contenedor de cortopunzantes. Registrar sitio, hora y respuesta.', porque: 'Rotar sitios exige saber dónde fue la última dosis.' },
    ],
  },
  ev: {
    nombre: 'Endovenosa', sitio: 'Bolo por VVP con conector sin aguja',
    steps: [
      { t: 'Verificar y revisar el fármaco', d: 'Comprobar paciente, fármaco, dosis, vía y hora, alergias y compatibilidad con otras soluciones. Buscar la velocidad de administración en la guía de fármacos o del fabricante.', porque: 'Por vía EV el efecto es inmediato y no hay vuelta atrás: un bolo demasiado rápido puede causar un shock por velocidad.' },
      { t: 'Preparar con técnica aséptica', d: 'Preparar en un lugar limpio y tranquilo con técnica aséptica sin contacto. Diluir solo si lo indica el fabricante, nunca dentro de una jeringa prellenada de suero. Rotular la jeringa.', porque: 'Las jeringas prellenadas de suero están rotuladas como suero: un fármaco dentro de ellas es un error esperando ocurrir (ISMP).' },
      { t: 'Valorar el catéter', d: 'Higiene de manos y guantes. Inspeccionar el sitio: dolor, rubor, edema, filtración, apósito. La RNAO recomienda revisar el catéter periférico al menos una vez al día.', porque: 'Administrar por un catéter infiltrado deja el fármaco fuera de la vena: algunos fármacos dañan el tejido.' },
      { t: 'Desinfectar el conector', d: 'Fricción vigorosa del conector sin aguja durante al menos 5 segundos con alcohol 70 % o clorhexidina alcohólica. Dejar secar por completo, sin soplar.', porque: 'El conector es la puerta de entrada intraluminal de bacterias. La fricción arrastra el biofilm; el secado completa la acción del antiséptico.' },
      { t: 'Comprobar permeabilidad', d: 'Conectar una jeringa de 10 mL con suero fisiológico. Aspirar suave buscando retorno de sangre y luego lavar lento. Nunca forzar.', porque: 'El retorno confirma que la punta está en la vena (puede no aparecer). Forzar contra resistencia puede romper la vena o soltar un coágulo.' },
      { t: 'Desinfectar otra vez', d: 'Nueva fricción del conector de al menos 5 segundos, con otra torunda, y dejar secar.', porque: 'Cada conexión es una nueva oportunidad de contaminación.' },
      { t: 'Administrar a la velocidad indicada', d: 'Conectar la jeringa del fármaco y administrar a la velocidad del fabricante o de la guía, midiendo con reloj. Observar al paciente y el sitio.', porque: 'Contar segundos evita el error más frecuente del bolo: pasarlo más rápido de lo indicado.' },
      { t: 'Desinfectar y lavar', d: 'Desinfectar de nuevo y lavar con suero fisiológico a la misma velocidad que el fármaco, con al menos el doble del volumen interno de la vía.', porque: 'Parte de la dosis queda en el conector y la extensión. Lavar rápido sería pasar ese resto en bolo rápido.' },
      { t: 'Observar y registrar', d: 'Reanudar la infusión si corresponde. Observar la respuesta y el sitio. Registrar fármaco, dosis, velocidad, lavado, sitio y respuesta.', porque: 'Las reacciones a un bolo EV aparecen en minutos: la vigilancia inmediata es parte de la técnica.' },
    ],
  },
};

export const ABSORB = {
  ev: { k: 50, t: 'Endovenosa', d: 'El fármaco entra directo a la sangre: no hay fase de absorción. El efecto empieza en segundos y la biodisponibilidad es completa.' },
  im: { k: 0.55, t: 'Intramuscular', d: 'El músculo está muy irrigado: el fármaco pasa a los capilares más rápido que desde la grasa.' },
  sc90: { k: 0.2, t: 'Subcutánea', d: 'La grasa tiene pocos capilares: la absorción es lenta y sostenida. Por eso se usa para heparinas e insulinas.' },
};

export const DISCLAIMER = 'Escenas esquemáticas con fines educativos. Espesores de tejido aproximados de un adulto; varían según la persona y el sitio. Las curvas de absorción son ilustrativas, no la farmacocinética de un fármaco concreto. Siga siempre la prescripción, la ficha del fármaco y los protocolos de su institución.';
