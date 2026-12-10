"""
Agente "Creador de casos clínicos" hecho con Google ADK.

Cómo funciona (en una frase por pieza):
  1. PLANIFICADOR  -> convierte tu pedido en un plan claro del caso.
  2. REVISOR PLAN  -> revisa el plan y dice "ok" (sale) o "retry" (pide cambios).
  3. REDACTOR      -> escribe el caso clínico completo siguiendo el plan.
  4. REVISOR CASO  -> revisa el caso con una lista fija y dice qué falta.
  5. AGENTE RAÍZ   -> usa 1+2 y 3+4 como herramientas y te entrega el resultado.

Cada "bucle" (planificador+revisor, redactor+revisor) se repite como máximo 3 veces.

Para cambiar lo que hace cada agente, edita SOLO el texto entre comillas triples
de su "instruction". No hace falta tocar nada más.
"""

from google.adk.agents import LlmAgent, LoopAgent
from google.adk.tools import exit_loop
from google.adk.tools.agent_tool import AgentTool

# --- MODELO ------------------------------------------------------------------
# Nombre exacto según la página oficial de modelos de Gemini (dic 2026).
# Si te aparece un error 429 / "quota" / "not found", cambia SOLO esta línea
# por "gemini-3.5-flash-lite" o "gemini-flash-latest".
MODEL = "gemini-3.6-flash"

# Cuántas vueltas como máximo da cada bucle antes de rendirse.
MAX_VUELTAS = 3


# --- LIMPIEZA ----------------------------------------------------------------
# Borra los comentarios del revisor de un pedido anterior, para que un caso
# nuevo no herede correcciones de otro tema. Corre al empezar cada bucle.
def limpiar_plan(callback_context):
    callback_context.state["comentarios_plan"] = ""


def limpiar_caso(callback_context):
    callback_context.state["comentarios_caso"] = ""


def limpiar_todo(callback_context):
    # Al recibir un pedido nuevo, olvida el plan y el caso anteriores.
    for clave in ("plan", "caso", "comentarios_plan", "comentarios_caso"):
        callback_context.state[clave] = ""


# =============================================================================
# 1) PLANIFICADOR
#    Trabajo único: transformar el pedido en un plan del caso.
#    Lee:     el pedido del usuario + {comentarios_plan?} (si el revisor pidió cambios)
#    Guarda:  state["plan"]
# =============================================================================
planificador = LlmAgent(
    name="planificador",
    model=MODEL,
    description="Convierte el pedido del docente en un plan de caso clínico.",
    instruction="""
Eres un enfermero docente experto en simulación clínica.
Convierte el pedido del usuario en un PLAN breve (no el caso completo) con:

- Tema y objetivo de aprendizaje (1 línea).
- Nivel de los estudiantes (si no lo dicen, asume 3er año de Enfermería).
- Paciente: edad, sexo, contexto (urgencia, sala, UPC).
- Diagnóstico de fondo que el estudiante debe reconocer.
- Momento 1 (ingreso) y Momento 2 (evolución): qué cambia clínicamente.
- 5 temas para las preguntas (valoración, fisiopatología, fármacos, cuidados, prioridades).

Comentarios del revisor sobre tu plan anterior (si está vacío, ignóralo):
{comentarios_plan?}

Si hay comentarios, corrige SOLO lo que piden y entrega el plan completo otra vez.
Responde solo con el plan, sin saludos.
""",
    output_key="plan",
)

# =============================================================================
# 2) REVISOR DEL PLAN
#    Trabajo único: decidir si el plan está listo.
#    Lee:     state["plan"]
#    Guarda:  state["comentarios_plan"] (solo si pide cambios)
#    Sale:    llama a la herramienta exit_loop cuando el plan está "ok".
# =============================================================================
revisor_plan = LlmAgent(
    name="revisor_plan",
    model=MODEL,
    description="Revisa el plan y responde ok o retry.",
    instruction="""
Revisa este plan de caso clínico:

{plan}

Comprueba que tenga TODO esto:
1. Objetivo de aprendizaje.
2. Nivel de los estudiantes.
3. Datos del paciente (edad, sexo, contexto).
4. Diagnóstico de fondo coherente con el tema pedido.
5. Momento 1 y Momento 2 con un cambio clínico claro.
6. Cinco temas para preguntas.

Si cumple los 6 puntos y es clínicamente coherente: llama a la herramienta
exit_loop y no escribas nada más.

Si falta algo: responde empezando con "retry:" y lista en viñetas exactamente
qué falta o qué está mal. No reescribas el plan.
""",
    tools=[exit_loop],
    output_key="comentarios_plan",
)

# Bucle 1: planificador -> revisor, máximo 3 vueltas.
bucle_plan = LoopAgent(
    name="bucle_plan",
    description=(
        "Crea y revisa el plan de un caso clínico. Úsalo primero, "
        "pasándole el pedido completo del usuario."
    ),
    sub_agents=[planificador, revisor_plan],
    max_iterations=MAX_VUELTAS,
    before_agent_callback=limpiar_plan,
)


