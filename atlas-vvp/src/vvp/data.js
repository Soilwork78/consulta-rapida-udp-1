// ============================================================================
// Atlas Virtual de Dispositivos · Vía Venosa Periférica (VVP)
// Datos: modelo genérico, calibres, piezas y cadenas causales ("el porqué")
// Fuentes principales: páginas oficiales de cada fabricante (ver `source`),
// Infusion Nurses Society (INS) Standards of Practice 9ª ed. (2024),
// ISO 10555-5 (código de colores de calibres).
// ============================================================================

// Código de colores ISO 10555-5. Flujos de referencia: tabla del fabricante
// publicados por fabricantes (gravedad); varían según producto y largo.
export const GAUGES = {
  14: { color: '#f28c28', nombre: 'naranjo', od: 2.1, len: 32, flujo: 360,
        usos: 'Reanimación con volumen masivo, trauma mayor, cirugía con sangrado.' },
  16: { color: '#9aa0a6', nombre: 'gris', od: 1.7, len: 32, flujo: 220,
        usos: 'Trauma, transfusión masiva, cirugía mayor.' },
  18: { color: '#2e9e44', nombre: 'verde', od: 1.3, len: 32, flujo: 110,
        usos: 'Transfusión rápida, cirugía, contraste con inyector (TC).' },
  20: { color: '#f06eaa', nombre: 'rosado', od: 1.1, len: 25, flujo: 65,
        usos: 'La mayoría de las terapias en adultos; transfusión.' },
  22: { color: '#2563c9', nombre: 'azul', od: 0.9, len: 25, flujo: 38,
        usos: 'Venas pequeñas o frágiles, adulto mayor, pediatría; terapias de bajo flujo.' },
  24: { color: '#f2c500', nombre: 'amarillo', od: 0.7, len: 19, flujo: 24,
        usos: 'Neonatos, lactantes, venas muy frágiles.' },
};

// Un solo modelo genérico: representa la tecnología actual de los catéteres
// periféricos (sin marcas, para no confundir). Rasgos comunes a los productos
// vigentes de los principales fabricantes, verificados en sus fichas oficiales.
export const BRANDS = {
  generico: {
    corto: 'Catéter venoso periférico',
    fabricante: 'Modelo genérico',
    producto: 'Catéter sobre aguja con seguridad pasiva y control de sangre',
    material: 'Poliuretano', matKey: 'pu',
    seguridad: 'shield', controlSangre: true, flash: 'double',
    alas: 'small', extension: false, carcasa: 'classic', tab: true,
    calibres: [14, 16, 18, 20, 22, 24],
    inyector: { psi: null, generico: true, nota: 'Solo si el envase o las instrucciones de uso del catéter lo declaran apto para inyector. En los catéteres de poliuretano que lo declaran, el límite habitual es 300–325 psi; no todos los calibres ni todos los productos lo están.' },
    rasgos: [
      ['Seguridad pasiva', 'Un protector cubre la punta de la aguja automáticamente al retirarla: no depende de que el operador active nada. Previene punciones accidentales.'],
      ['Control de sangre', 'Un septum en el hub contiene la sangre al retirar la aguja y al desconectar: no hay que comprimir la vena ni hay derrame.'],
      ['Doble flash', 'La sangre se ve primero en la cámara (la aguja entró a la vena) y luego entre aguja y catéter (el catéter también entró).'],
      ['Poliuretano', 'Rígido a temperatura ambiente para atravesar la piel; se ablanda a 37 °C dentro de la vena, con menos flebitis mecánica que el FEP.'],
      ['Alas y pestaña', 'Las alas estabilizan y facilitan la fijación; la pestaña permite avanzar el catéter con un dedo sin girar el bisel.'],
    ],
    source: 'https://www.ins1.org/publications/infusion-nursing-standards-of-practice/',
    sourceLabel: 'INS, Standards of Practice 2024',
  },
};

