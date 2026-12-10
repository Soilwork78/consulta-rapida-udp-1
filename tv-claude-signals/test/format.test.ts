import { it, expect } from "vitest";
import { formatMessage } from "../lib/notify.js";
import { applyRisk } from "../lib/risk.js";
import { AlertPayload } from "../lib/schema.js";
import { sample } from "./sample.js";

it("arma el mensaje de Telegram", () => {
  const p = AlertPayload.parse(sample);
  const plan = applyRisk(
    { decision: "LONG", confidence: "high", entry: 25710, stop_loss: 25650, take_profit_1: 25820, take_profit_2: 25940, reasons: ["a"], risks: ["b"] },
    { accountSize: 10000, riskPct: 1, minRR: 1.5 },
  );
  const msg = formatMessage(p, plan);
  expect(msg).toContain("🟢 LONG — NAS100 15");
  expect(msg).toContain("TP1: 25820  (R:R 1.83)");
  expect(msg).toContain("Cuenta demo");
});
