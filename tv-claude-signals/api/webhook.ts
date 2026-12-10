import { waitUntil } from "@vercel/functions";
import { parseAlert, processAlert } from "../lib/pipeline.js";

// Claude puede tardar decenas de segundos; TradingView corta a los ~3 s.
// Por eso respondemos de inmediato y el análisis sigue con waitUntil
// (duración máxima configurada en vercel.json).

export default {
  async fetch(request: Request): Promise<Response> {
    if (request.method !== "POST") return new Response("Method Not Allowed", { status: 405 });

    let raw: unknown;
    try {
      raw = await request.json();
    } catch {
      return Response.json({ error: "JSON inválido" }, { status: 400 });
    }

    const parsed = parseAlert(raw);
    if (!parsed.ok) return Response.json({ error: parsed.error }, { status: parsed.status });

    waitUntil(processAlert(parsed.payload));
    return Response.json({ accepted: true }, { status: 200 });
  },
};
