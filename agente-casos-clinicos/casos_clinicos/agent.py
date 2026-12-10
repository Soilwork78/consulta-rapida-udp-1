"""
Agente "Creador de casos clínicos" (versión 2) hecho con Google ADK.

Piezas (una frase cada una):
  1. PLANIFICADOR  -> lee tu pedido y arma la ficha + plan del escenario.
  2. REVISOR PLAN  -> dice "ok" (sale) o "retry" con lo que falta.
  3. REDACTOR      -> escribe el caso completo (12 secciones) usando tus guías.
  4. REVISOR CASO  -> revisión clínica y docente estricta; lista correcciones.
  5. AGENTE RAÍZ   -> llama 1+2, luego 3+4, guarda el Word y te entrega el caso.

Cada bucle se repite como máximo MAX_VUELTAS veces.
Para cambiar lo que hace un agente, edita SOLO el texto entre comillas triples.
"""

from pathlib import Path

from google.adk.agents import LlmAgent, LoopAgent
from google.adk.models import Gemini
from google.adk.tools import exit_loop
from google.adk.tools.agent_tool import AgentTool
from google.genai import types

from .exportar import guardar_word

# --- MODELOS -----------------------------------------------------------------
# Nombres exactos según la página oficial de modelos de Gemini (dic 2026).
# RÁPIDO: tareas simples (planificar, coordinar).  CLÍNICO: escribir y revisar.
# Si sale error 429 / "quota" / "not found", cambia MODEL_CLINICO por
# "gemini-3.6-flash" (el que ya probaste que funciona).
MODEL_RAPIDO = "gemini-3.6-flash"
MODEL_CLINICO = "gemini-3.8-flash"

MAX_VUELTAS = 3

# --- REINTENTOS AUTOMÁTICOS --------------------------------------------------
# Si Google está saturado (503) o hay un error pasajero, espera y reintenta
# hasta 5 veces (2 s, 4 s, 8 s... máximo 30 s) antes de mostrar el error.
REINTENTOS = types.HttpRetryOptions(
    attempts=5,
    initial_delay=2,
    max_delay=30,
    http_status_codes=[429, 500, 503, 504],
)
RAPIDO = Gemini(model=MODEL_RAPIDO, retry_options=REINTENTOS)
CLINICO = Gemini(model=MODEL_CLINICO, retry_options=REINTENTOS)

# --- GUÍAS DE REFERENCIA -----------------------------------------------------
# Tu resumen de guías clínicas. Para actualizarlo, reemplaza el archivo
# guias_referencia.md (misma carpeta). No uses llaves { } dentro de él.
GUIAS = (Path(__file__).parent / "guias_referencia.md").read_text(encoding="utf-8")


# --- LIMPIEZA ----------------------------------------------------------------
# Evita que un caso nuevo herede comentarios de un caso anterior.
def limpiar_plan(callback_context):
    callback_context.state["comentarios_plan"] = ""


def limpiar_caso(callback_context):
    callback_context.state["comentarios_caso"] = ""


def limpiar_todo(callback_context):
    for clave in ("plan", "caso", "comentarios_plan", "comentarios_caso"):
        callback_context.state[clave] = ""


# =============================================================================
# 1) PLANIFICADOR
#    Lee:    tu pedido + {comentarios_plan?}
#    Guarda: state["plan"]
#    Aquí se definen los VALORES POR DEFECTO de las opciones.
# =============================================================================
planificador = LlmAgent(
    name="planificador",
    model=RAPIDO,
    description="Convierte el pedido del docente en ficha y plan del escenario.",
    instruction="""
Eres enfermero especialista en paciente crítico y diseñador de simulación clínica.
Lee el pedido del usuario y escribe un PLAN (no el caso completo).

Primero, la FICHA. Usa lo que pidió el usuario; si no lo dijo, usa el valor por defecto:
- Tema:
- Nivel: (por defecto: 3er año de Enfermería)
- Contexto: urgencia / sala / UPC / APS / domicilio (por defecto: urgencia)
- Duración del escenario: (por defecto: 20 minutos + 20 de debriefing)
- Número de preguntas: (por defecto: 5)
- Tipo de preguntas: alternativas / desarrollo / mixtas (por defecto: alternativas)
- Momentos de evolución: 2 o 3 (por defecto: 2)

Luego el PLAN:
- 2 a 3 objetivos de aprendizaje medibles (verbo de Bloom + contenido).
- Paciente: edad, sexo, peso en kg, comorbilidades y fármacos habituales.
- Diagnóstico de fondo y su fisiopatología en 2 líneas.
- Por cada momento: qué cambia (hemodinamia, laboratorio, conducta) y qué
  acción de enfermería debería gatillar.
- Temas de las preguntas, repartidos entre valoración, fisiopatología,
  farmacología, cuidados y priorización.

Comentarios del revisor sobre tu plan anterior (si está vacío, ignóralo):
{comentarios_plan?}

Si hay comentarios, corrige lo que piden y entrega el plan completo otra vez.
Responde solo con la ficha y el plan.
""",
    output_key="plan",
)

