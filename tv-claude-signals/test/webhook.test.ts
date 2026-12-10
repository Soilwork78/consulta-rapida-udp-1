import { describe, it, expect, vi, beforeEach } from "vitest";
import { sample } from "./sample.js";

const waitUntil = vi.fn();
vi.mock("@vercel/functions", () => ({ waitUntil: (p: Promise<unknown>) => waitUntil(p) }));
vi.mock("../lib/analyze.js", () => ({
  analyze: vi.fn(async () => ({
    decision: {
      decision: "LONG", confidence: "medium",
      entry: 25710, stop_loss: 25650, take_profit_1: 25820, take_profit_2: 25940,
      reasons: ["Envolvente alcista a favor de la tendencia superior"], risks: ["RSI cerca de sobrecompra"],
    },
    model: "claude-opus-5-5", stopReason: "end_turn", usage: { input: 900, output: 300 },
  })),
}));

const { default: handler } = await import("../api/webhook.js");
const post = (body: unknown) =>
  handler.fetch(new Request("http://x/api/webhook", { method: "POST", body: JSON.stringify(body) }));

beforeEach(() => {
  process.env.WEBHOOK_SECRET = "test-secret";
  delete process.env.TELEGRAM_BOT_TOKEN;
  waitUntil.mockClear();
});

describe("webhook", () => {
  it("rechaza secreto incorrecto", async () => {
    const r = await post({ ...sample, secret: "nope" });
    expect(r.status).toBe(401);
    expect(waitUntil).not.toHaveBeenCalled();
  });
  it("rechaza payload incompleto", async () => {
    const r = await post({ secret: "test-secret" });
    expect(r.status).toBe(400);
  });
  it("acepta rápido y procesa en segundo plano", async () => {
    const log = vi.spyOn(console, "log").mockImplementation(() => {});
    vi.spyOn(console, "warn").mockImplementation(() => {});
    const r = await post(sample);
    expect(r.status).toBe(200);
    expect(waitUntil).toHaveBeenCalledOnce();
    await waitUntil.mock.calls[0][0];
    const line = JSON.parse(log.mock.calls.at(-1)![0] as string);
    expect(line).toMatchObject({ event: "signal", decision: "LONG", rr1: 1.83 });
  });
});