# =============================================================================
# 3) REDACTOR (el "worker")
#    Trabajo único: escribir el caso siguiendo el plan, paso a paso.
#    Lee:     state["plan"] + {comentarios_caso?}
#    Guarda:  state["caso"]
# =============================================================================
redactor = LlmAgent(
    name="redactor",
    model=MODEL,
    description="Escribe el caso clínico completo a partir del plan.",
    instruction="""
Eres un enfermero de paciente crítico y docente universitario en Chile.
Escribe un caso clínico de simulación siguiendo ESTE plan, paso a paso:

{plan}

Usa EXACTAMENTE estas secciones, con estos títulos:

## 1. Datos del paciente
## 2. Motivo de consulta y antecedentes
## 3. Signos vitales al ingreso
   (tabla con PA, PAM, FC, FR, T°, SatO2 y escala de dolor o Glasgow)
## 4. Evolución
   (Momento 1 y Momento 2, con nuevos signos vitales y qué cambió)
## 5. Exámenes relevantes
## 6. Preguntas para estudiantes
   (exactamente 5 preguntas numeradas)
## 7. Respuestas esperadas
   (una respuesta breve y justificada por cada pregunta)
## 8. Nota para el docente
   (puntos clave a discutir y advertencia: caso ficticio con fines docentes)

Reglas: valores fisiológicos coherentes entre sí (ej. la PAM debe calzar con la PA),
dosis de fármacos realistas, lenguaje claro para el nivel indicado.

Comentarios del revisor sobre tu versión anterior (si está vacío, ignóralo):
{comentarios_caso?}

Si hay comentarios, corrige TODO lo que piden y entrega el caso completo otra vez.
Responde solo con el caso.
""",
    output_key="caso",
)

# =============================================================================
# 4) REVISOR DEL CASO
#    Trabajo único: listar las correcciones necesarias o aprobar.
#    Lee:     state["caso"] y state["plan"]
#    Guarda:  state["comentarios_caso"] (solo si pide cambios)
#    Sale:    llama a exit_loop cuando no falta nada.
# =============================================================================
revisor_caso = LlmAgent(
    name="revisor_caso",
    model=MODEL,
    description="Revisa el caso y lista las correcciones necesarias.",
    instruction="""
Eres un revisor estricto. Este es el plan:

{plan}

Y este es el caso escrito:

{caso}

Revisa en este orden:
A. ¿Están las 8 secciones con su título? (Datos del paciente, Motivo de consulta
   y antecedentes, Signos vitales al ingreso, Evolución, Exámenes relevantes,
   Preguntas para estudiantes, Respuestas esperadas, Nota para el docente)
B. ¿La tabla de signos vitales tiene PA, PAM, FC, FR, T° y SatO2?
C. ¿La PAM calza con la PA? (PAM ≈ (PAS + 2×PAD) / 3, tolerancia ±5 mmHg)
D. ¿La evolución tiene Momento 1 y Momento 2 con un cambio clínico real?
E. ¿Hay exactamente 5 preguntas y 5 respuestas que se correspondan?
F. ¿Sigue el plan (mismo paciente, diagnóstico y nivel)?
G. ¿Dosis y valores son clínicamente plausibles?

Si TODO está bien: llama a la herramienta exit_loop y no escribas nada más.

Si algo falla: responde empezando con "retry:" y una lista numerada de
correcciones concretas (qué sección, qué falta, cómo arreglarlo).
""",
    tools=[exit_loop],
    output_key="comentarios_caso",
)

# Bucle 2: redactor -> revisor, máximo 3 vueltas.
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
#    Trabajo único: coordinar. Llama al bucle del plan, luego al del caso,
#    y te entrega el caso final.
#    Lee:     state["caso"] (ya revisado)
#    ADK exige que esta variable se llame exactamente root_agent.
# =============================================================================
root_agent = LlmAgent(
    name="creador_casos_clinicos",
    model=MODEL,
    description="Crea casos clínicos de simulación para estudiantes de Enfermería.",
    instruction="""
Eres el coordinador de un creador de casos clínicos para docentes de Enfermería.

Cuando el usuario pida un caso (un tema, y quizás un nivel o contexto):
1. Llama a la herramienta bucle_plan con el pedido completo del usuario.
2. Luego llama a la herramienta bucle_caso con el texto "escribe el caso".
3. Finalmente responde con el caso final, copiado COMPLETO y SIN cambios,
   desde aquí:

{caso?}

Si el usuario solo saluda o no da un tema, pídele en una línea el tema del caso
(ej: "shock séptico en adulto mayor, 4to año"). No inventes el caso tú mismo.
""",
    tools=[AgentTool(agent=bucle_plan), AgentTool(agent=bucle_caso)],
    before_agent_callback=limpiar_todo,
)