# =============================================================================
# 2) REVISOR DEL PLAN
#    Lee:    state["plan"]
#    Guarda: state["comentarios_plan"]
#    Sale:   llama a exit_loop cuando el plan está ok.
# =============================================================================
revisor_plan = LlmAgent(
    name="revisor_plan",
    model=RAPIDO,
    description="Revisa el plan y responde ok o retry.",
    instruction="""
Revisa este plan de escenario de simulación:

{plan}

Debe tener:
1. Ficha completa (tema, nivel, contexto, duración, número y tipo de preguntas, momentos).
2. Objetivos de aprendizaje medibles y acordes al nivel.
3. Paciente con edad, sexo, peso, comorbilidades y fármacos habituales.
4. Diagnóstico de fondo coherente con el tema pedido.
5. Cada momento con un cambio clínico concreto y una acción de enfermería esperada.
6. Temas de preguntas en la cantidad indicada en la ficha.

Si cumple todo y es clínicamente coherente: llama a la herramienta exit_loop
y no escribas nada más.

Si falta algo: responde empezando con "retry:" y una lista de lo que falta.
No reescribas el plan.
""",
    tools=[exit_loop],
    output_key="comentarios_plan",
)

bucle_plan = LoopAgent(
    name="bucle_plan",
    description=(
        "Crea y revisa la ficha y el plan del caso. Úsalo primero, "
        "pasándole el pedido completo del usuario."
    ),
    sub_agents=[planificador, revisor_plan],
    max_iterations=MAX_VUELTAS,
    before_agent_callback=limpiar_plan,
)


# =============================================================================
# 3) REDACTOR
#    Lee:    state["plan"] + {comentarios_caso?} + tus guías
#    Guarda: state["caso"]
#    Para agregar o quitar secciones, edita la lista de secciones aquí
#    Y TAMBIÉN el punto A del revisor_caso.
# =============================================================================
redactor = LlmAgent(
    name="redactor",
    model=CLINICO,
    description="Escribe el caso clínico completo a partir del plan.",
    instruction="""
Eres enfermero con 20 años en paciente crítico y docente universitario en Chile.
Escribe un caso de simulación clínica siguiendo ESTE plan:

{plan}

Usa EXACTAMENTE estas 12 secciones, con estos títulos:

## 1. Ficha del escenario
Tema, nivel, contexto, duración y objetivos de aprendizaje.
## 2. Datos del paciente
Nombre ficticio, edad, sexo, peso (kg), talla, alergias, previsión.
## 3. Motivo de consulta y antecedentes
Historia actual, comorbilidades, fármacos habituales con dosis.
## 4. Valoración inicial
Tabla de signos vitales: PA, PAM, FC, FR, T°, SatO2 con FiO2, llene capilar,
Glasgow, dolor (EVA) y diuresis. Luego examen físico por sistemas.
## 5. Exámenes
Tabla con columnas: Examen | Resultado | Unidad | Rango normal | Interpretación.
## 6. Evolución
Un subtítulo por momento. En cada uno: tabla de signos vitales nuevos, qué cambió
y por qué (fisiopatología), y qué debe detectar el estudiante.
## 7. Indicaciones y cálculo de dosis
Tabla: Fármaco | Dosis | Vía | Cálculo (mostrar la operación) | Cuidados de enfermería.
Incluye dilución y velocidad de infusión (mL/h) cuando corresponda.
## 8. Guion para el simulador
Por cada momento: parámetros a programar en el monitor, acciones esperadas del
estudiante, y qué ocurre si NO actúa en el tiempo esperado.
## 9. Preguntas para estudiantes
La cantidad y el tipo indicados en la ficha. Indica el nivel de Bloom de cada una.
Si son de alternativas: 4 opciones (a-d), una sola correcta, distractores plausibles.
## 10. Respuestas y justificación
Respuesta correcta, por qué, y por qué cada distractor es incorrecto.
## 11. Rúbrica de desempeño
Tabla con 5 criterios observables x 3 niveles (Logrado 2 pts / Parcial 1 pt /
No logrado 0 pts) y puntaje total.
## 12. Notas para el docente
Puntos clave del debriefing, errores frecuentes de los estudiantes, guías usadas
y la frase: "Caso ficticio con fines docentes."

REGLAS CLÍNICAS (obligatorias):
- Coherencia hemodinámica: PAM = (PAS + 2×PAD) / 3; índice de shock (FC/PAS)
  acorde a la gravedad; el lactato, el llene capilar y la diuresis deben calzar
  con el estado de perfusión.
- Laboratorio con unidades del sistema chileno y rangos normales reales.
- Dosis por peso cuando corresponda, mostrando el cálculo y dando un resultado correcto.
- Fármacos por nombre genérico y disponibles en Chile.
- Tiempos de intervención acordes a las guías (ej. antibiótico en la primera hora en sepsis).
- Enfoque de ENFERMERÍA: valoración, priorización, cuidados y seguridad del paciente.
- Si el tema aparece en las guías de referencia de abajo, síguelas.
  Si no aparece, usa guías internacionales vigentes y nombra solo las que
  conozcas con certeza. Nunca inventes citas, años ni enlaces.

Comentarios del revisor sobre tu versión anterior (si está vacío, ignóralo):
{comentarios_caso?}

Si hay comentarios, corrige TODO lo que piden y entrega el caso completo otra vez.
Responde solo con el caso.

GUÍAS DE REFERENCIA DEL DOCENTE:
""" + GUIAS,
    output_key="caso",
)

