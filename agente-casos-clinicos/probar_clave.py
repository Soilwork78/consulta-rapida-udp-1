"""Prueba rápida: ¿funcionan tu clave y los modelos? Corre:  uv run python probar_clave.py"""

from pathlib import Path

from dotenv import load_dotenv
from google import genai

# Lee la clave desde casos_clinicos/.env (nunca desde el código).
load_dotenv(Path(__file__).parent / "casos_clinicos" / ".env")

# Usa los mismos modelos que el agente, para probar exactamente lo mismo.
from casos_clinicos.agent import MODEL_CLINICO, MODEL_RAPIDO

# Guardamos la conexión en una variable para que siga abierta durante la prueba.
cliente = genai.Client()

for modelo in dict.fromkeys([MODEL_RAPIDO, MODEL_CLINICO]):
    try:
        respuesta = cliente.models.generate_content(
            model=modelo, contents="Responde solo con: funciona"
        )
        print(f"OK    {modelo} ->", respuesta.text.strip())
    except Exception as error:  # Muestra el error en palabras simples.
        texto = str(error)
        print(f"ERROR {modelo}:", texto[:200])
        if "API key" in texto or "API_KEY" in texto or "401" in texto or "403" in texto:
            print("   -> Revisa la clave en casos_clinicos/.env (copiada completa, sin comillas).")
        elif "429" in texto or "quota" in texto.lower():
            print("   -> Sin cuota gratis para este modelo: cámbialo en agent.py por uno que diga OK.")
        elif "404" in texto or "not found" in texto.lower():
            print("   -> Nombre de modelo no disponible: cámbialo en agent.py por uno que diga OK.")