// ---------------------------------------------------------------------------
// Piezas. Cada una con su cadena causal:
//   molecula -> propiedad -> diseno -> vaso -> clinica
// ---------------------------------------------------------------------------
export const PARTS = {
  cannula: {
    nombre: 'Catéter (cánula)',
    que: 'El tubo flexible que queda dentro de la vena. Es lo único que permanece en el paciente.',
    material: 'Poliuretano (PU) o FEP (fluoropolímero). Con franjas de sulfato de bario.',
    cadena: [
      ['Molécula', 'El PU es un copolímero segmentado: segmentos duros (diisocianato aromático unido por puentes de hidrógeno) y segmentos blandos (poliéter flexible).'],
      ['Propiedad', 'A temperatura ambiente los dominios duros lo hacen rígido; a 37 °C e hidratado los segmentos blandos ganan movilidad y el material se ablanda.'],
      ['Diseño', 'Rígido para atravesar la piel sin doblarse; blando una vez dentro, para acompañar la curvatura de la vena.'],
      ['Vaso', 'Un catéter blando ejerce menos presión puntual sobre el endotelio en cada movimiento del brazo.'],
      ['Clínica', 'Menos flebitis mecánica, mayor permanencia y menos reinserciones. El BaSO₄ lo hace visible en rayos X si se fractura y emboliza.'],
    ],
  },
  tip: {
    nombre: 'Punta cónica del catéter',
    que: 'El extremo del catéter, adelgazado sobre la aguja.',
    material: 'Mismo polímero, termoformado.',
    cadena: [
      ['Molécula', 'El termoplástico se deforma con calor y "recuerda" la forma al enfriarse.'],
      ['Propiedad', 'Permite una transición casi sin escalón entre la aguja y el catéter.'],
      ['Diseño', 'Punta cónica, ajustada a la aguja: sin reborde que se trabe en la piel o la pared venosa.'],
      ['Vaso', 'Menor fuerza de entrada: el catéter dilata el orificio de punción en vez de desgarrarlo.'],
      ['Clínica', 'Menos dolor, menos "pelado" de la punta (peel-back) y menos hematoma.'],
    ],
  },
  needle: {
    nombre: 'Aguja introductora',
    que: 'La guía metálica que perfora piel y vena; se retira y se desecha.',
    material: 'Acero inoxidable austenítico (tipo AISI 304: Fe + 18 % Cr + 8 % Ni) lubricado con silicona.',
    cadena: [
      ['Molécula', 'El cromo forma espontáneamente una película pasiva de Cr₂O₃ de pocos nanómetros sobre el acero.'],
      ['Propiedad', 'Resiste la corrosión, es rígido y admite un afilado muy fino; la silicona (PDMS) baja la fricción.'],
      ['Diseño', 'Bisel multifacético (lanceta/back-cut) y paredes delgadas para un lumen amplio con diámetro externo mínimo.'],
      ['Vaso', 'El bisel corta la pared venosa en un solo punto; si se punciona con el bisel hacia abajo puede atravesar la pared posterior.'],
      ['Clínica', 'Bisel hacia arriba. Nunca reintroducir la aguja en el catéter: su filo puede cortar el catéter y causar embolia por fragmento.'],
    ],
  },
  bevel: {
    nombre: 'Bisel de la aguja',
    que: 'El corte oblicuo y afilado de la punta.',
    material: 'Acero rectificado en varias facetas.',
    cadena: [
      ['Molécula', 'La red cristalina del acero mantiene un filo estable sin deformarse.'],
      ['Propiedad', 'Varias facetas = punta más aguda con menor área de contacto.'],
      ['Diseño', 'La punta corta el tejido como un bisturí, en vez de empujarlo y desgarrarlo.'],
      ['Vaso', 'Orificio de entrada más pequeño y limpio en la pared venosa.'],
      ['Clínica', 'Bisel hacia arriba, ángulo 15–30° según profundidad, y bajar el ángulo apenas aparece el flash.'],
    ],
  },
  hub: {
    nombre: 'Conector (hub) Luer hembra',
    que: 'La base del catéter donde se conectan líneas o jeringas. Su color indica el calibre.',
    material: 'Plástico de ingeniería (policarbonato/polipropileno según fabricante).',
    cadena: [
      ['Molécula', 'Polímeros rígidos de alta resistencia al impacto y a la presión.'],
      ['Propiedad', 'No se deforma con el torque de una conexión ni con la presión de un inyector.'],
      ['Diseño', 'Cono Luer estandarizado (ISO 80369-7) y código de colores ISO 10555-5.'],
      ['Vaso', 'Un hub estable transmite menos movimiento a la punta del catéter dentro de la vena.'],
      ['Clínica', 'El color permite identificar el calibre de un vistazo. Verificar compatibilidad con inyectores (psi del fabricante).'],
    ],
  },
  septum: {
    nombre: 'Septum / válvula de control de sangre',
    que: 'Una membrana elastomérica con hendidura dentro del hub.',
    material: 'Elastómero de silicona (PDMS) o similar.',
    cadena: [
      ['Molécula', 'La cadena Si–O–Si es muy flexible (Tg ≈ −125 °C): a 37 °C sus segmentos se mueven libremente.'],
      ['Propiedad', 'Elasticidad casi perfecta: la hendidura se vuelve a cerrar sola cuando sale lo que la abrió.'],
      ['Diseño', 'Se cierra al retirar la aguja y se abre cuando un Luer macho empuja el actuador.'],
      ['Vaso', 'La sangre que llega desde la vena queda contenida dentro del hub.'],
      ['Clínica', 'Menos exposición del operador a la sangre y no hay que comprimir la vena para conectar.'],
    ],
  },
  actuator: {
    nombre: 'Actuador',
    que: 'Un pequeño tubo rígido detrás del septum.',
    material: 'Plástico rígido.',
    cadena: [
      ['Molécula', 'Polímero rígido que transmite la fuerza sin comprimirse.'],
      ['Propiedad', 'Convierte el empuje del Luer macho en la apertura del septum.'],
      ['Diseño', 'Solo abre el paso cuando hay una conexión real.'],
      ['Vaso', 'Mientras no hay conexión, la vía permanece sellada.'],
      ['Clínica', 'Permite conectar y desconectar sin derrame de sangre.'],
    ],
  },
  safety: {
    nombre: 'Mecanismo de seguridad',
    que: 'Protector que cubre la punta de la aguja al retirarla.',
    material: 'Clip metálico o escudo plástico/metálico.',
    cadena: [
      ['Molécula', 'Acero elástico (clip) o polímeros rígidos (escudo).'],
      ['Propiedad', 'El clip se abre y se cierra por resorte apenas pasa el bisel.'],
      ['Diseño', 'Pasivo: se activa solo, sin que el operador tenga que hacer nada.'],
      ['Vaso', 'No interviene en la vena; protege al operador.'],
      ['Clínica', 'Previene las punciones accidentales y la transmisión de VHB, VHC y VIH. En Chile, su uso se enmarca en las normas de prevención de IAAS y la salud ocupacional.'],
    ],
  },
  housing: {
    nombre: 'Cámara de flashback y empuñadura',
    que: 'La carcasa transparente unida a la aguja.',
    material: 'Policarbonato transparente.',
    cadena: [
      ['Molécula', 'El policarbonato es amorfo (sin cristales que dispersen la luz): es transparente.'],
      ['Propiedad', 'Deja ver la sangre en cuanto llega.'],
      ['Diseño', 'La sangre entra por el lumen de la aguja y llena la cámara: es la confirmación visual de que se entró al vaso.'],
      ['Vaso', 'La sangre sube por la presión venosa, que es mayor con la ligadura puesta.'],
      ['Clínica', 'Flash = la aguja está en la vena; el catéter aún no. Por eso se baja el ángulo y se avanza 1–2 mm más.'],
    ],
  },
  vent: {
    nombre: 'Tapón de venteo',
    que: 'El tapón poroso al final de la cámara.',
    material: 'Membrana hidrofóbica microporosa.',
    cadena: [
      ['Molécula', 'Material de baja energía superficial: el agua no lo moja.'],
      ['Propiedad', 'Deja pasar el aire, pero la sangre no puede atravesarlo (presión capilar).'],
      ['Diseño', 'El aire desplazado sale y la cámara se llena de sangre sin derramarla.'],
      ['Vaso', 'Sin venteo, el aire atrapado frenaría el flash.'],
      ['Clínica', 'El flash es más rápido y confiable.'],
    ],
  },
  wings: {
    nombre: 'Alas / plataforma de estabilización',
    que: 'Superficie plana que apoya en la piel.',
    material: 'Plástico semiflexible.',
    cadena: [
      ['Molécula', 'Polímero con flexibilidad intermedia.'],
      ['Propiedad', 'Se adapta a la piel sin quebrarse.'],
      ['Diseño', 'Más área de apoyo = más estabilidad y mejor fijación.'],
      ['Vaso', 'Menos micromovimiento de la punta, que es lo que irrita el endotelio.'],
      ['Clínica', 'Menos flebitis mecánica, infiltración y salida accidental (INS 2024 recomienda estabilizar todo catéter).'],
    ],
  },
  extension: {
    nombre: 'Extensión integrada y conector sin aguja',
    que: 'Línea corta que aleja las conexiones del sitio de punción.',
    material: 'Tubo plástico transparente y flexible, pinza y conector sin aguja o tapón de venteo.',
    cadena: [
      ['Molécula', 'Polímeros flexibles y transparentes.'],
      ['Propiedad', 'Absorben los tirones sin transmitirlos al catéter.'],
      ['Diseño', 'La infusión entra por el conector del extremo, recorre la línea y entra al hub por un puerto lateral: nunca por la parte trasera, que es un septum sellado. La pinza permite cambiar el tapón o el conector sin derrame.'],
      ['Vaso', 'Cada conexión hecha directamente en el hub mueve la punta dentro de la vena; la extensión lo evita.'],
      ['Clínica', 'Menos manipulación del sitio, menos contaminación y menos complicaciones mecánicas.'],
    ],
  },
  tab: {
    nombre: 'Pestaña antirrotación / de empuje',
    que: 'Saliente del hub para apoyar el dedo.',
    material: 'Plástico rígido.',
    cadena: [
      ['Molécula', 'Polímero rígido.'],
      ['Propiedad', 'No se dobla al empujar.'],
      ['Diseño', 'Permite avanzar el catéter con un dedo sin girar el bisel.'],
      ['Vaso', 'Avance controlado del catéter sobre la aguja, sin empujar la aguja más adentro.'],
      ['Clínica', 'Menor riesgo de atravesar la pared posterior de la vena.'],
    ],
  },
  cap: {
    nombre: 'Capuchón protector',
    que: 'Funda que protege la cánula hasta el uso.',
    material: 'Polipropileno.',
    cadena: [
      ['Molécula', 'Polímero inerte, compatible con esterilización.'],
      ['Propiedad', 'Rígido y liviano.'],
      ['Diseño', 'Protege el filo y la esterilidad.'],
      ['Vaso', '—'],
      ['Clínica', 'Retirarlo en línea recta, sin girar, para no dañar la punta del catéter.'],
    ],
  },
};

