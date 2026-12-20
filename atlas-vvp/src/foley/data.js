// Datos del módulo Sonda Foley (catéter urinario permanente).
// Criterio: solo lo que declaran las fichas oficiales o las guías citadas. Lo esquemático se rotula como tal.

// Código de color del embudo por calibre: convención habitual de la industria.
// No todos los fabricantes la siguen igual: el calibre válido es el impreso en el embudo.
export const FR = {
  8: { color: '#7dd3fc', nombre: 'azul claro' },
  10: { color: '#1f2937', nombre: 'negro' },
  12: { color: '#f8fafc', nombre: 'blanco' },
  14: { color: '#22c55e', nombre: 'verde' },
  16: { color: '#f97316', nombre: 'naranjo' },
  18: { color: '#ef4444', nombre: 'rojo' },
  20: { color: '#facc15', nombre: 'amarillo' },
  22: { color: '#8b5cf6', nombre: 'violeta' },
  24: { color: '#2563eb', nombre: 'azul' },
};
export const frMM = fr => fr / 3; // 1 Fr (Charrière) = 1/3 mm de diámetro EXTERNO

// Dos tipos genéricos según el material (sin marcas, para no confundir).
// Datos comunes a los productos vigentes, verificados en fichas de fabricantes y guías.
export const BRANDS = {
  silicona: {
    fabricante: 'Tipo genérico',
    corto: 'Silicona',
    producto: 'Sonda Foley de silicona 100 %',
    material: '100 % silicona; tubo transparente, a menudo con línea radiopaca',
    base: 'silicona', color: 0xf3f7fb, gloss: 0.6, radiopaca: true,
    calibres: [8, 10, 12, 14, 16, 18, 20, 22, 24],
    vias: [2, 3], vias3: [16, 18, 20, 22, 24],
    balon: (fr, v) => v === 3 ? 'Según referencia (habitualmente 30 mL en 3 vías)' : fr <= 10 ? 'Pediátricas: el indicado en el embudo (habitualmente 3–5 mL)' : 'Adultos: el indicado en el embudo (habitualmente 10 mL)',
    permanencia: 'La que indique el fabricante (habitualmente hasta 28–30 días; algunas de larga duración, hasta 12 semanas)',
    latex: false,
    rasgos: [
      ['Sin látex', 'Opción para pacientes con alergia al látex. Material biocompatible y químicamente inerte.'],
      ['Pared delgada, lumen mayor', 'La silicona permite una pared más delgada para el mismo Fr: canal de drenaje más amplio que una de látex del mismo calibre.'],
      ['Transparente y radiopaca', 'Se ven la orina y los depósitos; la línea radiopaca permite ubicarla en una radiografía.'],
      ['Larga duración', 'Se prefiere en sondajes prolongados o en pacientes que se obstruyen a menudo (CDC 2009: la silicona podría reducir la incrustación).'],
      ['Puntas', 'Recta (Nélaton) en el uso general; la punta curva (Tiemann) es de uso especializado.'],
    ],
    source: 'https://www.cdc.gov/infection-control/hcp/cauti/index.html',
    sourceLabel: 'Guía CDC/HICPAC ITU-CA',
  },
  latex: {
    fabricante: 'Tipo genérico',
    corto: 'Látex recubierto',
    producto: 'Sonda Foley de látex con recubrimiento (silicona o hidrogel)',
    material: 'Látex natural recubierto por silicona o hidrogel; algunos modelos agregan plata o metales nobles',
    base: 'latex', color: 0xe0ac55, gloss: 0.9, radiopaca: false,
    calibres: [12, 14, 16, 18, 20, 22, 24],
    vias: [2, 3], vias3: [16, 18, 20, 22, 24],
    balon: (fr, v) => v === 3 ? 'Según referencia (habitualmente 30 mL en 3 vías)' : 'Adultos: el indicado en el embudo (habitualmente 10 mL)',
    permanencia: 'La que indique el fabricante (habitualmente hasta 28 días)',
    latex: true,
    rasgos: [
      ['Base de látex', 'Elástico y resistente, pero contiene látex: contraindicado en alergia al látex.'],
      ['Recubrimiento', 'La capa de silicona o hidrogel suaviza la superficie y evita que el látex toque directamente la mucosa.'],
      ['Recubrimientos antimicrobianos', 'Algunos modelos agregan plata o metales nobles: reducen la bacteriuria, pero no se ha demostrado de forma consistente que reduzcan la ITU sintomática (ver escala Molecular).'],
      ['Pared más gruesa', 'Para el mismo Fr, el lumen de drenaje es menor que en una de silicona.'],
      ['Nunca vaselina', 'Los lubricantes derivados del petróleo debilitan el látex y pueden romper el balón: usar gel hidrosoluble.'],
    ],
    source: 'https://www.cdc.gov/infection-control/hcp/cauti/index.html',
    sourceLabel: 'Guía CDC/HICPAC ITU-CA',
  },
};

