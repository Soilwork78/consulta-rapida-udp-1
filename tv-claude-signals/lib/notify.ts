import type { AlertPayload } from "./schema.js";
import type { FinalPlan } from "./risk.js";

const ICON = { LONG: "🟢 LONG", SHORT: "🔴 SHORT", STAY_OUT: "⚪ STAY OUT" } as const;

export function formatMessage(p: AlertPayload, plan: FinalPlan): string {
  const lines = [
    `${ICON[plan.decision]} — ${p.symbol} ${p.tf}  (score indicador ${p.score}/100, propuesta ${p.side})`,
    `Confianza Claude: ${plan.confidence}`,
  ];
  if (plan.decision !== "STAY_OUT") {
    lines.push(
      `Entrada: ${plan.entry}`,
      `Stop-loss: ${plan.stop_loss}`,
      `TP1: ${plan.take_profit_1}  (R:R ${plan.rr1})`,
      `TP2: ${plan.take_profit_2}  (R:R ${plan.rr2})`,
      `Riesgo: ${plan.risk_amount} → ${plan.units} unidades`,
    );
  }
  if (plan.overridden) lines.push(`⚠️ Anulada por reglas de riesgo: ${plan.overridden}`);
  if (plan.reasons.length) lines.push("", "Motivos:", ...plan.reasons.map((r) => `• ${r}`));
  if (plan.risks.length) lines.push("", "Riesgos:", ...plan.risks.map((r) => `• ${r}`));
  lines.push("", "Solo educativo. Cuenta demo.");
  return lines.join("\n");
}

export async function sendTelegram(text: string): Promise<void> {
  const token = process.env.TELEGRAM_BOT_TOKEN;
  const chatId = process.env.TELEGRAM_CHAT_ID;
  if (!token || !chatId) {
    console.warn("Telegram no configurado; mensaje no enviado");
    return;
  }
  const res = await fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ chat_id: chatId, text, disable_web_page_preview: true }),
  });
  if (!res.ok) throw new Error(`Telegram ${res.status}: ${await res.text()}`);
}

/** Registro opcional en Google Sheets vía Apps Script (ver sheets/registro.gs). */
export async function logToSheets(row: Record<string, unknown>): Promise<void> {
  const url = process.env.SHEETS_WEBHOOK_URL;
  if (!url) return;
  const res = await fetch(url, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(row),
  });
  if (!res.ok) console.error(`Sheets ${res.status}`);
}
