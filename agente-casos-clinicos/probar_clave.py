"""Prueba rápida: ¿funciona tu clave de Gemini? Corre:  uv run python probar_clave.py"""

from pathlib import Path

from dotenv import load_dotenv
from google import genai

# Lee la clave desde casos_clinicos/.env (nunca desde el código).
load_dotenv(Path(__file__).parent / "casos_clinicos" / ".env")

# Usa el mismo modelo que el agente, para probar exactamente lo mismo.
from casos_clinicos.agent import MODEL

try:
    # Guardamos la conexión en una variable para que siga abierta durante la prueba.
    cliente = genai.Client()
    respuesta = cliente.models.generate_content(
        model=MODEL, contents="Responde solo con: la clave funciona"
    )
    print("OK ->", respuesta.text)
except Exception as error:  # Muestra el error en palabras simples.
    texto = str(error)
    print("ERROR:", texto[:300])
    if "API key" in texto or "API_KEY" in texto or "401" in texto or "403" in texto:
        print("-> Revisa la clave en casos_clinicos/.env (copiada completa, sin comillas).")
    elif "429" in texto or "quota" in texto.lower():
        print("-> Límite gratuito alcanzado o modelo sin cuota gratis: espera o cambia MODEL en agent.py.")
    elif "404" in texto or "not found" in texto.lower():
        print("-> Nombre de modelo no disponible: cambia MODEL en agent.py.")
