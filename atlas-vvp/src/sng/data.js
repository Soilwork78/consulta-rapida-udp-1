// Sonda nasogástrica (SNG). Datos verificados el 20-12-2026 contra fichas oficiales y guías:
// NHS England (Initial placement checks, 2016; Patient Safety Alert 2019), BAPEN NGSIG, RCH Melbourne (2024),
// ASPEN, ESPEN, AACN, FDA (ISO 80369-3), Taylor et al. 2020, Torsy et al. 2022.
export const SRC = {
  nhs: 'https://www.england.nhs.uk/wp-content/uploads/2016/07/Resource_set_-_Initial_placement_checks_for_NG_tubes_1.pdf',
  nhs2019: 'https://www.england.nhs.uk/wp-content/uploads/2019/12/Patient_Safety_Alert_Stage_2_-_NG_tube_resource_set.pdf',
  bapen: 'https://www.bapen.org.uk/pdfs/ngsig/a-position-paper-on-nasogastric-tube-safety-v2.pdf',
  rch: 'https://www.rch.org.au/rchcpg/hospital_clinical_guideline_index/Nasogastric_and_Orogastric_Tube_Insertion_and_Management/',
  taylor: 'https://pubmed.ncbi.nlm.nih.gov/32406552/',
  aspen: 'https://nutritioncare.org/wp-content/uploads/2025/02/Nursing-Care-of-the-Patient-with-an-Enteral-Feeding-Tube-ENFit-12-18-14.pdf',
  fda: 'https://www.fda.gov/media/115846/download',
};

// Fr = diámetro externo en mm × 3 (12 Fr = 4,0 mm según las tablas de Cardinal Health)
export const FR = {
  8: { color: '#60a5fa' }, 10: { color: '#22c55e' }, 12: { color: '#f8fafc' },
  14: { color: '#a3e635' }, 16: { color: '#fb923c' }, 18: { color: '#f87171' },
};
export const frMM = f => f / 3;