// Notas por modelo (vacío: hay un solo modelo genérico)
export const BRAND_PART_NOTES = {};

// ---------------------------------------------------------------------------
// Escalas del recorrido
// ---------------------------------------------------------------------------
export const MODES = [
  { id: 'exterior', label: 'Exterior', escala: '1 : 1', unidad: 'centímetros', pregunta: '¿Qué estoy viendo?' },
  { id: 'despiece', label: 'Despiece', escala: '1 : 1', unidad: 'componentes', pregunta: '¿De qué está hecho y para qué sirve cada parte?' },
  { id: 'interior', label: 'Interior (corte)', escala: '× 5', unidad: 'milímetros', pregunta: '¿Cómo funciona por dentro?' },
  { id: 'calibre', label: 'Calibre y flujo', escala: '× 10', unidad: 'mm · hemodinámica', pregunta: '¿Por qué importa el calibre?' },
  { id: 'biomaterial', label: 'Biomaterial a 37 °C', escala: '× 20', unidad: 'mm – µm', pregunta: '¿Por qué ese material?' },
  { id: 'molecular', label: 'Molecular', escala: '× 10 000 000', unidad: 'nanómetros', pregunta: '¿Qué pasa a nivel molecular?' },
  { id: 'tecnica', label: 'Técnica paso a paso', escala: '1 : 1', unidad: 'escena clínica', pregunta: '¿Cómo se instala correctamente?' },
  { id: 'insercion', label: 'Inserción en la vena', escala: 'in vivo', unidad: 'mm', pregunta: '¿Cómo se usa y por qué cada paso?' },
  { id: 'practica', label: 'Hazlo tú', escala: 'in vivo', unidad: 'tus manos', pregunta: '¿Qué pasa si cambio el ángulo?' },
  { id: 'complicaciones', label: 'Complicaciones', escala: 'in vivo', unidad: 'minutos – días', pregunta: '¿Qué puede salir mal y por qué?' },
  { id: 'error', label: 'Encuentra el error', escala: 'in vivo', unidad: 'casos', pregunta: '¿Qué está mal en esta escena?' },
];

