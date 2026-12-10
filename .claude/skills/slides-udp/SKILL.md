---
name: slides-udp
description: Genera presentaciones HTML de una unidad o sesión para Consulta Rápida ENF UDP (Farmacología, Fisiopatología, Cuidados de Enfermería II u otra asignatura de enfermería) con la plantilla visual del sitio, microcasos con retroalimentación y registro en la app (session-map.js, sw.js, data.js). Usar cuando se pida crear, rehacer o ampliar slides de una unidad, sesión o clase UDP.
---

# Slides UDP

Crea un archivo `<prefijo>-u<N>-<tema>-slides.html` autocontenido en la raíz del repo, a partir de
`.claude/skills/slides-udp/template.html`, y lo registra para que aparezca en el visor de la app.

## 1. Antes de escribir: datos mínimos

Si el pedido no los trae, pregunta **en un solo mensaje** solo lo que falte:

| Dato | Ejemplo | Por defecto |
|---|---|---|
| Asignatura y unidad | Cuidados II · U14 | — (obligatorio) |
| Tema y foco | Oxigenoterapia de alto flujo | — (obligatorio) |
| Nivel | 2° año / internado / postgrado | 2° año pregrado |
| Id de sesión en `data.js` | `cuid2-u14-oxigeno` | se crea con el mismo slug |
| Fuentes que debo priorizar | guía MINSAL, apunte del curso | `guias-clinicas-2024-2025.md` + guías vigentes |

## 2. Convenciones del sitio

**Nombre de archivo y prefijo por asignatura**

| Asignatura | Prefijo archivo | Id sesión | `--accent` |
|---|---|---|---|
| Farmacología (ENF3013) | `unidadN-tema` | `farm-sN` | `#00c9a7` |
| Fisiopatología | `fisio-uN-tema` | `fisio-sN` | `#00c9a7` |
| Cuidados de Enfermería II | `cuid2-uN-tema` | `cuid2-uN-tema` | `#4ade80` |
| Otra | `<sigla>-uN-tema` | `<sigla>-uN-tema` | elegir uno que no choque |

**Estructura (10–14 slides)**
1. Portada: asignatura · unidad, título + subtítulo, 3 "mini" (Meta / Error crítico / Foco), aviso de uso educativo.
2. Resultados de aprendizaje: 3–5, con verbo observable (Bloom), coherentes con el nivel.
3. Contenido: 5–8 slides con los patrones A–D de la plantilla (métricas, secuencia, tabla clínica, alertas).
   Una idea por slide. Máx. ~6 viñetas o 4 filas de tabla; si no cabe, divide.
4. **≥ 2 microcasos** (patrón E): viñeta clínica realista (edad, contexto, datos vitales con unidades),
   4 opciones plausibles, **una** correcta, retroalimentación que explique por qué la correcta y por qué
   no los distractores. La respuesta se revela al hacer clic (no la marques visualmente de antemano).
5. Cierre: 3 ideas fuerza (Primero / Luego / Siempre).
6. Referencias en APA 7.

## 3. Criterios de contenido (no negociables)

- **Exactitud clínica primero.** Dosis, rangos, valores normales y fórmulas deben venir de una fuente
  verificable. Si no puedes verificar un dato, no lo inventes: márcalo como `[VERIFICAR]` y avísalo al final.
- Prioriza guías vigentes (MINSAL/ISP Chile, y luego internacionales: AHA, SSC, KDIGO, GINA, etc.) y
  cruza con `guias-clinicas-2024-2025.md`. Si una guía es más reciente que ese archivo, dilo.
- Rol de enfermería explícito: valoración, monitorización, seguridad, educación, registro.
- Al menos una alerta de seguridad del paciente (patrón D) ligada a un error real frecuente.
- Español de Chile, terminología clínica local (SF 0,9 %, BIC, IAAS, TMSV, etc.). Coma decimal.
- Unidades siempre explícitas (mg, mcg, mL/h, gtt/min, mmHg, mEq/L).
- Ajusta profundidad al nivel: 2° año → conceptos y seguridad; internado → decisión clínica;
  postgrado → hemodinamia, evidencia y controversias.

## 4. Reglas técnicas

- Copia la plantilla completa y reemplaza **todos** los `{{…}}`. Borra los patrones que no uses.
- Cambia solo `--accent`; no agregues otros CSS globales salvo un ajuste local justificado.
- **Un solo sistema de navegación** (el de la plantilla). No pegues los bloques `ultra-slide-script`
  ni `slide-v4-script` que tienen los archivos antiguos.
- Sin dependencias externas salvo Google Fonts. Sin imágenes remotas (el sitio es PWA offline).
  Para diagramas usa HTML/CSS o SVG inline.
- No numeres slides a mano: el script rellena `.section-num`.

## 5. Registro en la app

1. `session-map.js`: agrega `"<id-sesión>": "<archivo>-slides.html"`.
2. `sw.js`: agrega `'./<archivo>-slides.html'` a `ASSETS` y **sube la versión de `CACHE_NAME`**
   (p. ej. `v6.6` → `v6.7`); si no, los alumnos seguirán viendo la caché antigua.
3. `data.js`: si la sesión no existe, crea su entrada (id, title, icon, topics, keywords, alerts,
   connections) siguiendo el formato de las vecinas de esa asignatura. Si existe, no la toques salvo que se pida.

## 6. Verificación (obligatoria antes de dar por terminado)

```bash
python3 .claude/skills/slides-udp/validate.py <archivo>-slides.html <id-sesión>
```

Debe terminar en `OK`. Después abre el archivo con Playwright (viewport 1366×768 y 390×844),
revisa que ninguna slide se corte ni desborde y que los microcasos revelen la respuesta al hacer clic.

## 7. Entrega

Responde breve: archivo creado, n° de slides, microcasos, fuentes usadas, y la lista de datos
marcados `[VERIFICAR]` (si los hay) para revisión del docente. No hagas commit salvo que se pida.