export const PARTS = {
  tip: {
    nombre: 'Punta Nélaton',
    que: 'Extremo romo, redondeado y cerrado que abre camino por la uretra.',
    material: 'El mismo elastómero del tubo.',
    cadena: [
      ['Molécula', 'El elastómero (látex o silicona) tiene cadenas largas y enrolladas: se deforma con la presión y recupera su forma.'],
      ['Propiedad', 'Una punta roma y flexible reparte la fuerza en más superficie de mucosa y se desvía ante un obstáculo en vez de perforarlo.'],
      ['Diseño', 'Cerrada y lisa. Los orificios de drenaje van a los lados, detrás de la punta, para que ningún borde quede de frente a la mucosa al avanzar.'],
      ['Cuerpo', 'La uretra masculina mide ~18–20 cm y tiene curvas y zonas estrechas (meato, esfínter externo, próstata, cuello vesical).'],
      ['Clínica', 'Nunca forzar ante resistencia: riesgo de falsa vía, sangrado y estenosis. Si la resistencia persiste, detenerse y pedir ayuda experta.'],
    ],
  },
  eyes: {
    nombre: 'Ojos de drenaje',
    que: 'Dos orificios laterales opuestos, entre la punta y el balón, por donde entra la orina.',
    material: 'Orificios en la pared del tubo.',
    cadena: [
      ['Física', 'La orina baja por gravedad: la vejiga está más alta que la bolsa, así que la presión empuja la orina hacia la sonda.'],
      ['Propiedad', 'Son dos y opuestos: si uno queda contra la pared vesical o se tapa con un coágulo o cristales, el otro sigue drenando.'],
      ['Diseño', 'Quedan por encima del balón. Entre el balón y el fondo de la vejiga siempre queda algo de orina que no alcanza los ojos.'],
      ['Cuerpo', 'Esa orina residual estancada es un medio de cultivo para bacterias.'],
      ['Clínica', 'Los ojos son lo primero que se obstruye con incrustaciones. Si el drenaje se detiene: revisar acodaduras y posición de la bolsa, luego pensar en obstrucción.'],
    ],
  },
  balloon: {
    nombre: 'Balón de retención',
    que: 'Globo elástico que se infla dentro de la vejiga y apoya en el cuello vesical para que la sonda no se salga.',
    material: 'Del mismo elastómero que el tubo. Se infla con agua estéril.',
    cadena: [
      ['Molécula', 'Al inflarse, las cadenas del elastómero se estiran y tienden a volver a su forma: esa tensión elástica mantiene el agua a presión.'],
      ['Propiedad', 'Por esa tensión, al conectar una jeringa vacía el agua sale sola: desinflado pasivo.'],
      ['Diseño', 'Se infla con el volumen indicado en el embudo y con agua estéril. El suero fisiológico puede cristalizar en el lumen de inflado e impedir el desinflado (guías de los fabricantes). Un balón mal inflado puede causar problemas de drenaje.'],
      ['Cuerpo', 'Apoya en el cuello vesical y el trígono, una zona muy sensible. Inflado dentro de la uretra, la desgarra.'],
      ['Clínica', 'Inflar solo si sale orina y tras avanzar 2–5 cm más (RCN 2025); en el hombre, las guías de los fabricantes indican avanzar hasta la bifurcación. Si duele al inflar: detener, desinflar y avanzar. Nunca traccionar la sonda con el balón inflado.'],
    ],
  },
  shaft: {
    nombre: 'Tubo (cuerpo)',
    que: 'Tubo flexible que atraviesa la uretra y contiene los lúmenes.',
    material: 'Látex (con recubrimiento) o silicona, según el modelo.',
    cadena: [
      ['Molécula', 'Látex: caucho natural (poliisopreno) con proteínas residuales del árbol. Silicona: cadena de silicio y oxígeno, muy flexible y químicamente inerte.'],
      ['Propiedad', 'La silicona permite una pared más delgada para el mismo diámetro externo. El látex sin recubrir puede irritar la mucosa y provocar alergia.'],
      ['Diseño', 'Mismo Fr externo, distinto lumen interno: una sonda de silicona tiene un canal de drenaje mayor que una de látex del mismo calibre.'],
      ['Cuerpo', 'El tubo está días o semanas en contacto con la mucosa uretral: su material influye en la inflamación, la adhesión bacteriana y la rapidez con que se obstruye.'],
      ['Clínica', 'Preguntar siempre por alergia al látex. Si un paciente con sonda prolongada se obstruye a menudo, la guía CDC 2009 indica que la silicona podría ser preferible para reducir la incrustación.'],
    ],
  },
  drain: {
    nombre: 'Lumen de drenaje',
    que: 'Canal principal: lleva la orina desde los ojos hasta el embudo.',
    material: 'Hueco dentro del tubo.',
    cadena: [
      ['Física', 'Ley de Poiseuille: el caudal depende del radio a la cuarta potencia. Un lumen un poco mayor drena mucho más y tarda más en taparse.'],
      ['Propiedad', 'La orina normal fluye bien incluso por lúmenes pequeños. Los coágulos, el sedimento y los cristales, no.'],
      ['Diseño', 'Ocupa la mayor parte de la sección y comparte la pared con el lumen de inflado (y con el de irrigación en las de 3 vías).'],
      ['Cuerpo', 'Si se obstruye, la vejiga se distiende: dolor, orina que se escapa alrededor de la sonda y riesgo de infección.'],
      ['Clínica', 'Orina alrededor de la sonda: buscar primero obstrucción, acodadura o espasmo vesical. Subir el calibre no es la solución habitual y aumenta el trauma uretral.'],
    ],
  },
  inflation: {
    nombre: 'Lumen de inflado',
    que: 'Canal muy fino dentro de la pared que une la válvula con el interior del balón.',
    material: 'Hueco dentro de la pared del tubo.',
    cadena: [
      ['Física', 'Es tan estrecho que el agua avanza lentamente y cualquier depósito lo puede tapar.'],
      ['Propiedad', 'Con suero fisiológico, la sal puede cristalizar dentro del canal (guías de los fabricantes) y el balón queda inflado.'],
      ['Diseño', 'Un extremo termina en un orificio dentro del balón; el otro, en la válvula del brazo lateral.'],
      ['Cuerpo', 'Un balón que no se desinfla obliga a maniobras especializadas para retirar la sonda.'],
      ['Clínica', 'Para desinflar, dejar que el agua salga sola con una jeringa vacía: aspirar con fuerza puede colapsar el lumen e impedir el desinflado (guías de los fabricantes). Registrar el volumen inflado.'],
    ],
  },
  funnel: {
    nombre: 'Embudo de drenaje',
    que: 'Extremo que se conecta a la bolsa recolectora. Su color indica el calibre.',
    material: 'Elastómero más grueso y rígido.',
    cadena: [
      ['Molécula', 'El mismo material, con más espesor para resistir la conexión sin colapsarse.'],
      ['Propiedad', 'Lleva el código de color del calibre, según la convención habitual. El dato válido es el número impreso.'],
      ['Diseño', 'Conector cónico que encaja en el tubo de la bolsa y forma un sistema cerrado.'],
      ['Cuerpo', 'La unión entre sonda y bolsa es una puerta de entrada de bacterias hacia el interior de la sonda (vía intraluminal).'],
      ['Clínica', 'No desconectar el sistema. Preferir sistemas preconectados y sellados. Tomar muestras por el puerto de la bolsa con técnica aséptica (CDC 2009).'],
    ],
  },
  valve: {
    nombre: 'Válvula de inflado',
    que: 'Válvula antirretorno tipo Luer en el brazo lateral: se abre solo con una jeringa sin aguja.',
    material: 'Plástico con un mecanismo interno elástico.',
    cadena: [
      ['Mecanismo', 'Un resorte o diafragma elástico mantiene la válvula cerrada.'],
      ['Propiedad', 'La punta Luer de la jeringa la abre; al retirarla se cierra y el agua queda atrapada en el balón.'],
      ['Diseño', 'Va en un brazo separado del drenaje y lleva rotulado el volumen del balón.'],
      ['Cuerpo', 'Si la válvula falla, el balón se desinfla y la sonda puede desplazarse o salirse.'],
      ['Clínica', 'Por este brazo solo pasa agua estéril con jeringa Luer sin aguja. Nunca conectar líneas ni administrar medicamentos por él.'],
    ],
  },
  irrigation: {
    nombre: 'Vía de irrigación (3 vías)',
    que: 'Tercer canal para infundir suero de forma continua dentro de la vejiga.',
    material: 'Lumen adicional en la pared y un brazo extra en el embudo.',
    cadena: [
      ['Física', 'El suero entra por este lumen y sale por el de drenaje, arrastrando sangre y coágulos.'],
      ['Propiedad', 'Necesita un lumen más, por eso las sondas de 3 vías son de mayor calibre (habitualmente desde 16 Fr).'],
      ['Diseño', 'Brazo adicional en el embudo. El lumen termina cerca de la punta, más allá del balón.'],
      ['Cuerpo', 'Se usa en hematuria (por ejemplo, tras cirugía prostática o vesical) para que los coágulos no obstruyan la sonda.'],
      ['Clínica', 'Balance estricto: diuresis real = volumen drenado − volumen irrigado. Si el drenaje se detiene, suspender la irrigación de inmediato para no sobredistender la vejiga.'],
    ],
  },
  xray: {
    nombre: 'Línea radiopaca',
    que: 'Línea visible en radiografía, integrada en el tubo transparente de muchas sondas de silicona.',
    material: 'Material con contraste radiológico dentro de la silicona.',
    cadena: [
      ['Molécula', 'La silicona sola deja pasar los rayos X. La línea contiene un material que los absorbe.'],
      ['Propiedad', 'Se ve en una radiografía sin quitarle transparencia al resto del tubo.'],
      ['Diseño', 'El tubo transparente permite ver la orina y los depósitos; la línea permite ubicar la sonda en imágenes.'],
      ['Cuerpo', 'Ayuda a confirmar la posición en estudios radiológicos.'],
      ['Clínica', 'Útil en pacientes complejos o cuando se sospecha mala posición.'],
    ],
  },
};

