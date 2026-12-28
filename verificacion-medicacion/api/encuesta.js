import { put } from "@vercel/blob";

/* v: 2 = encuesta de 10 fármacos y 5 etapas. Las respuestas sin "v" son del piloto (5 fármacos, 4 etapas): no mezclarlas. */
const VERSION = 2;
const CHOICE = {
  nivel: ["1-2", "3", "4", "5", "otro"],
  disp: ["celular", "computador", "tablet"],
  farmacos: ["1", "2-3", "4-6", "7-9", "10"],
  tiempo: ["<10", "10-20", "20-30", ">30"],
  calc: ["no", "a veces", "siempre"],
  ui_ic: ["sabia", "creia", "no"],
  etapa: ["comprender", "preparar", "calcular", "doble_chequeo", "verificar"],
  farmaco: ["insulina", "heparina", "kcl", "noradrenalina", "morfina", "magnesio", "fentanilo", "midazolam", "amiodarona", "dobutamina"],
};
const LIKERT = ["facil", "claridad", "explicaciones", "animaciones", "bloqueo", "seg_etiqueta", "seg_bic", "recomienda"];
const TEXT = ["confuso", "mejora"];

export default async function handler(req, res) {
  if (req.method !== "POST") {
    res.setHeader("Allow", "POST");
    return res.status(405).json({ error: "Método no permitido" });
  }
  let b = req.body;
  if (typeof b === "string") { try { b = JSON.parse(b); } catch { return res.status(400).json({ error: "JSON inválido" }); } }
  if (!b || typeof b !== "object") return res.status(400).json({ error: "Sin datos" });

  const row = { ts: new Date().toISOString(), v: VERSION };
  for (const [k, vals] of Object.entries(CHOICE)) {
    if (!vals.includes(b[k])) return res.status(400).json({ error: `Falta: ${k}` });
    row[k] = b[k];
  }
  for (const k of LIKERT) {
    const n = Number(b[k]);
    if (!Number.isInteger(n) || n < 1 || n > 5) return res.status(400).json({ error: `Falta: ${k}` });
    row[k] = n;
  }
  const nota = Number(b.nota);
  if (!Number.isInteger(nota) || nota < 1 || nota > 7) return res.status(400).json({ error: "Falta: nota" });
  row.nota = nota;
  for (const k of TEXT) row[k] = typeof b[k] === "string" ? b[k].trim().slice(0, 1500) : "";

  try {
    await put(`respuestas/${row.ts}.json`, JSON.stringify(row), {
      access: "public",
      addRandomSuffix: true,
      contentType: "application/json",
    });
  } catch (e) {
    console.error("No se pudo guardar la respuesta", e);
    return res.status(500).json({ error: "No se pudo guardar" });
  }
  return res.status(201).json({ ok: true });
}