// ---------------------------------------------------------------------------
// Interior: pasos de funcionamiento
// ---------------------------------------------------------------------------
export const INTERIOR_STEPS = [
  { t: 'Armado', d: 'La aguja recorre todo el catéter y lo sobrepasa 1–2 mm. Ese desfase es la razón de un paso clave de la técnica: cuando la aguja ya está en la vena, la punta del catéter todavía no.',
    porque: 'Por eso, apenas aparece el flash, se baja el ángulo y se avanza 1–2 mm antes de deslizar el catéter.' },
  { t: 'Flash primario', d: 'La sangre, impulsada por la presión venosa, sube por el lumen de la aguja hasta la cámara transparente. El venteo hidrofóbico deja salir el aire, pero no la sangre.',
    porque: 'El flash primario solo confirma que la PUNTA DE LA AGUJA entró al vaso.' },
  { t: 'Flash secundario', d: 'Una muesca o ranura en la aguja deja que la sangre fluya hacia el espacio entre la aguja y el catéter, donde se ve a través de la pared del catéter.',
    porque: 'Confirma que también el CATÉTER está en la vena (doble flash).' },
  { t: 'Retiro de la aguja', d: 'Al retirar la aguja, el mecanismo pasivo cubre el bisel. El septum se cierra detrás de la aguja y la sangre queda contenida en el hub.',
    porque: 'Seguridad pasiva = cero punciones accidentales. Control de sangre = no hay que comprimir la vena ni hay derrame.' },
  { t: 'Conexión', d: 'El Luer macho empuja el actuador, que abre la hendidura del septum: ahora la vía es continua desde la línea hasta la vena.',
    porque: 'La vía solo se abre cuando hay una conexión real, y se vuelve a sellar al desconectar (en los septum multiacceso).' },
];

