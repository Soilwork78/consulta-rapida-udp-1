"""
Herramienta que guarda el caso final como archivo Word (.docx).

- Lee el caso desde la memoria compartida: state["caso"].
- Lo guarda en la carpeta "casos_generados", junto a este proyecto.
- Convierte títulos (##), tablas (| a | b |), viñetas (- ) y negritas (**texto**).
No necesitas tocar este archivo para cambiar el contenido del caso.
"""

import re
from datetime import datetime
from pathlib import Path

from docx import Document
from docx.shared import Pt

# Carpeta de salida: agente-casos-clinicos/casos_generados
CARPETA = Path(__file__).resolve().parent.parent / "casos_generados"


# --- Texto con **negritas** --------------------------------------------------
def _agregar_texto(parrafo, texto):
    # Divide el texto en trozos normales y trozos **en negrita**.
    for i, trozo in enumerate(re.split(r"\*\*(.+?)\*\*", texto)):
        if trozo:
            parrafo.add_run(trozo).bold = i % 2 == 1


# --- Tablas estilo | a | b | -------------------------------------------------
def _agregar_tabla(doc, filas):
    celdas = [[c.strip() for c in f.strip().strip("|").split("|")] for f in filas]
    # Quita la fila separadora |---|---|
    celdas = [f for f in celdas if not all(re.fullmatch(r":?-{2,}:?", c or "--") for c in f)]
    if not celdas:
        return
    columnas = max(len(f) for f in celdas)
    tabla = doc.add_table(rows=0, cols=columnas)
    tabla.style = "Table Grid"
    for n, fila in enumerate(celdas):
        cells = tabla.add_row().cells
        for j in range(columnas):
            p = cells[j].paragraphs[0]
            _agregar_texto(p, fila[j] if j < len(fila) else "")
            if n == 0:  # primera fila = encabezado en negrita
                for run in p.runs:
                    run.bold = True
    doc.add_paragraph()


# --- Conversión completa ----------------------------------------------------
def texto_a_word(texto, ruta):
    doc = Document()
    doc.styles["Normal"].font.name = "Calibri"
    doc.styles["Normal"].font.size = Pt(11)
    lineas = texto.splitlines()
    i = 0
    while i < len(lineas):
        linea = lineas[i].rstrip()
        limpia = linea.strip()
        if limpia.startswith("|"):  # bloque de tabla
            bloque = []
            while i < len(lineas) and lineas[i].strip().startswith("|"):
                bloque.append(lineas[i])
                i += 1
            _agregar_tabla(doc, bloque)
            continue
        m = re.match(r"^(#{1,4})\s+(.*)", limpia)
        if m:  # títulos
            doc.add_heading(m.group(2).replace("**", ""), level=min(len(m.group(1)), 3))
        elif re.match(r"^[-*•]\s+", limpia):  # viñetas
            _agregar_texto(doc.add_paragraph(style="List Bullet"), re.sub(r"^[-*•]\s+", "", limpia))
        elif limpia in ("---", "***"):
            pass  # líneas divisorias: se omiten
        elif limpia:
            _agregar_texto(doc.add_paragraph(), limpia)
        i += 1
    doc.save(ruta)


# --- La herramienta que usa el agente raíz ----------------------------------
def guardar_word(nombre_corto: str, tool_context) -> dict:
    """Guarda el caso clínico final (state['caso']) como archivo Word.

    Args:
        nombre_corto: tema del caso en 2 a 5 palabras, ej. "shock septico adulto mayor".
    """
    caso = tool_context.state.get("caso", "")
    if not caso:
        return {"estado": "error", "detalle": "Todavía no hay un caso para guardar."}
    CARPETA.mkdir(exist_ok=True)
    nombre = re.sub(r"[^a-zA-Z0-9áéíóúñÁÉÍÓÚÑ]+", "_", nombre_corto).strip("_")[:50] or "caso"
    ruta = CARPETA / f"{datetime.now():%Y-%m-%d_%H%M}_{nombre}.docx"
    texto_a_word(caso, ruta)
    return {"estado": "ok", "archivo": str(ruta)}
