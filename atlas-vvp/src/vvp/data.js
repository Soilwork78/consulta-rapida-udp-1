// ============================================================================
// Atlas Virtual de Dispositivos · Vía Venosa Periférica (VVP)
// Datos: marcas, calibres, piezas y cadenas causales ("el porqué")
// Fuentes principales: páginas oficiales de cada fabricante (ver `source`),
// Infusion Nurses Society (INS) Standards of Practice 9ª ed. (2024),
// ISO 10555-5 (código de colores de calibres).
// ============================================================================

// Código de colores ISO 10555-5. Flujos de referencia: tabla del fabricante
// ICU Medical (Jelco ViaValve, gravedad); varían según marca y largo.
// Cuando una marca publica sus propios flujos, se usan esos (BRANDS[x].flujos).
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

export const BRANDS = {
  cathena: {
    corto: 'BD Cathena™',
    fabricante: 'BD (Becton, Dickinson and Company)',
    producto: 'Cathena™ Safety IV Catheter con tecnología BD Multiguard™',
    material: 'BD Vialon™ (poliuretano)', matKey: 'pu',
    seguridad: 'shield', controlSangre: true, flash: 'instaflash',
    alas: 'small', extension: false, carcasa: 'curved', tab: true,
    calibres: [16, 18, 20, 22, 24],
    inyector: { psi: 325, nota: 'Apto para inyector con el límite de presión fijado en 325 psi como máximo (ficha BD).' },
    rasgos: [
      ['Seguridad pasiva', 'El protector cubre la punta de la aguja automáticamente al retirarla: no depende de que el operador active nada.'],
      ['Multiguard™ (control de sangre)', 'Controla el flujo de sangre en la inserción, conexiones y desconexiones (el fabricante declara hasta 10 s), sin necesidad de comprimir la vena.'],
      ['Instaflash™', 'Aguja diseñada para que la sangre se vea entre aguja y catéter apenas se entra al vaso: confirmación visual inmediata.'],
      ['Vialon™', 'Se ablanda hasta 70 % dentro de la vena; el fabricante declara hasta 50 % menos flebitis mecánica que un catéter de FEP.'],
      ['Diseño ergonómico', 'Curvas y pestaña antirrotación para controlar el bisel durante la punción.'],
    ],
    source: 'https://www.bd.com/en-uk/products-and-solutions/products/product-families/bd-cathena-safety-iv-catheter-with-bd-multiguard-technology',
  },
  nexiva: {
    corto: 'BD Nexiva™',
    fabricante: 'BD (Becton, Dickinson and Company)',
    producto: 'Nexiva™ Closed IV Catheter System (sistema cerrado integrado)',
    material: 'BD Vialon™ (poliuretano)', matKey: 'pu',
    seguridad: 'closed', controlSangre: true, flash: 'instaflash',
    alas: 'large', extension: true, carcasa: 'long', tab: false,
    calibres: [18, 20, 22, 24],
    inyector: { psi: 300, noApto: [24], nota: 'Apto para inyector a 300 psi en 18, 20 y 22 G. El 24 G NO es apto para inyector. Si el conector es Q-Syte™, hay que retirarlo antes de inyectar (ficha BD).' },
    flujos: { 18: 84, 20: 61, 22: 33, 24: 19 },
    flujoNota: 'BD, flujo por gravedad (18 G × 32 mm, 20 G × 25 mm, 22 G × 25 mm, 24 G × 14 mm)',
    flujoInyector: { 18: '4,0–7,0', 20: '4,0–5,5', 22: '3,0' },
    rasgos: [
      ['Sistema integrado', 'Catéter, extensión preconectada con pinza y plataforma de estabilización en una sola pieza; según la configuración, con uno o dos puertos y conector sin aguja (BD MaxZero™ o Q-Syte™). Menos conexiones que armar y manipular.'],
      ['Sistema cerrado', 'La parte trasera del hub es un septum sellado por donde solo pasa la aguja: al retirarla, la sangre no tiene salida al exterior. Todo lo que entra o sale del catéter pasa por la extensión lateral.'],
      ['Flash en catéter y extensión', 'Instaflash™: un orificio en la aguja deja pasar sangre entre la aguja y el catéter (flash en el catéter). Luego la sangre sube por la extensión hasta el tapón de venteo, que deja salir el aire y se sella al contacto con la sangre (flash secundario). No hay cámara de flash en la empuñadura.'],
      ['Plataforma de estabilización', 'Alas amplias que reducen el micromovimiento del catéter en la vena (causa de flebitis mecánica y salida accidental).'],
      ['Línea de extensión lateral con pinza', 'La infusión entra por el conector sin aguja del extremo de la extensión, recorre la línea y entra al hub por el costado. Las conexiones se hacen lejos del sitio de punción. La pinza se cierra al cambiar el tapón de venteo o el conector.'],
      ['Producto distinto: Nexiva Diffusics™', 'Punta de difusión diseñada para inyección de contraste: inyectable hasta 325 psi en 18–24 G; en 22 G hasta 6,5 mL/s (contraste de 27,5 cP, según BD). No confundir con la Nexiva estándar (300 psi; 24 G no apto).'],
    ],
    source: 'https://www.bd.com/en-us/products-and-solutions/products/product-families/bd-nexiva-catheter-system',
  },
  introcan: {
    corto: 'B. Braun Introcan Safety® 3',
    fabricante: 'B. Braun Melsungen AG',
    producto: 'Introcan Safety® 3 (catéter de seguridad cerrado con septum multiacceso)',
    material: 'Poliuretano (PUR); también disponible en FEP', matKey: 'pu',
    seguridad: 'clip', controlSangre: true, flash: 'double',
    alas: 'platform', extension: false, carcasa: 'classic', tab: false,
    calibres: [14, 16, 18, 20, 22, 24],
    inyector: { psi: 300, noIndicado: [14, 16], nota: 'Indicado para inyector a 300 psi en G18–G24 (ficha B. Braun). La ficha no incluye 14 ni 16 G en esa indicación.' },
    rasgos: [
      ['Clip de seguridad pasivo', 'Se activa solo, no se puede omitir y no requiere acción del usuario.'],
      ['Septum multiacceso', 'Controla la sangre en la inserción y cada vez que se desconecta un dispositivo; funciona varias veces.'],
      ['Doble flashback', 'Flash en la aguja (la aguja está en la vena) y flash en el catéter (el catéter también lo está).'],
      ['Bisel back-cut universal (V-cut)', 'Afilado posterior que corta en vez de desgarrar: menor trauma de punción a distintos ángulos.'],
      ['Plataforma + Luer elevado', 'Estabiliza y permite conectar lejos de la piel.'],
    ],
    source: 'https://www.bbraun.com/en/products-and-solutions/therapies/vascular-access/introcan-safety--3--closed-safety-iv-catheter.html',
  },
  viavalve: {
    corto: 'ICU Medical Jelco™ ViaValve™',
    fabricante: 'ICU Medical (adquirió Smiths Medical en 2022)',
    producto: 'Jelco™ ViaValve™ Safety IV Catheter',
    material: 'Poliuretano radiopaco', matKey: 'pu',
    seguridad: 'encapsulated', controlSangre: true, flash: 'notch',
    alas: 'none', extension: false, carcasa: 'ribbed', tab: false,
    calibres: [14, 16, 18, 20, 22, 24],
    inyector: { psi: null, nota: 'La ficha del fabricante no declara indicación para inyector de alta presión: no usarlo para inyectar contraste con inyector salvo que las instrucciones de uso locales lo autoricen.' },
    flujos: { 14: 360, 16: 220, 18: 110, 20: 65, 22: 38, 24: 24 },
    flujoNota: 'ICU Medical, flujo por gravedad (14–18 G × 32 mm, 20 y 22 G × 25 mm, 24 G × 16 mm)',
    rasgos: [
      ['Tecnología V-Point', 'Geometría de punta pensada para reducir el dolor y el trauma venoso durante la inserción.'],
      ['Válvula integrada de contención', 'Evita la fuga de sangre durante la inserción y la conexión.'],
      ['Flash-Vue™', 'Aguja con muesca que muestra un flash temprano (calibres 20, 22 y 24).'],
      ['Protección encapsulada', 'La aguja queda totalmente encapsulada al retirarla.'],
      ['Carcasa estriada', 'Agarre firme para controlar la aguja con pulgar y dedos.'],
    ],
    source: 'https://www.icumed.com/products/infusion-therapy/vascular-access/peripheral-iv-catheters/safety-pivc/viavalve-safety-iv-catheter/',
  },
  surflash: {
    corto: 'Terumo SurFlash®',
    fabricante: 'Terumo Corporation',
    producto: 'SurFlash® Polyurethane I.V. Catheter (modelo clásico, sin seguridad)',
    material: 'Poliuretano flexible, resistente al acodamiento', matKey: 'pu',
    seguridad: 'none', controlSangre: false, flash: 'groove',
    alas: 'none', extension: false, carcasa: 'classic', tab: false,
    calibres: [14, 16, 18, 20, 22, 24],
    inyector: { psi: null, nota: 'La ficha del fabricante no declara indicación para inyector de alta presión: no usarlo para inyectar contraste con inyector salvo que las instrucciones de uso locales lo autoricen.' },
    flujos: { 18: 100 },
    flujoNota: 'Terumo, flujo de 18 G × 32 mm; otros calibres sin dato publicado en la ficha consultada',
    rasgos: [
      ['Aguja ranurada', 'Una ranura en la aguja deja ver la sangre entre aguja y catéter: confirma que el catéter, no solo la aguja, está en la vena.'],
      ['Bisel doble afilado', 'Menor fuerza de penetración.'],
      ['Poliuretano flexible', 'Resistente al acodamiento y durable.'],
      ['Contraste didáctico', 'Este modelo NO tiene control de sangre ni protección de aguja: al retirar la aguja hay que comprimir la vena y desechar la aguja expuesta. Terumo ofrece versiones con seguridad (p. ej., SurFlash Safety, FDA 510(k) K122544).'],
    ],
    source: 'https://www.terumotmp.com/en-us/product-assets/SurFlash/SurFlash-Catheter-SalesSheet.pdf',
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
    material: 'Poliuretano (PU, p. ej. Vialon™) o FEP (Teflon®). Con franjas de sulfato de bario.',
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
    material: 'Tubo plástico transparente y flexible, pinza y conector sin aguja (BD MaxZero™ o Q-Syte™, según la configuración) o tapón de venteo.',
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

// Qué piezas tiene cada marca (se deriva del modelo, aquí solo los textos extra)
export const BRAND_PART_NOTES = {
  cathena: { safety: 'Escudo pasivo: se separa del hub junto con la aguja y cubre el bisel.' },
  nexiva: { safety: 'La aguja sale a través de un septum sellado y queda protegida en la carcasa.', septum: 'Septum de sistema cerrado: solo lo atraviesa la aguja. No es una vía de entrada: al retirar la aguja se sella y la sangre (y luego la infusión) circula por la extensión lateral.', housing: 'En la Nexiva la empuñadura NO tiene cámara de flash: el flash se ve en el catéter y en la extensión.', vent: 'En la Nexiva el tapón de venteo está al final de la extensión: deja salir el aire mientras la sangre sube por la línea y se sella al contacto con la sangre. Luego se cambia por el conector sin aguja (con la pinza cerrada).' },
  introcan: { safety: 'Clip metálico pasivo: se activa solo, no se puede omitir.', septum: 'Septum multiacceso: funciona en la inserción y en cada desconexión.' },
  viavalve: { safety: 'Encapsulado total: la aguja queda dentro de un tubo protector.', septum: 'Válvula integrada de contención de sangre.' },
  surflash: { needle: 'Aguja con ranura longitudinal: el flash se ve a lo largo del catéter, no solo en la cámara.' },
};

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
  { id: 'insercion', label: 'Inserción en la vena', escala: 'in vivo', unidad: 'mm', pregunta: '¿Cómo se usa y por qué cada paso?' },
  { id: 'practica', label: 'Hazlo tú', escala: 'in vivo', unidad: 'tus manos', pregunta: '¿Qué pasa si cambio el ángulo?' },
  { id: 'viaje', label: 'Viaje en la punta', escala: 'primera persona', unidad: 'mm', pregunta: '¿Qué atraviesa el catéter?' },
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
    porque: 'Confirma que también el CATÉTER está en la vena (doble flashback / Instaflash / Flash-Vue / ranura SurFlash).' },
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
    nombre: 'Poliuretano (PU / Vialon™)',
    sub: 'Copolímero segmentado: dominios duros (MDI-uretano) + segmentos blandos (poliéter)',
    cadena: [
      ['Molécula', 'Los grupos uretano (–NH–CO–O–) de cadenas vecinas forman puentes de hidrógeno N–H···O=C: son los "dominios duros". Los segmentos de poliéter son "resortes" blandos.'],
      ['Temperatura', 'A 20 °C los segmentos blandos están más restringidos y el catéter es rígido. A 37 °C y con agua absorbida, se mueven libremente (mira la animación con el control de temperatura).'],
      ['Propiedad', 'Rígido al insertar, blando dentro de la vena. Los dominios duros no se funden a 37 °C: dan resistencia al acodamiento.'],
      ['Clínica', 'Se adapta a la vena, menos flebitis mecánica, mayor permanencia. Sus paredes resistentes permiten paredes más delgadas y, por lo tanto, un lumen mayor para el mismo calibre externo.'],
    ],
  },
  fep: {
    nombre: 'FEP (Teflon®)',
    sub: 'Fluoropolímero: esqueleto de carbono completamente rodeado de flúor',
    cadena: [
      ['Molécula', 'Cada carbono está rodeado de flúor. El enlace C–F es uno de los más fuertes de la química orgánica, y la cadena forma una hélice rígida "blindada" por flúor.'],
      ['Temperatura', 'A 37 °C prácticamente no cambia: no absorbe agua ni se ablanda.'],
      ['Propiedad', 'Superficie muy lisa y de baja energía (antiadherente), pero rígida.'],
      ['Clínica', 'Se inserta con facilidad, pero su rigidez mantiene la presión sobre el endotelio en cada movimiento: más flebitis mecánica que el PU. Requiere paredes más gruesas.'],
    ],
  },
  steel: {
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
    nombre: 'Interfaz catéter–sangre',
    sub: 'Lo primero que "ve" la sangre no es el plástico: es una capa de proteínas',
    cadena: [
      ['Molécula', 'En segundos, las proteínas plasmáticas se adsorben en la superficie del catéter. Primero la albúmina, luego el fibrinógeno, que la desplaza (efecto Vroman).'],
      ['Propiedad', 'El fibrinógeno adsorbido se despliega y expone sitios que activan y adhieren plaquetas. Las superficies hidrófobas adsorben y despliegan más proteína.'],
      ['Vaso', 'Plaquetas + fibrina forman una vaina alrededor del catéter. Las bacterias se adhieren a esa vaina (biofilm).'],
      ['Clínica', 'Explica la oclusión, la trombosis y la bacteriemia asociada a catéter. Por eso importan el lavado, la permanencia mínima necesaria y los materiales menos trombogénicos.'],
    ],
  },
};

export const DISCLAIMER = 'Modelos 3D esquemáticos con fines educativos: representan los principios de diseño de cada producto, no son réplicas exactas. Antes de usar un producto, consulte las instrucciones de uso del fabricante y los protocolos de su institución. Las marcas pertenecen a sus respectivos dueños.';