export const BRAND_PART_NOTES = {
  latex: { shaft: 'Base de látex con recubrimiento de silicona o hidrogel. No usar vaselina: debilita el látex y puede romper el balón.' },
  silicona: { shaft: 'Silicona 100 %, transparente: se ve la orina y cualquier depósito. Canal de drenaje mayor que uno de látex del mismo Fr.' },
};

export const MODES = [
  { id: 'exterior', label: 'Exterior', escala: '1 : 1', unidad: 'centímetros', pregunta: '¿Qué estoy viendo?' },
  { id: 'interior', label: 'Interior (corte)', escala: '× 4', unidad: 'milímetros', pregunta: '¿Cómo funciona por dentro?' },
  { id: 'calibre', label: 'Calibre (Fr) y uretra', escala: '× 10', unidad: 'mm · sección', pregunta: '¿Por qué el calibre más pequeño?' },
  { id: 'biomaterial', label: 'Biofilm e incrustación', escala: '× 20', unidad: 'mm – µm', pregunta: '¿Por qué se tapa una sonda?' },
  { id: 'molecular', label: 'Molecular', escala: '× 10 000 000', unidad: 'nanómetros', pregunta: '¿Qué pasa a nivel molecular?' },
  { id: 'tecnica', label: 'Técnica paso a paso', escala: '1 : 1', unidad: 'escena clínica', pregunta: '¿Cómo se instala correctamente?' },
  { id: 'insercion', label: 'Instalación por dentro', escala: 'in vivo', unidad: 'cm', pregunta: '¿Cómo se instala y por qué cada paso?' },
  { id: 'practica', label: 'Hazlo tú', escala: 'in vivo', unidad: 'tus manos', pregunta: '¿Cuándo es seguro inflar el balón?' },
  { id: 'viaje', label: 'Viaje en la punta', escala: 'primera persona', unidad: 'cm', pregunta: '¿Qué atraviesa la sonda?' },
  { id: 'complicaciones', label: 'Complicaciones', escala: 'in vivo', unidad: 'segundos – semanas', pregunta: '¿Qué puede salir mal y por qué?' },
  { id: 'error', label: 'Encuentra el error', escala: 'in vivo', unidad: 'casos', pregunta: '¿Qué está mal en esta escena?' },
];

