import { z } from "zod";

/** Una vela resumida (las últimas 5 llegan desde Pine Script). */
export const Candle = z.object({
  o: z.number(),
  h: z.number(),
  l: z.number(),
  c: z.number(),
  v: z.number(),
});

/** Payload que envía la alerta de TradingView (ver pine/claude_signal.pine). */
export const AlertPayload = z.object({
  secret: z.string(),
  symbol: z.string(),
  tf: z.string(),
  time: z.number(), // ms epoch del cierre de la vela
  side: z.enum(["LONG", "SHORT"]), // dirección propuesta por las reglas del indicador
  score: z.number().min(0).max(100),
  open: z.number(),
  high: z.number(),
  low: z.number(),
  close: z.number(),
  body: z.number(),
  upper_wick: z.number(),
  lower_wick: z.number(),
  pattern: z.string(),
  trend: z.enum(["Uptrend", "Downtrend", "Range"]),
  htf_trend: z.enum(["Uptrend", "Downtrend", "Range"]),
  structure: z.string(), // HH/HL, LH/LL, Mixed
  rsi: z.number(),
  momentum: z.enum(["Strong", "Moderate", "Weak"]),
  volume: z.enum(["Rising", "Normal", "Falling"]),
  atr: z.number(),
  prev_day_high: z.number(),
  prev_day_low: z.number(),
  // Plan mecánico calculado por el indicador (ATR). Claude puede aceptarlo, ajustarlo o descartarlo.
  entry: z.number(),
  sl: z.number(),
  tp1: z.number(),
  tp2: z.number(),
  candles: z.array(Candle).min(1).max(10),
});
export type AlertPayload = z.infer<typeof AlertPayload>;

/** Lo que Claude debe devolver (structured output). */
export const ClaudeDecision = z.object({
  decision: z.enum(["LONG", "SHORT", "STAY_OUT"]),
  confidence: z.enum(["low", "medium", "high"]),
  entry: z.number(),
  stop_loss: z.number(),
  take_profit_1: z.number(),
  take_profit_2: z.number(),
  reasons: z.array(z.string()),
  risks: z.array(z.string()),
});
export type ClaudeDecision = z.infer<typeof ClaudeDecision>;
