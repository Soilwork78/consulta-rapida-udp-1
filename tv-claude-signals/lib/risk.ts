import type { ClaudeDecision } from "./schema.js";

export interface RiskConfig {
  accountSize: number; // capital de la cuenta demo
  riskPct: number; // % del capital arriesgado por operación (p. ej. 1)
  minRR: number; // relación beneficio/riesgo mínima hacia TP1
}

export interface FinalPlan extends ClaudeDecision {
  rr1: number | null;
  rr2: number | null;
  risk_amount: number | null;
  units: number | null;
  overridden: string | null; // por qué el código anuló la decisión de Claude
}

/**
 * Reglas deterministas que el LLM NO puede saltarse:
 * - SL y TP del lado correcto de la entrada.
 * - R:R hacia TP1 >= minRR.
 * - Tamaño de posición calculado aquí (riesgo fijo), nunca por el modelo.
 */
export function applyRisk(d: ClaudeDecision, cfg: RiskConfig): FinalPlan {
  const base: FinalPlan = { ...d, rr1: null, rr2: null, risk_amount: null, units: null, overridden: null };
  if (d.decision === "STAY_OUT") return base;

  const long = d.decision === "LONG";
  const risk = long ? d.entry - d.stop_loss : d.stop_loss - d.entry;
  const reward1 = long ? d.take_profit_1 - d.entry : d.entry - d.take_profit_1;
  const reward2 = long ? d.take_profit_2 - d.entry : d.entry - d.take_profit_2;

  const out = (why: string): FinalPlan => ({ ...base, decision: "STAY_OUT", overridden: why });

  if (!(risk > 0)) return out("Stop-loss del lado equivocado de la entrada");
  if (!(reward1 > 0) || !(reward2 > 0)) return out("Take-profit del lado equivocado de la entrada");

  const rr1 = reward1 / risk;
  const rr2 = reward2 / risk;
  if (rr1 < cfg.minRR) return out(`R:R hacia TP1 = ${rr1.toFixed(2)} < mínimo ${cfg.minRR}`);

  const riskAmount = (cfg.accountSize * cfg.riskPct) / 100;
  const units = riskAmount / risk;

  return {
    ...base,
    rr1: round(rr1, 2),
    rr2: round(rr2, 2),
    risk_amount: round(riskAmount, 2),
    units: round(units, 4),
  };
}

const round = (x: number, n: number) => Math.round(x * 10 ** n) / 10 ** n;