export const BRANDS = {
  salem: {
    corto: 'Salem Sump™', fabricante: 'Cardinal Health', producto: 'Salem Sump™ Tube · doble lumen de PVC',
    tipo: 'sump', material: 'pvc', calibres: [8, 10, 12, 14, 16, 18], uso: 'Descompresión y drenaje gástrico (también alimentación y medicamentos)',
    largo: '61 cm (6–8 Fr) · 91 cm (10 Fr) · 122 cm (12–18 Fr)',
    source: 'https://www.cardinalhealth.com/en/product-solutions/medical/enteral-feeding/gastrointestinal-products/nasogastric-tubes/salem-sump-tube.html',
    rasgos: [
      ['Doble lumen', 'Un lumen para la aspiración y otro más delgado de ventilación ("sump"), que se abre al exterior por la cola azul.'],
      ['Lumen de ventilación', 'Deja entrar aire cuando el estómago ya se vació: iguala el vacío y evita que los ojos de aspiración se peguen a la mucosa gástrica y la dañen (ficha Cardinal Health).'],
      ['Sentinel Line™ y Sentinel Eye™', 'Línea radiopaca a lo largo del tubo para verlo en la radiografía.'],
      ['Marcas en cm', 'Permiten saber cuánto tubo se ha introducido y registrar la marca a la salida de la narina (10 Fr no las trae).'],
      ['PVC', 'Firme para calibres grandes y uso de corta duración. Cardinal también fabrica versiones de silicona y con válvula antirreflujo.'],
    ],
  },
  kangaroo: {
    corto: 'Kangaroo™', fabricante: 'Cardinal Health', producto: 'Kangaroo™ Feeding Tube, punta estándar con peso · poliuretano',
    tipo: 'feed', material: 'pu', calibres: [8, 10, 12], uso: 'Alimentación enteral nasogástrica o nasoduodenal',
    largo: '91, 109 o 140 cm',
    source: 'https://www.cardinalhealth.com/en/product-solutions/medical/enteral-feeding/adult-nasogastric-feeding-tubes/kangaroo-feeding-tubes-with-standard-tip.html',
    rasgos: [
      ['Poliuretano radiopaco', 'Tubo blando y fino para alimentación prolongada; todo el material se ve en la radiografía. Sin DEHP.'],
      ['Punta con peso (3 g o 5 g)', 'Una punta más pesada y delgada para facilitar la inserción, según el fabricante.'],
      ['Estilete de flujo (opcional)', 'Da la rigidez que el poliuretano no tiene para pasar la sonda. Se retira después de instalar; la sonda es compatible con RM solo sin estilete.'],
      ['Conector enteral (ENFit®)', 'Puerto morado incompatible con conexiones Luer o IV: evita administrar alimentación por una vía venosa.'],
      ['Marcas en cm', 'Para guiar la profundidad y registrar la marca a la salida de la narina.'],
    ],
  },
  freka: {
    corto: 'Freka®', fabricante: 'Fresenius Kabi', producto: 'Freka® sonda nasogástrica de alimentación · poliuretano',
    tipo: 'feed', material: 'pu', calibres: [8, 10, 12], uso: 'Alimentación enteral',
    largo: 'según referencia',
    source: 'https://www.fresenius-kabi.com/content/dam/fresenius-kabi/gb/products/product-documents/enteral-nutrition/en-datacards/freka-peg-gastric-feeding-tube/EN02027%20Freka%20Tube%20Range%20Booklet.pdf.coredownload.inline.pdf',
    rasgos: [
      ['Poliuretano', 'Material compatible con los tejidos para alimentación de larga duración. Sin PVC ni DEHP.'],
      ['3 franjas radiopacas', 'Mejor visibilidad de la sonda en la radiografía.'],
      ['Marcas cada 1 cm', 'Para guiar la inserción y vigilar desplazamientos.'],
      ['Conector ENFit®', 'Conector enteral según ISO 80369-3, que no encaja en sistemas IV.'],
    ],
  },
};