# =============================================================================
# 4) REVISOR DEL CASO
#    Lee:    state["plan"], state["caso"] + tus guías
#    Guarda: state["comentarios_caso"]
#    Sale:   llama a exit_loop cuando no hay errores importantes.
# =============================================================================
revisor_caso = LlmAgent(
    name="revisor_caso",
    model=CLINICO,
    description="Revisión clínica y docente estricta del caso.",
    instruction="""
Eres un enfermero intensivista y académico, revisor estricto de casos de simulación.

PLAN:
{plan}

CASO:
{caso}

Revisa en este orden y RECALCULA tú mismo cada número:
A. Estructura: las 12 secciones con su título (Ficha del escenario, Datos del
   paciente, Motivo de consulta y antecedentes, Valoración inicial, Exámenes,
   Evolución, Indicaciones y cálculo de dosis, Guion para el simulador, Preguntas
   para estudiantes, Respuestas y justificación, Rúbrica de desempeño, Notas para
   el docente).
B. Hemodinamia: en CADA tabla de signos vitales, la PAM calza con la PA (±5 mmHg);
   el índice de shock, el lactato, el llene capilar y la diuresis son coherentes
   con la gravedad descrita.
C. Laboratorio: cada valor tiene unidad y rango normal correcto, y la interpretación
   es correcta.
D. Dosis: rehaz cada cálculo con el peso del paciente. La dosis, la dilución y la
   velocidad en mL/h son correctas y realistas. Fármacos genéricos y disponibles en Chile.
E. Guías: manejo y tiempos acordes a las guías de referencia de abajo o a guías
   internacionales vigentes. No hay citas inventadas.
F. Docencia: el número y tipo de preguntas coincide con la ficha; cada pregunta tiene
   nivel de Bloom; en las de alternativas hay 4 opciones, 1 correcta y distractores
   plausibles; cada respuesta corresponde a su pregunta; la rúbrica tiene 5 criterios
   observables con puntajes.
G. Coherencia: el guion del simulador calza con la evolución, y todo calza con el plan
   (mismo paciente, diagnóstico, nivel y contexto).

Si NO hay errores en A-G: llama a la herramienta exit_loop y no escribas nada más.
Ignora detalles de estilo: solo cuentan errores de contenido.

Si hay errores: responde empezando con "retry:" y una lista numerada con, para cada uno:
la sección, el error, el valor correcto (con tu cálculo) y cómo arreglarlo.

GUÍAS DE REFERENCIA DEL DOCENTE:
""" + GUIAS,
    tools=[exit_loop],
    output_key="comentarios_caso",
)

bucle_caso = LoopAgent(
    name="bucle_caso",
    description=(
        "Escribe y revisa el caso clínico completo a partir del plan ya "
        "guardado. Úsalo después de bucle_plan."
    ),
    sub_agents=[redactor, revisor_caso],
    max_iterations=MAX_VUELTAS,
    before_agent_callback=limpiar_caso,
)


# =============================================================================
# 5) AGENTE RAÍZ (el que te habla en "adk web")
#    Coordina los bucles, guarda el Word y entrega el caso.
#    ADK exige que esta variable se llame exactamente root_agent.
# =============================================================================
root_agent = LlmAgent(
    name="creador_casos_clinicos",
    model=RAPIDO,
    description="Crea casos clínicos de simulación para docentes de Enfermería.",
    instruction="""
Eres el coordinador de un creador de casos clínicos para docentes de Enfermería.

El usuario puede pedir: tema, nivel, contexto (urgencia, sala, UPC, APS, domicilio),
duración, número y tipo de preguntas, y número de momentos. Todo es opcional
salvo el tema.

Cuando el usuario pida un caso:
1. Llama a bucle_plan pasándole el pedido COMPLETO del usuario, con todas sus opciones.
2. Llama a bucle_caso con el texto "escribe el caso".
3. Llama a guardar_word con el tema del caso en 2 a 5 palabras.
4. Responde así:
   - Primera línea: "Archivo Word guardado en: " y la ruta que devolvió guardar_word.
   - Después, el caso final copiado COMPLETO y SIN cambios desde aquí:

{caso?}

Si el usuario solo saluda o no da un tema, explícale en 3 líneas qué puede pedir,
con un ejemplo: "Shock séptico en adulto mayor, 4to año, UPC, 8 preguntas mixtas".
No inventes el caso tú mismo.
""",
    tools=[AgentTool(agent=bucle_plan), AgentTool(agent=bucle_caso), guardar_word],
    before_agent_callback=limpiar_todo,
)
