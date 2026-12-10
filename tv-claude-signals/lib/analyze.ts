import Anthropic from "@anthropic-ai/sdk";
import { betaZodOutputFormat } from "@anthropic-ai/sdk/helpers/beta/zod";
import { ClaudeDecision, type AlertPayload } from "./schema.js";

const SYSTEM = `Eres un analista técnico prudente que revisa señales de un indicador de TradingView.
Recibes un JSON con las últimas velas, el patrón detectado, tendencia (temporalidad actual y superior),
estructura de mercado, RSI, volumen, ATR, máximo y mínimo del día anterior, y un plan mecánico
(entrada, stop-loss, TP1, TP2) calculado por el indicador.

Tu trabajo es actuar como FILTRO, no como generador de operaciones:
- Responde STAY_OUT salvo que la evidencia sea consistente. STAY_OUT es la respuesta por defecto.
- Desconfía de señales contra la tendencia superior, en rango, con volumen débil, o con la entrada
  pegada al máximo/mínimo del día anterior (posible rechazo).
- Si aceptas, puedes ajustar entrada, stop y objetivos, pero el stop debe quedar detrás de una zona
  lógica (mecha, mínimo/máximo reciente) y nunca más cerca que 0,5 ATR.
- No inventes datos que no estén en el JSON. No predigas noticias ni fundamentales.
- No entregues probabilidades numéricas: la confianza es cualitativa (low, medium, high).
- reasons y risks: frases breves en español, máximo 4 cada una.
- Si decides STAY_OUT, copia en entry/stop_loss/take_profit los valores del plan mecánico.`;

export interface AnalyzeResult {
  decision: ClaudeDecision;
  model: string;
  stopReason: string | null;
  usage: { input: number; output: number };
}

export async function analyze(payload: AlertPayload, client = new Anthropic()): Promise<AnalyzeResult> {
  const { secret: _omit, ...data } = payload; // nunca enviamos el secreto al modelo

  const response = await client.beta.messages.parse({
    model: process.env.CLAUDE_MODEL || "claude-opus-5-5",
    max_tokens: 16000,
    betas: ["server-side-fallback-2026-07-01"],
    fallbacks: "default",
    system: SYSTEM,
    output_config: {
      effort: (process.env.CLAUDE_EFFORT as "low" | "medium" | "high" | undefined) || "medium",
      format: betaZodOutputFormat(ClaudeDecision),
    },
    messages: [
      {
        role: "user",
        content: `Señal del indicador:\n\`\`\`json\n${JSON.stringify(data, null, 2)}\n\`\`\``,
      },
    ],
  });

  if (response.stop_reason === "refusal" || !response.parsed_output) {
    throw new Error(`Claude no devolvió una decisión válida (stop_reason=${response.stop_reason})`);
  }

  return {
    decision: response.parsed_output,
    model: response.model,
    stopReason: response.stop_reason,
    usage: { input: response.usage.input_tokens, output: response.usage.output_tokens },
  };
}