export const PARTS = {
  tip: { nombre: 'Punta', que: 'Extremo distal cerrado y redondeado que avanza por la narina, la faringe y el esófago.', material: 'Mismo material del tubo (PVC o poliuretano); en Kangaroo™ con peso.',
    cadena: [['Forma', 'Redondeada y cerrada: avanza sin cortar la mucosa.'], ['Diseño', 'En sondas de alimentación, la punta con peso ayuda a la inserción (Cardinal Health).'], ['Clínica', 'Ante resistencia se detiene el avance y se corrige la dirección: nunca se fuerza (RCH 2024).']] },
  eyes: { nombre: 'Ojos laterales', que: 'Orificios cerca de la punta por donde entra o sale el contenido.', material: 'Perforaciones del tubo.',
    cadena: [['Física', 'La salida no está en la punta: se mide la longitud hasta el último orificio (RCH: puede estar a 5–20 mm de la punta).'], ['Diseño', 'Varios ojos: si uno se tapa o se apoya en la mucosa, otro sigue funcionando.'], ['Clínica', 'Con aspiración continua sin ventilación, la mucosa puede succionarse dentro del ojo (ver Interior).']] },
  xray: { nombre: 'Línea radiopaca', que: 'Franja o material que se ve en la radiografía.', material: 'Aditivo radiopaco en el polímero.',
    cadena: [['Física', 'El aditivo atenúa los rayos X más que el tejido: la sonda aparece blanca.'], ['Clínica', 'La radiografía es el estándar de referencia para confirmar la posición (RCH 2024) y es obligatoria si no se obtiene aspirado con pH 1–5,5 (NHS England).']] },
  marks: { nombre: 'Marcas en cm', que: 'Graduación a lo largo del tubo.', material: 'Impresas en el tubo.',
    cadena: [['Diseño', 'Permiten saber cuánto se introdujo y registrar la marca exacta en la narina.'], ['Límite', 'Una marca externa sin cambios no descarta un desplazamiento interno: la sonda puede enrollarse por dentro (NHS England).'], ['Clínica', 'Registrar la marca en cm a la salida de la narina y revisarla antes de cada uso.']] },
  vent: { nombre: 'Lumen de ventilación (cola azul)', que: 'Segundo lumen, delgado, abierto al aire.', material: 'PVC.',
    cadena: [['Física', 'Al vaciarse el estómago, la aspiración genera vacío. Si entra aire por la ventilación, la presión se iguala.'], ['Propiedad', 'Sin vacío, los ojos de aspiración no se pegan a la pared gástrica (ficha Cardinal Health).'], ['Clínica', 'Es una vía de aire, no de administración: no se usa para dar medicamentos ni alimentación.']] },
  connector: { nombre: 'Conector', que: 'Extremo proximal donde se conectan la aspiración, la jeringa o la línea de alimentación.', material: 'Plástico rígido; versiones ENFit®.',
    cadena: [['Riesgo', 'Conectar alimentación a un catéter IV puede matar o causar daño grave (FDA).'], ['Diseño', 'ISO 80369-3 (ENFit®) define conectores enterales que no encajan en sistemas Luer o IV.'], ['Clínica', 'Usar jeringas enterales y revisar el trayecto de la línea desde el paciente hasta la bolsa.']] },
  stylet: { nombre: 'Estilete (guía)', que: 'Alambre interno, flexible pero más rígido que el poliuretano.', material: 'Metal o polímero rígido.',
    cadena: [['Propiedad', 'Las sondas finas son muy blandas: el estilete les da rigidez para pasar (NHS England).'], ['Riesgo', 'Esa misma rigidez puede llevar la sonda a la vía aérea sin resistencia.'], ['Clínica', 'Se retira antes de usar la sonda. Nunca se reintroduce con la sonda instalada (advertencia del fabricante).']] },
};

export const MODES = [
  { id: 'exterior', label: 'Exterior', escala: '1 : 1', unidad: 'centímetros', pregunta: '¿Qué estoy viendo?' },
  { id: 'interior', label: 'Interior (corte)', escala: '× 6', unidad: 'milímetros', pregunta: '¿Cómo funciona por dentro?' },
  { id: 'molecular', label: 'Molecular', escala: '× 10 000 000', unidad: 'nanómetros', pregunta: '¿Por qué PVC o poliuretano?' },
  { id: 'insercion', label: 'Instalación', escala: 'in vivo', unidad: 'cm', pregunta: '¿Cómo se instala y por qué cada paso?' },
  { id: 'practica', label: 'Hazlo tú', escala: 'in vivo', unidad: 'tus manos', pregunta: '¿Por qué tragar en el momento justo?' },
  { id: 'viaje', label: 'Viaje en la punta', escala: 'primera persona', unidad: 'cm', pregunta: '¿Por dónde puede ir la sonda?' },
  { id: 'verificacion', label: 'Verificar posición', escala: 'in vivo', unidad: 'pH · Rx', pregunta: '¿Cómo sé dónde quedó la punta?' },
  { id: 'complicaciones', label: 'Complicaciones', escala: 'in vivo', unidad: 'minutos – días', pregunta: '¿Qué puede salir mal y por qué?' },
  { id: 'error', label: 'Encuentra el error', escala: 'in vivo', unidad: 'casos', pregunta: '¿Qué está mal en esta escena?' },
];

