#!/usr/bin/env python3
"""Valida una presentación UDP y su registro en la app.

Uso: python3 .claude/skills/slides-udp/validate.py <archivo-slides.html> [id-sesion]
Sale con código 1 si hay errores (no advertencias).
"""
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[3]


def main():
    if len(sys.argv) < 2:
        print(__doc__)
        return 2
    f = Path(sys.argv[1])
    if not f.is_absolute():
        f = ROOT / f
    session_id = sys.argv[2] if len(sys.argv) > 2 else None
    html = f.read_text(encoding="utf-8")
    name = f.name
    errors, warns = [], []

    if not name.endswith("-slides.html"):
        errors.append("El nombre debe terminar en -slides.html")
    if '<html lang="es">' not in html:
        errors.append('Falta <html lang="es">')

    # Placeholders sin reemplazar
    left = sorted(set(re.findall(r"\{\{[^}]*\}\}", html)))
    if left:
        errors.append(f"Placeholders sin completar: {', '.join(left[:8])}")

    n = len(re.findall(r'<section class="slide"', html))
    if not 8 <= n <= 16:
        warns.append(f"{n} slides (recomendado 10–14)")

    quizzes = html.count('class="quiz"')
    correct = len(re.findall(r'class="opt correct"', html))
    feedback = len(re.findall(r'class="[^"]*feedback', html))
    if quizzes < 2:
        errors.append(f"Solo {quizzes} microcaso(s); mínimo 2")
    if correct != quizzes:
        errors.append(f"{quizzes} microcasos pero {correct} opciones correctas marcadas (debe ser 1 por caso)")
    if feedback < quizzes:
        errors.append("Hay microcasos sin retroalimentación")

    if "uso educativo" not in html.lower():
        errors.append("Falta el aviso de uso educativo en la portada")
    if "Referencias" not in html:
        errors.append("Falta slide de referencias")

    # Sistemas de navegación presentes: el de la plantilla (o el legado con #dots) + los añadidos ultra / v4
    base_nav = "if (window.__udpSlides)" in html or "getElementById('dots')" in html
    navs = base_nav + ("ultra-slide-script" in html) + ("slide-v4-script" in html)
    if navs > 1:
        errors.append("Más de un sistema de navegación (no apilar scripts ultra/v4)")

    # Registro en la app
    sw = (ROOT / "sw.js").read_text(encoding="utf-8")
    if f"'./{name}'" not in sw:
        errors.append(f"No está en ASSETS de sw.js (y recuerda subir CACHE_NAME)")
    smap = (ROOT / "session-map.js").read_text(encoding="utf-8")
    if f'"{name}"' not in smap:
        errors.append("No está mapeado en session-map.js")
    if session_id:
        if f'"{session_id}"' not in smap:
            errors.append(f'session-map.js no tiene la clave "{session_id}"')
        data = (ROOT / "data.js").read_text(encoding="utf-8")
        if f"id:'{session_id}'" not in data:
            warns.append(f"data.js no tiene una sesión id:'{session_id}' (el visor no la mostrará)")

    for w in warns:
        print("AVISO  ", w)
    for e in errors:
        print("ERROR  ", e)
    print(f"{name}: {n} slides, {quizzes} microcasos — {'OK' if not errors else 'FALLA'}")
    return 1 if errors else 0


if __name__ == "__main__":
    sys.exit(main())