// ---------------------------------------------------------------------------
// Inserción: pasos clínicos (INS 2024 + buenas prácticas)
// ---------------------------------------------------------------------------
export const INSERTION_STEPS = [
  { t: 'Valoración y elección', d: 'Se elige la vena (de distal a proximal, evitando flexuras y válvulas) y el calibre más pequeño que permita la terapia.',
    porque: 'La relación catéter/vena idealmente ≤ 45 %: debe quedar sangre circulando alrededor del catéter para diluir lo que se infunde y no estancarse (menos trombosis y flebitis química). Ante acceso difícil, la INS recomienda guiar con ecografía.' },
  { t: 'Ligadura', d: 'Ligadura 10–15 cm por sobre el sitio. La vena se dilata y el flujo se enlentece.',
    porque: 'Se ocluye el retorno venoso, pero no el arterial: aumenta la presión y el diámetro de la vena. Un blanco más grande y con más presión da un flash más rápido.' },
  { t: 'Antisepsia', d: 'Clorhexidina alcohólica de al menos 2 % (INS 2024; la guía CDC 2011 acepta > 0,5 %), con fricción, y dejar secar por completo (sin soplar ni abanicar).',
    porque: 'El alcohol actúa rápido y la clorhexidina se une a la queratina de la piel (efecto residual). Recién seca alcanza su acción completa; puncionar húmedo arrastra bacterias, arde y puede introducir antiséptico a la vena (INS 2024 lo menciona como causa de flebitis química).' },
  { t: 'Punción', d: 'Bisel hacia arriba, ángulo de 15–30° según la profundidad, piel traccionada. Avanzar hasta ver el flash.',
    porque: 'Bisel arriba: la punta corta la pared anterior primero y es menos probable atravesar la pared posterior. Traccionar la piel fija la vena para que no "ruede".' },
  { t: 'Bajar el ángulo y avanzar 1–2 mm', d: 'Con el flash, se baja el ángulo casi paralelo a la piel y se avanza un poco más.',
    porque: 'La aguja sobresale 1–2 mm del catéter: si se desliza el catéter apenas aparece el flash, su punta queda fuera de la vena o rasga la pared.' },
  { t: 'Deslizar el catéter', d: 'Se fija la aguja y se avanza solo el catéter hasta el hub (con la pestaña de empuje).',
    porque: 'El catéter blando sigue el eje de la vena; la aguja rígida no. Nunca reintroducir la aguja: puede cortar el catéter y causar embolia.' },
  { t: 'Soltar ligadura y retirar la aguja', d: 'Primero se suelta la ligadura y luego se retira la aguja; se activa la protección pasiva.',
    porque: 'Con la ligadura puesta la presión venosa es alta y la sangre se derramaría. El control de sangre evita comprimir la vena; en catéteres sin esa función, hay que comprimir proximalmente.' },
  { t: 'Conectar, lavar y fijar', d: 'Conectar la extensión, lavar con SF 0,9 % con técnica pulsátil, fijar con apósito transparente estéril y rotular.',
    porque: 'El lavado pulsátil genera turbulencia que limpia el lumen. El apósito transparente permite vigilar el sitio. Se retira por indicación clínica, no por rutina.' },
  { t: 'Dentro de la vena', d: 'Vista endoluminal: la punta flota en el torrente sanguíneo.',
    porque: 'El infusato sale y se diluye en la sangre que pasa alrededor del catéter. Si el catéter ocupa casi todo el lumen, la dilución falla: el endotelio queda expuesto a pH y osmolaridad extremos (flebitis química) y el flujo lento favorece la trombosis.' },
];

