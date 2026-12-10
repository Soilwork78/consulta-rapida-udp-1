import { describe, it, expect } from "vitest";
import { applyRisk } from "../lib/risk.js";
import type { ClaudeDecision } from "../lib/schema.js";

const cfg = { accountSize: 10000, riskPct: 1, minRR: 1.5 };
const long: ClaudeDecision = {
  decision: "LONG", confidence: "medium",
  entry: 25710, stop_loss: 25650, take_profit_1: 25820, take_profit_2: 25940,
  reasons: [], risks: [],
};

describe("applyRisk", () => {
  it("acepta un LONG válido y calcula tamaño", () => {
    const p = applyRisk(long, cfg);
    expect(p.decision).toBe("LONG");
    expect(p.rr1).toBeCloseTo(1.83, 2);
    expect(p.risk_amount).toBe(100);
    expect(p.units).toBeCloseTo(100 / 60, 3);
  });
  it("anula un LONG con stop sobre la entrada", () => {
    const p = applyRisk({ ...long, stop_loss: 25720 }, cfg);
    expect(p.decision).toBe("STAY_OUT");
    expect(p.overridden).toMatch(/Stop-loss/);
  });
  it("anula si el R:R es insuficiente", () => {
    const p = applyRisk({ ...long, take_profit_1: 25750 }, cfg);
    expect(p.decision).toBe("STAY_OUT");
    expect(p.overridden).toMatch(/R:R/);
  });
  it("valida un SHORT al revés", () => {
    const p = applyRisk({ ...long, decision: "SHORT", stop_loss: 25770, take_profit_1: 25600, take_profit_2: 25500 }, cfg);
    expect(p.decision).toBe("SHORT");
    expect(p.rr1).toBeCloseTo(110 / 60, 2);
  });
  it("deja pasar STAY_OUT sin tocar", () => {
    expect(applyRisk({ ...long, decision: "STAY_OUT" }, cfg).overridden).toBeNull();
  });
});