export const INTERIOR_STEPS = [
  { t: 'Dos lúmenes en un tubo', d: 'En el corte se ven el lumen de drenaje (grande) y el de inflado (muy fino, dentro de la pared). El de inflado termina dentro del balón.', porque: 'Cada canal tiene una sola función. El brazo de inflado nunca se usa para drenar ni para administrar nada.' },
  { t: 'Inflado: el agua recorre el lumen fino', d: 'El agua estéril entra por la válvula, recorre el lumen de inflado por dentro de la pared y sale por un orificio dentro del balón.', porque: 'Por ser un canal tan estrecho se inyecta lento y con agua estéril: los cristales de sal del suero lo pueden tapar (guías de los fabricantes).' },
  { t: 'Balón inflado', d: 'El elastómero se estira de forma pareja alrededor del tubo. La punta y los ojos quedan por encima del balón.', porque: 'La tensión elástica mantiene el agua a presión: eso permite el desinflado pasivo. Inflado incompleto = balón deforme y problemas de drenaje (guías de los fabricantes).' },
  { t: 'Drenaje', d: 'La orina entra por los ojos, baja por el lumen de drenaje y sale por el embudo hacia la bolsa.', porque: 'Bajo los ojos siempre queda orina en la vejiga, porque el balón los mantiene elevados: la sonda no vacía la vejiga por completo.' },
  { t: 'Desinflado pasivo', d: 'Se conecta una jeringa vacía a la válvula y la tensión del balón empuja el agua de vuelta.', porque: 'Aspirar con fuerza puede colapsar el lumen de inflado e impedir el desinflado (guías de los fabricantes). Retirar solo con el balón completamente desinflado.' },
];
export const IRRIGATION_STEP = { t: 'Irrigación continua (3 vías)', d: 'El suero entra por el tercer brazo, recorre su lumen, sale cerca de la punta y vuelve con la orina por el lumen de drenaje.', porque: 'Arrastra sangre y coágulos. Diuresis real = drenado − irrigado. Si el drenaje se detiene, cerrar la irrigación de inmediato.' };

