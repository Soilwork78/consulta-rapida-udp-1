# Creador de casos clínicos (Google ADK) — Guía para Windows

## 1. Qué estamos construyendo
Escribes un tema ("shock séptico, 4to año") y recibes un caso clínico de simulación
con signos vitales, evolución, 5 preguntas y sus respuestas.

```
Tú ──► AGENTE RAÍZ
         ├─► bucle_plan  (máx. 3 vueltas)
         │     planificador ─► revisor_plan ── "ok" → sale │ "retry" → otra vuelta
         └─► bucle_caso  (máx. 3 vueltas)
               redactor ────► revisor_caso ── "ok" → sale │ lista de arreglos → otra vuelta
       ◄── caso final
```

| Agente | Su único trabajo | Lee | Guarda en |
|---|---|---|---|
| planificador | Convierte tu pedido en un plan | tu pedido + `comentarios_plan` | `plan` |
| revisor_plan | Dice ok (llama `exit_loop`) o retry | `plan` | `comentarios_plan` |
| redactor | Escribe el caso siguiendo el plan | `plan` + `comentarios_caso` | `caso` |
| revisor_caso | Revisa 7 puntos fijos (A–G) y lista arreglos | `plan`, `caso` | `comentarios_caso` |
| creador_casos_clinicos (raíz) | Llama los 2 bucles y te entrega el caso | `caso` | — |

"Guarda en" = la memoria compartida de la conversación (ADK la llama *state*).

## 2. Qué instalar (una sola vez)
Solo instalas **uv**: un programa que descarga Python (si no lo tienes) y Google ADK, sin que tengas que configurar nada.

1. Abre **PowerShell** (tecla Windows → escribe `PowerShell` → Enter).
2. Pega y ejecuta:
   ```
   powershell -ExecutionPolicy ByPass -c "irm https://astral.sh/uv/install.ps1 | iex"
   ```
3. **Cierra y vuelve a abrir** PowerShell. Comprueba: `uv --version` (debe mostrar un número).
4. Ve a la carpeta del proyecto (ajusta la ruta a donde la descargaste):
   ```
   cd $HOME\Downloads\agente-casos-clinicos
   ```
5. Instala todo: `uv sync` → crea la carpeta `.venv` con Python y Google ADK dentro del proyecto (no toca el resto de tu PC).

¿Python ya instalado? No importa: uv usa el suyo si hace falta.

## 3. Dónde va tu clave
1. Entra a **https://aistudio.google.com/api-keys** con tu cuenta Google.
2. Clic en **Create API key** → elige o crea un proyecto → copia la clave.
3. En la carpeta `casos_clinicos`, copia `.env.example` y renombra la copia a `.env`
   (en el Explorador activa *Ver → Extensiones de nombre de archivo* para que no quede `.env.txt`).
4. Ábrelo con el Bloc de notas y reemplaza `PEGA_AQUI_TU_CLAVE` por tu clave. Guarda.
5. Prueba: `uv run python probar_clave.py` → debe decir `OK -> la clave funciona`.

La clave **solo** vive en `.env`. Nunca en el código, nunca en un chat. `.gitignore` impide subirla a GitHub.

## Versión 2: qué hay de nuevo
- **Pedido con opciones** (todas opcionales salvo el tema): nivel, contexto (urgencia/sala/UPC/APS/domicilio), duración, número y tipo de preguntas (alternativas/desarrollo/mixtas), 2 o 3 momentos.
  Ejemplo: `Shock séptico en adulto mayor, 4to año, UPC, 8 preguntas mixtas, 3 momentos`
- **12 secciones**: incluye exámenes con rangos normales, cálculo de dosis con dilución y mL/h, guion para el simulador, preguntas con nivel de Bloom y rúbrica.
- **Revisor clínico estricto**: recalcula PAM, índice de shock y dosis; revisa lactato/perfusión, unidades, fármacos disponibles en Chile y citas inventadas.
- **Tus guías como referencia**: `casos_clinicos/guias_referencia.md`. Para actualizarlas, reemplaza ese archivo (sin usar llaves { }).
- **Exporta a Word**: cada caso queda en la carpeta `casos_generados`.
- **Dos modelos**: `MODEL_RAPIDO` (planificar/coordinar) y `MODEL_CLINICO` (escribir/revisar).

## 4–6. Cómo cambiar cada agente
Todo está en `casos_clinicos/agent.py`. Cada agente tiene un texto entre `"""` llamado `instruction`: **edita solo ese texto**.
- Cambiar valores por defecto (nivel, contexto, n° de preguntas) → edita la FICHA del **planificador**.
- Agregar o quitar una sección → cámbiala en el **redactor** *y* en el punto A del **revisor_caso** (si no, el revisor rechazará todos los casos).
- Quieres más o menos vueltas → cambia `MAX_VUELTAS = 3`.
- Cambiar de modelo → cambia `MODEL_RAPIDO` o `MODEL_CLINICO`.
- No borres palabras entre llaves como `{plan}` o `{caso}`: así cada agente lee lo que guardó el anterior.

## 8. Cómo lanzarlo
```
uv run adk web
```
Abre **http://127.0.0.1:8000** → arriba a la izquierda elige `casos_clinicos` → escribe. Para detenerlo: `Ctrl + C` en PowerShell.
En la pestaña **Events** ves cada vuelta: cuántas veces dijo "retry" cada revisor.

## 9. EMPIEZA AQUÍ: 3 pruebas
1. `Caso de shock séptico de foco urinario en adulto mayor, para 4to año.`
2. `Caso de insuficiencia cardíaca descompensada en sala de medicina, 3er año.`
3. `Hola` → debe pedirte el tema, sin inventar un caso.

Revisa en el caso: las 8 secciones, que la PAM calce con la PA, 5 preguntas con 5 respuestas.

## Qué puede fallar y cómo arreglarlo
| Síntoma | Causa | Arreglo |
|---|---|---|
| `uv` no se reconoce | PowerShell no se reinició | Ciérralo y ábrelo de nuevo |
| `API key not valid` / 401 / 403 | Clave mal copiada o archivo `.env.txt` | Revisa el paso 3 |
| `429` / `quota` / `RESOURCE_EXHAUSTED` | Límite gratuito o modelo sin cuota gratis | Espera 1 minuto; o cambia `MODEL_CLINICO` a `gemini-3.6-flash` |
| `404` / `model not found` | Google retiró ese nombre de modelo | Cambia el modelo a `gemini-flash-latest` |
| No se crea el Word / `PermissionError` | El archivo está abierto en Word | Cierra el Word y pide el caso de nuevo |
| No aparece `casos_clinicos` en adk web | Lanzaste `adk web` desde otra carpeta | Ejecútalo dentro de `agente-casos-clinicos` |
| El revisor nunca aprueba | Cambiaste el redactor pero no el revisor | Haz que ambos pidan lo mismo |
| El resultado sale cortado o resumido | El agente raíz reescribió el caso | Pide "entrega el caso completo"; el caso íntegro siempre queda en la pestaña **State** → `caso` |

Cada caso usa ~8 llamadas a Gemini (hasta ~14 si hay "retry"); la versión 2 envía tus guías en cada llamada clínica, así que consume más cuota. Ten eso en cuenta con la cuota gratuita.