export const INTERIOR = {
  sump: [
    { t: 'Dos lúmenes', d: 'Corte del Salem Sump™: un lumen grande de aspiración y uno pequeño de ventilación, que se abre al aire por la cola azul.', porque: 'Separar las funciones permite aspirar por un lado mientras entra aire por el otro.', st: { suction: 0, empty: 0, vent: 1 } },
    { t: 'Aspiración', d: 'Con la aspiración conectada, el contenido gástrico entra por los ojos y sale por el lumen grande.', porque: 'La sonda de descompresión saca aire y líquido del estómago (p. ej., en obstrucción intestinal o íleo).', st: { suction: 1, empty: 0, vent: 1 } },
    { t: 'Estómago vacío sin ventilación', d: 'Si no entra aire, la aspiración sigue tirando cuando ya no queda líquido: se forma vacío y la mucosa se pega a los ojos.', porque: 'Es lo que pasa con una sonda de un solo lumen bajo aspiración continua: la mucosa queda atrapada y la sonda deja de drenar.', st: { suction: 1, empty: 1, vent: 0 } },
    { t: 'Con ventilación', d: 'Por el lumen pequeño entra aire (celeste): iguala la presión y la mucosa se suelta.', porque: 'Según la ficha de Cardinal Health, así se evita que los ojos de aspiración se adhieran a la pared gástrica y la dañen.', st: { suction: 1, empty: 1, vent: 1 } },
  ],
  feed: [
    { t: 'Un lumen fino', d: 'Corte de una sonda de alimentación de poliuretano: un solo lumen, pared delgada y blanda.', porque: 'Para alimentar no se necesita aspiración: basta un lumen pequeño, más cómodo para el paciente.', st: { stylet: 1, flow: 0, clog: 0 } },
    { t: 'Estilete adentro', d: 'El estilete ocupa el lumen y da rigidez durante la inserción.', porque: 'El poliuretano es muy blando: sin guía se doblaría en la faringe.', st: { stylet: 1, flow: 0, clog: 0 } },
    { t: 'Retirar el estilete', d: 'Una vez confirmada la posición, el estilete sale y el lumen queda libre.', porque: 'Nunca se vuelve a introducir con la sonda instalada (advertencia del fabricante).', st: { stylet: 0, flow: 0, clog: 0 } },
    { t: 'Alimentación y lavado', d: 'La fórmula pasa por el lumen. Lavar con al menos 30 mL de agua antes y después de cada bolo y de cada medicamento (ASPEN).', porque: 'Un lumen pequeño, una fórmula viscosa y rica en proteínas y los medicamentos favorecen la obstrucción (ESPEN).', st: { stylet: 0, flow: 1, clog: 0 } },
  ],
};

export const INSERTION_STEPS = [
  { t: 'Valorar', d: 'Revisar ambas narinas y descartar obstrucciones. Si se reinstala, alternar la narina si es posible.', porque: 'Fractura de base de cráneo o trauma facial grave contraindican la vía nasal (RCH 2024): la sonda podría seguir un trayecto falso.' },
  { t: 'Medir (NEX)', d: 'Nariz → lóbulo de la oreja → apéndice xifoides. Marcar esa longitud en la sonda.', porque: 'Es solo una guía inicial (BAPEN). Taylor et al. 2020 mostró que NEX tiende a quedar corta y dejar la punta en el esófago: por eso la posición siempre se confirma después.' },
  { t: 'Posicionar', d: 'Sentado si es posible, sin hiperextender el cuello; cabeza levemente hacia adelante.', porque: 'La cabeza levemente hacia adelante ayuda a cerrar la epiglotis y abrir el esófago (RCH 2024).' },
  { t: 'Lubricar', d: 'Con agua o lubricante hidrosoluble.', porque: 'Nunca un lubricante oleoso: si el paciente lo inhala durante la inserción, puede causar neumonía aspirativa (RCH 2024).' },
  { t: 'Introducir por la narina', d: 'Dirigir la sonda hacia atrás, paralela al tabique, y luego hacia abajo.', porque: 'El piso de la fosa nasal va casi horizontal hacia atrás: apuntar hacia arriba choca con los cornetes.' },
  { t: 'Deglutir y avanzar', d: 'Pedir al paciente que trague y avanzar con cada deglución hasta la marca.', porque: 'Al tragar, la epiglotis cubre la laringe y el esófago se abre: la sonda tiende a seguir el camino digestivo.' },
  { t: 'Si tose o se ahoga: detener', d: 'Detener el avance; la sonda puede estar enrollada en la faringe. Retirar un poco y reintentar.', porque: 'Con compromiso de conciencia puede no haber tos ni distrés aunque la sonda esté en la vía aérea (RCH 2024).' },
  { t: 'Fijar y registrar', d: 'Fijar sin que el tubo presione el ala nasal. Registrar la marca en cm a la salida de la narina.', porque: 'La presión sobre la narina produce lesiones por presión (RCH 2024); la marca registrada permite detectar desplazamientos.' },
  { t: 'Confirmar antes de usar', d: 'Aspirar y medir pH (1–5,5) o pedir radiografía. Nada entra por la sonda antes de confirmar.', porque: 'Introducir líquidos o medicamentos en la vía respiratoria por una sonda mal ubicada es un "Never Event" (NHS England).' },
];