// Paso a paso según RCN Catheter Care 2025, Apéndice 3 (procedimiento masculino y femenino),
// CDC/HICPAC 2009 y guías de inflado de fabricantes. "ph": fase de la escena 3D (0 a 8).
export const INSERTION_STEPS = [
  { ph: 0, t: 'Indicación', d: 'Confirmar que la sonda es necesaria: retención u obstrucción, medición exacta de diuresis en paciente crítico, cirugías seleccionadas, lesión sacra o perineal en paciente incontinente, inmovilización prolongada o confort al final de la vida (CDC 2009). Elegir el menor calibre que drene bien.',
    porque: 'Cada día con sonda aumenta el riesgo de bacteriuria. La mejor prevención de la ITU asociada a catéter es no instalar una sonda innecesaria y retirarla lo antes posible. RCN usa la regla HOUDINI para revisar la indicación.' },
  { ph: 0, t: 'Explicar y consentir', d: 'Explicar el procedimiento, ofrecer acompañante (chaperón) y obtener el consentimiento. Preguntar por alergias: látex, jabón y gel con lidocaína (RCN 2025). Resguardar la privacidad.',
    porque: 'Sin consentimiento válido no se instala la sonda (RCN 2025). La alergia al látex obliga a usar silicona; la alergia a la lidocaína, un gel sin anestésico.' },
  { ph: 0, t: 'Preparar el material', d: { m: 'Revisar calibre, largo y vencimiento. Usar sonda de largo estándar: una sonda de largo femenino nunca se usa en el hombre (RCN 2025). Preparar 10 mL de agua estéril, salvo que la sonda traiga jeringa precargada.', f: 'Revisar calibre, largo y vencimiento. Preparar 10 mL de agua estéril, salvo que la sonda traiga jeringa precargada.' },
    porque: { m: 'Una sonda corta no alcanza la vejiga a través de una uretra de ~18–20 cm: el balón se inflaría dentro de la uretra.', f: 'El material listo antes de empezar evita romper la técnica aséptica a mitad del procedimiento.' } },
  { ph: 0, t: 'Higiene de manos y campo estéril', d: 'Higiene de manos, abrir el equipo con técnica aséptica sin contacto (ANTT), guantes estériles y paño estéril sobre los muslos.',
    porque: 'Las bacterias del periné pueden entrar junto con la sonda. Inserción aséptica y equipo estéril (CDC 2009).' },
  { ph: 1, t: 'Limpiar el meato', d: { m: 'Con una gasa estéril, sostener el pene y retraer el prepucio si existe. Limpiar el meato con suero fisiológico 0,9 % sin que los dedos toquen el glande.', f: 'Separar los labios menores con una mano y mantenerla así hasta terminar. Limpiar con suero 0,9 % en trazos únicos hacia abajo: labios mayores, labios menores y meato.' },
    porque: { m: 'Retraer el prepucio deja expuesto el meato, que es la puerta de entrada de la vía extraluminal.', f: 'Los trazos únicos de arriba hacia abajo no arrastran bacterias desde el ano hacia el meato. Mantener los labios separados evita contaminar el meato ya limpio.' } },
  { ph: 2, t: 'Gel anestésico y esperar', d: { m: 'Instilar lentamente el gel estéril dentro de la uretra (RCN: 11 mL), comprimir suavemente el pene y esperar 3–5 minutos, según el fabricante. Cambiar a un segundo par de guantes estériles.', f: 'Instilar el gel estéril en la uretra (RCN: 6 mL) y esperar 3–5 minutos, según el fabricante. Cambiar a un segundo par de guantes estériles.' },
    porque: 'El gel lubrica toda la uretra y el anestésico necesita unos minutos para actuar: menos dolor y menos trauma de la mucosa. Con sondas de látex, nunca vaselina: debilita el látex y puede romper el balón (advertencia de los fabricantes).' },
  { ph: 3, t: 'Avanzar la sonda', d: { m: 'Pene a 90° del cuerpo, extendido hacia adelante. Avanzar 15–25 cm sin tocar el glande. Si hay resistencia en el esfínter externo, pedir que tosa o puje suave, como para orinar (RCN 2025). Nunca forzar.', f: 'Introducir la punta en el meato hacia arriba y atrás y avanzar 5–6 cm (RCN 2025). Si entra a la vagina, dejarla allí como referencia y usar una sonda estéril nueva.' },
    porque: { m: 'La uretra masculina tiene dos curvas; al levantar el pene queda una sola. Toser o pujar relaja el esfínter externo.', f: 'La uretra femenina mide ~4 cm y el meato está bajo el clítoris y sobre el introito vaginal. Una sonda que pasó por la vagina ya no es estéril.' } },
  { ph: 4, t: 'Sale orina: avanzar un poco más', d: { m: 'Cuando fluya orina, avanzar 2–5 cm más (RCN 2025). Las guías de inflado de los fabricantes indican, en el hombre, avanzar hasta la bifurcación antes de inflar.', f: 'Cuando fluya orina, avanzar 2–5 cm más (RCN 2025).' },
    porque: 'La orina aparece apenas los ojos entran a la vejiga, pero el balón está detrás de los ojos y podría quedar aún en la uretra. Inflarlo ahí la desgarra.' },
  { ph: 5, t: 'Inflar el balón lentamente', d: 'Inflar despacio con agua estéril y el volumen que indica el fabricante, observando la cara del paciente. Si hay molestia, detener y revisar la posición (RCN 2025).',
    porque: 'El dolor al inflar sugiere que el balón está en la uretra. El suero fisiológico puede cristalizar en el lumen de inflado y dificultar el desinflado (guías de los fabricantes).' },
  { ph: 6, t: 'Retraer con suavidad', d: 'Retirar la sonda suavemente hasta sentir que el balón apoya en el cuello vesical y comprobar que quede firme.',
    porque: 'Así los ojos quedan en la parte más baja de la vejiga y la sonda no se sale.' },
  { ph: 6, t: { m: 'Reponer el prepucio', f: 'Dejar limpio y seco' }, d: { m: 'Comprobar que el glande esté limpio y devolver el prepucio a su posición. Dejar al paciente cómodo y seco.', f: 'Comprobar que la zona del meato esté limpia y que la paciente quede cómoda y seca.' },
    porque: { m: 'Un prepucio que queda retraído comprime el glande: parafimosis, una urgencia.', f: 'La humedad y los restos de gel en el periné favorecen la colonización del meato.' } },
  { ph: 7, t: 'Fijar y sistema cerrado', d: 'Fijar la sonda al muslo (correa o dispositivo de fijación) sin que el tubo quede tenso al moverse. Bolsa bajo el nivel de la vejiga, sin tocar el suelo y sin acodaduras. Mantener el sistema cerrado.',
    porque: 'La fijación evita la tracción sobre la uretra y el cuello vesical. El drenaje por gravedad impide que la orina de la bolsa vuelva a la vejiga (CDC 2009).' },
  { ph: 7, t: 'Observar y registrar', d: 'Anotar color y volumen de orina. Registrar: motivo, consentimiento, quién la instaló, fecha y hora, sonda (marca, material, lote y vencimiento, con la etiqueta del envase), calibre y largo, gel usado, volumen de agua del balón, sistema de drenaje, dificultades y fecha de revisión o cambio (RCN 2025).',
    porque: 'El registro permite reevaluar la necesidad cada día y saber qué volumen extraer al retirarla.' },
  { ph: 8, t: 'Cómo llegan las bacterias', d: 'Por fuera de la sonda (vía extraluminal: del periné, a lo largo de la uretra) o por dentro (vía intraluminal: desde la bolsa o las conexiones). La mayoría entra por fuera (Maki y Tambyah, 2001).',
    porque: 'Por eso: aseo diario del meato con agua y jabón (no antisépticos de rutina), sistema cerrado, vaciar la bolsa en un recipiente individual sin que la llave lo toque, no cambiar la sonda a intervalos fijos sin motivo y retirarla apenas deje de ser necesaria (CDC 2009, RCN 2025).' },
];

