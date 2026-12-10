import { timingSafeEqual } from "node:crypto";
import { AlertPayload } from "./schema.js";
import { analyze } from "./analyze.js";
import { applyRisk } from "./risk.js";
import { formatMessage, sendTelegram, logToSheets } from "./notify.js";

export function checkSecret(given: string, expected: string | undefined): boolean {
  if (!expected) return false;
  const a = Buffer.from(given);
  const b = Buffer.from(expected);
  return a.length === b.length && timingSafeEqual(a, b);
}

export type Parsed =
  | { ok: true; payload: AlertPayload }
  | { ok: false; status: number; error: string };

export function parseAlert(raw: unknown): Parsed {
  const r = AlertPayload.safeParse(raw);
  if (!r.success) return { ok: false, status: 400, error: "payload inválido" };
  if (!checkSecret(r.data.secret, process.env.WEBHOOK_SECRET)) {
    return { ok: false, status: 401, error: "secreto inválido" };
  }
  return { ok: true, payload: r.data };
}

const num = (v: string | undefined, d: number) => (v && !Number.isNaN(Number(v)) ? Number(v) : d);

/** Trabajo lento: corre después de responder 200 a TradingView. */
export async function processAlert(payload: AlertPayload): Promise<void> {
  const started = Date.now();
  try {
    const { decision, model, usage } = await analyze(payload);
    const plan = applyRisk(decision, {
      accountSize: num(process.env.ACCOUNT_SIZE, 10000),
      riskPct: num(process.env.RISK_PCT, 1),
      minRR: num(process.env.MIN_RR, 1.5),
    });
    await sendTelegram(formatMessage(payload, plan));
    const row = {
      ts: new Date().toISOString(),
      bar_time: new Date(payload.time).toISOString(),
      symbol: payload.symbol,
      tf: payload.tf,
      side: payload.side,
      score: payload.score,
      decision: plan.decision,
      confidence: plan.confidence,
      entry: plan.entry,
      sl: plan.stop_loss,
      tp1: plan.take_profit_1,
      tp2: plan.take_profit_2,
      rr1: plan.rr1,
      overridden: plan.overridden,
      model,
      input_tokens: usage.input,
      output_tokens: usage.output,
      ms: Date.now() - started,
    };
    console.log(JSON.stringify({ event: "signal", ...row }));
    await logToSheets(row);
  } catch (err) {
    console.error(JSON.stringify({ event: "error", message: String(err), symbol: payload.symbol }));
    await sendTelegram(`❗ Error analizando ${payload.symbol} ${payload.tf}: ${String(err).slice(0, 300)}`).catch(() => {});
  }
}