// Métodos de verificación: ok = aceptado para la posición inicial (NHS England 2016)
export const METHODS = [
  { id: 'ph', t: 'pH del aspirado 1–5,5', ok: true, d: 'Primera línea: un pH entre 1 y 5,5 excluye la vía respiratoria (NHS England). Aspirar unos mL para que el líquido venga del estómago y no del tubo (RCH: ~2,5 mL en niños).', lim: 'Con antiácidos (IBP, anti-H2) el pH gástrico puede ser ≥ 6: si no se logra pH 1–5,5, se requiere radiografía.' },
  { id: 'rx', t: 'Radiografía', ok: true, d: 'Estándar de referencia (RCH 2024). Obligatoria si no se obtiene aspirado en rango seguro (NHS England).', lim: 'Confirmar que se mira la radiografía más reciente y del paciente correcto (NPSA 2011). Es radiación: no se repite antes de cada uso.' },
  { id: 'whoosh', t: 'Auscultar al insuflar aire ("whoosh")', ok: false, d: 'NO usar (NHS England).', lim: 'El sonido se transmite al epigastrio aunque la punta esté en el pulmón, el esófago o el yeyuno (Fan et al. 2017, citado por RCH).' },
  { id: 'litmus', t: 'Papel tornasol azul', ok: false, d: 'NO usar (NHS England).', lim: 'Solo dice "ácido o no": no entrega el valor de pH que exige el rango 1–5,5.' },
  { id: 'bubble', t: 'Burbujas bajo el agua', ok: false, d: 'NO usar (NHS England).', lim: 'Las burbujas pueden venir del estómago, del esófago o de la vía aérea: no indican dónde está la punta.' },
  { id: 'distress', t: 'Ausencia de tos o distrés', ok: false, d: 'NO interpretarlo como posición correcta (NHS England).', lim: 'Con compromiso de conciencia, la sonda en la vía aérea puede no dar síntomas.' },
  { id: 'look', t: 'Aspecto del aspirado', ok: false, d: 'NO interpretarlo como posición correcta (NHS England).', lim: 'Las secreciones respiratorias y el contenido gástrico pueden verse parecidos.' },
  { id: 'mark', t: 'Marca externa sin cambios', ok: false, d: 'Útil para vigilar, pero no confirma la posición.', lim: 'Una longitud externa sin cambios no descarta un desplazamiento interno (NHS England).' },
];

export const MOLECULE_TABS = {
  pvc: { src: 'foley', label: 'PVC' },
  pu: { src: 'vvp', label: 'Poliuretano' },
  pdms: { src: 'foley', label: 'Silicona' },
};

export const DISCLAIMER = 'Modelos esquemáticos con fines docentes: anatomía simplificada en corte sagital, proporciones aproximadas y tubo acortado. No reemplaza las instrucciones del producto ni el protocolo local.';