// ---------------------------------------------------------------------------
// Molecular: pestañas
// ---------------------------------------------------------------------------
export const MOLECULES = {
  pu: {
    corto: 'Cánula · poliuretano', parte: 'cannula',
    donde: 'La cánula: el tubo blando que queda dentro de la vena.',
    pregunta: '¿Cómo puede un tubo ser firme para atravesar la piel y blando una vez dentro de la vena?',
    respuesta: 'Por su estructura: zonas duras que amarran las cadenas entre sí y zonas blandas que se relajan con el calor y el agua del cuerpo.',
    nombre: 'Poliuretano (PU)',
    sub: 'Copolímero segmentado: dominios duros (MDI-uretano) + segmentos blandos (poliéter)',
    cadena: [
      ['Molécula', 'Los grupos uretano (–NH–CO–O–) de cadenas vecinas forman puentes de hidrógeno N–H···O=C: son los "dominios duros". Los segmentos de poliéter son "resortes" blandos.'],
      ['Temperatura', 'A 20 °C los segmentos blandos están más restringidos y el catéter es rígido. A 37 °C y con agua absorbida, se mueven libremente (mira la animación con el control de temperatura).'],
      ['Propiedad', 'Rígido al insertar, blando dentro de la vena. Los dominios duros no se funden a 37 °C: dan resistencia al acodamiento.'],
      ['Clínica', 'Se adapta a la vena, menos flebitis mecánica, mayor permanencia. Sus paredes resistentes permiten paredes más delgadas y, por lo tanto, un lumen mayor para el mismo calibre externo.'],
    ],
  },
  steel: {
    corto: 'Aguja · acero', parte: 'needle',
    donde: 'La aguja: perfora piel y vena, y se retira. Nunca queda dentro del paciente.',
    pregunta: '¿Cómo una aguja tan fina corta la piel sin doblarse ni oxidarse con la sangre?',
    respuesta: 'Una red metálica muy rígida permite un filo de pocos micrones, y una película de óxido de cromo de 1–3 nm la protege de la corrosión.',
    nombre: 'Acero inoxidable + capa pasiva de Cr₂O₃',
    sub: 'Red cúbica centrada en las caras (austenita): Fe, Cr (≈18 %), Ni (≈8 %)',
    cadena: [
      ['Molécula', 'El cromo expuesto reacciona con el oxígeno del aire y forma una película de Cr₂O₃ de 1–3 nm que se regenera sola si se raya.'],
      ['Propiedad', 'No se oxida en contacto con la sangre, es muy rígido y permite afilados de pocos micrones.'],
      ['Diseño', 'Paredes ultradelgadas: lumen amplio con un diámetro externo mínimo. Se lubrica con silicona para bajar la fricción.'],
      ['Clínica', 'El filo que facilita la punción es el mismo que corta el catéter si se reintroduce la aguja. Es de un solo uso y se desecha en un contenedor de cortopunzantes.'],
    ],
  },
  pdms: {
    corto: 'Septum · silicona', parte: 'septum',
    donde: 'El septum (válvula de control de sangre) dentro del conector, y el lubricante de la aguja y la cánula.',
    pregunta: '¿Cómo se cierra solo el catéter cuando sale la aguja, sin que salga sangre?',
    respuesta: 'La silicona es un elastómero: sus cadenas giran casi sin restricción y recuperan su forma al instante, cerrando la hendidura.',
    nombre: 'Silicona (PDMS)',
    sub: 'Septum, válvulas y lubricante: esqueleto –Si–O–Si– con grupos metilo',
    cadena: [
      ['Molécula', 'El enlace Si–O es largo y su ángulo es muy abierto: la cadena rota casi sin restricción (Tg ≈ −125 °C).'],
      ['Propiedad', 'Elastómero que recupera su forma de inmediato; hidrófobo y biocompatible.'],
      ['Diseño', 'La hendidura del septum se cierra sola al salir la aguja o el Luer. Como lubricante, una capa delgada de PDMS reduce la fuerza de inserción.'],
      ['Clínica', 'Control de sangre sin compresión venosa; inserción menos dolorosa.'],
    ],
  },
  sangre: {
    corto: 'Sangre · superficie', parte: 'blood',
    donde: 'Toda superficie del catéter que toca la sangre: la punta y las paredes interna y externa de la cánula.',
    pregunta: '¿Por qué un catéter se tapa o se infecta aunque el material sea bueno?',
    respuesta: 'En segundos se cubre de proteínas de la sangre; sobre ellas se pegan plaquetas, fibrina y, después, bacterias.',
    nombre: 'Interfaz catéter–sangre',
    sub: 'Lo primero que "ve" la sangre no es el plástico: es una capa de proteínas',
    cadena: [
      ['Molécula', 'En segundos, las proteínas plasmáticas se adsorben en la superficie del catéter. Primero la albúmina, luego el fibrinógeno, que la desplaza (efecto Vroman).'],
      ['Propiedad', 'El fibrinógeno adsorbido se despliega y expone sitios que activan y adhieren plaquetas. Las superficies hidrófobas adsorben y despliegan más proteína.'],
      ['Vaso', 'Plaquetas + fibrina forman una vaina alrededor del catéter. Las bacterias se adhieren a esa vaina (biofilm).'],
      ['Clínica', 'Explica la oclusión, la trombosis y la bacteriemia asociada a catéter. Por eso importan el lavado, la permanencia mínima necesaria y los materiales menos trombogénicos.'],
    ],
  },
  fep: {
    corto: 'FEP · comparar', parte: 'cannula',
    donde: 'Cánulas de fluoropolímero, que todavía existen. Sirve para comparar con el poliuretano.',
    pregunta: '¿Por qué no da igual de qué plástico sea la cánula?',
    respuesta: 'El FEP no se ablanda a 37 °C: queda rígido dentro de la vena y roza el endotelio con cada movimiento del brazo.',
    nombre: 'FEP (fluoropolímero)',
    sub: 'Fluoropolímero: esqueleto de carbono completamente rodeado de flúor',
    cadena: [
      ['Molécula', 'Cada carbono está rodeado de flúor. El enlace C–F es uno de los más fuertes de la química orgánica, y la cadena forma una hélice rígida "blindada" por flúor.'],
      ['Temperatura', 'A 37 °C prácticamente no cambia: no absorbe agua ni se ablanda.'],
      ['Propiedad', 'Superficie muy lisa y de baja energía (antiadherente), pero rígida.'],
      ['Clínica', 'Se inserta con facilidad, pero su rigidez mantiene la presión sobre el endotelio en cada movimiento: más flebitis mecánica que el PU. Requiere paredes más gruesas.'],
    ],
  },
};

export const DISCLAIMER = 'Modelo 3D genérico y esquemático con fines docentes: representa la tecnología actual de los catéteres periféricos, no un producto específico. Antes de usar un catéter, consulte sus instrucciones de uso y los protocolos de su institución.';