export const MOLECULES = {
  latex: {
    nombre: 'Látex natural (cis-1,4-poliisopreno)',
    sub: 'Caucho del árbol Hevea brasiliensis, vulcanizado: las cadenas se unen con puentes de azufre. Mueve el control para estirarlo.',
    cadena: [
      ['Molécula', 'Unidades de isopreno (C₅H₈) con un doble enlace en posición cis que acoda la cadena. La vulcanización une las cadenas con puentes de azufre (amarillo).'],
      ['Propiedad', 'Las cadenas enrolladas se estiran y los puentes de azufre las hacen volver: gran elasticidad. Por eso sirve tan bien para el balón. Arrastra proteínas residuales del árbol (naranjo).'],
      ['Diseño', 'Se recubre con hidrogel, silicona o metales para mejorar la superficie que toca la mucosa.'],
      ['Cuerpo', 'Las proteínas del látex pueden causar alergia inmediata (incluso anafilaxia) en personas sensibilizadas; los aditivos de vulcanización, dermatitis de contacto. La superficie del látex sin recubrir puede irritar la mucosa uretral.'],
      ['Clínica', 'Preguntar por alergia al látex antes de instalar. La vaselina es un hidrocarburo apolar que penetra y debilita la red de poliisopreno: por eso los fabricantes advierten que puede romper el balón.'],
    ],
  },
  pdms: {
    nombre: 'Silicona (polidimetilsiloxano, PDMS)',
    sub: 'Cadena de silicio (dorado) y oxígeno (rojo) con grupos metilo hacia afuera. Mueve el control para estirarla.',
    cadena: [
      ['Molécula', 'El enlace Si–O–Si es largo y gira con facilidad: la cadena es muy flexible. Los grupos metilo hacia afuera la hacen hidrofóbica.'],
      ['Propiedad', 'Químicamente inerte, estable en orina y sin proteínas de látex. Su resistencia permite paredes más delgadas que el látex.'],
      ['Diseño', 'Pared más delgada = lumen de drenaje mayor para el mismo Fr (lo que declaran los fabricantes de sondas de silicona). Puede ser transparente.'],
      ['Cuerpo', 'Menos irritación de la mucosa y sin riesgo de alergia al látex. La silicona es más permeable al agua que el látex: se ha descrito que un balón de silicona puede perder volumen con el tiempo.'],
      ['Clínica', 'Primera opción en alergia al látex y en cateterismo prolongado. La guía CDC 2009 sugiere que podría ser preferible si el paciente se obstruye a menudo por incrustación.'],
    ],
  },
  hidrogel: {
    nombre: 'Hidrogel hidrofílico (recubrimiento)',
    sub: 'Red de polímero con grupos polares que atrapan agua. Mueve el control para hidratarlo.',
    cadena: [
      ['Molécula', 'Cadenas con grupos polares (–OH, C=O) unidas en red. Forman puentes de hidrógeno con el agua.'],
      ['Propiedad', 'Al hidratarse, la red se hincha y queda una capa blanda y resbaladiza: baja la fricción.'],
      ['Diseño', 'En algunas sondas de látex, el hidrogel cubre el látex por dentro y por fuera, a veces junto con un recubrimiento de metales nobles.'],
      ['Cuerpo', 'Menos roce con la mucosa uretral, y el látex no queda expuesto directamente al tejido.'],
      ['Clínica', 'Un recubrimiento no previene la infección por sí solo: la prevención depende de la indicación, la técnica aséptica, el sistema cerrado y el retiro precoz.'],
    ],
  },
  plata: {
    nombre: 'Plata y metales nobles (recubrimiento antimicrobiano)',
    sub: 'Superficie metálica con plata (gris), oro (dorado) y paladio. En la humedad libera iones Ag⁺. Mueve el control (tiempo).',
    cadena: [
      ['Molécula', 'La plata metálica en contacto con la orina libera iones Ag⁺.'],
      ['Propiedad', 'El Ag⁺ se une a los grupos tiol (–SH) de las proteínas bacterianas y a su ADN: altera enzimas y membranas.'],
      ['Diseño', 'Algunas sondas de látex llevan una aleación de metales nobles con plata para reducir la adhesión bacteriana.'],
      ['Cuerpo · evidencia', 'Metaanálisis: los recubrimientos de plata o metales nobles reducen la bacteriuria (PLOS ONE 2020). Pero el ensayo CATHETER (Pickard 2012, Lancet; ~7 000 adultos, cateterismo corto) no mostró una reducción clínicamente relevante de ITU sintomática con catéter de aleación de plata frente al estándar.'],
      ['Clínica', 'CDC 2009: considerar catéteres antimicrobianos solo si la tasa de ITU-CA no baja tras aplicar todas las medidas de prevención. Bacteriuria no es lo mismo que infección sintomática.'],
    ],
  },
  estruvita: {
    nombre: 'Ureasa y estruvita (incrustación)',
    sub: 'Proteus mirabilis rompe la urea, la orina se alcaliniza y precipitan cristales. Mueve el control (pH).',
    cadena: [
      ['Molécula', 'La ureasa bacteriana hidroliza la urea: CO(NH₂)₂ + H₂O → 2 NH₃ + CO₂. El amoníaco capta protones (NH₃ + H⁺ → NH₄⁺) y el pH de la orina sube.'],
      ['Propiedad', 'En orina alcalina precipitan estruvita (MgNH₄PO₄·6H₂O) y fosfato de calcio (apatita), que quedan atrapados en el biofilm.'],
      ['Diseño', 'Ningún material de sonda ha demostrado ser resistente a la incrustación. Un lumen más ancho (silicona) tarda más en taparse.'],
      ['Cuerpo', 'Obstrucción de los ojos y del lumen: retención, orina alrededor de la sonda, pielonefritis y cálculos.'],
      ['Clínica', 'Orina turbia, arenilla en la sonda o pH alcalino orientan. En sondas que se tapan seguido: registrar cada cuánto se bloquean y evaluar el material (CDC 2009: considerar silicona).'],
    ],
  },
};

export const OPENFLO = 'Lo más reciente: se están autorizando sondas de silicona que rediseñan la punta y los orificios de drenaje para reducir la orina residual bajo el balón. Aún no hay ensayos clínicos comparativos publicados: es una promesa de diseño, no evidencia de beneficio.';

export const DISCLAIMER = 'Modelos esquemáticos con fines docentes: proporciones simplificadas y tubo acortado; los lúmenes internos son ilustrativos. El diámetro externo sí corresponde al Fr. No reemplaza las instrucciones del producto ni el protocolo local.';
