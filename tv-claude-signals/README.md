# TradingView → Claude → Telegram (solo educativo)

> **No es recomendación de inversión.** Úsalo **solo en cuenta demo**, al menos 4–8 semanas, antes de pensar en dinero real.

## Qué hace

```
TradingView (Pine Script)  ──alerta JSON──▶  Vercel /api/webhook  ──▶  Claude (filtro)
      puntaje 0–100 con                      responde 200 al tiro       LONG / SHORT / STAY_OUT
      reglas fijas                           y sigue en segundo plano         │
                                                                              ▼
                                Reglas de riesgo en código (no el LLM) ──▶ Telegram + Google Sheets
```

1. **`pine/claude_signal.pine`**: mide velas (cuerpo, mechas), patrones (envolvente, martillo, estrella fugaz, doji), tendencia con EMA 20/50, tendencia en temporalidad superior, estructura HH/HL, RSI, volumen, ATR y máximo/mínimo del día anterior. Puntúa 0–100 y **solo alerta sobre el umbral**. Dibuja entrada, SL, TP1 y TP2.
2. **`api/webhook.ts`**: valida el secreto y el formato, responde de inmediato (TradingView corta a ~3 s) y analiza con `waitUntil`.
3. **`lib/analyze.ts`**: Claude actúa como **filtro escéptico**: por defecto STAY_OUT. Salida estructurada (JSON validado con Zod). Confianza cualitativa, **sin probabilidades inventadas**.
4. **`lib/risk.ts`**: reglas que el modelo no puede saltarse: SL/TP del lado correcto, R:R mínimo hacia TP1 y tamaño de posición por riesgo fijo (% de la cuenta).
5. **`lib/notify.ts`**: mensaje a Telegram y fila opcional en Google Sheets.

## Puesta en marcha

### 1. Telegram
1. Habla con **@BotFather** → `/newbot` → guarda el *token*.
2. Escríbele cualquier cosa a tu bot y abre `https://api.telegram.org/bot<TOKEN>/getUpdates` → copia `chat.id`.

### 2. Vercel
1. *Add New Project* → importa este repositorio → **Root Directory: `tv-claude-signals`** → Framework: *Other*.
2. *Settings → Environment Variables* (ver `.env.example`):
   - `ANTHROPIC_API_KEY`: de console.anthropic.com
   - `WEBHOOK_SECRET`: una frase larga y aleatoria
   - `TELEGRAM_BOT_TOKEN`, `TELEGRAM_CHAT_ID`
   - opcionales: `CLAUDE_MODEL` (por defecto `claude-opus-5-5`; `claude-fable-5-2` cuesta el doble), `CLAUDE_EFFORT` (`low`/`medium`/`high`), `ACCOUNT_SIZE`, `RISK_PCT`, `MIN_RR`, `SHEETS_WEBHOOK_URL`
3. *Deploy*. Tu URL queda como `https://<proyecto>.vercel.app/api/webhook`.

### 3. TradingView (los webhooks requieren plan pagado)
1. *Pine Editor* → pega `pine/claude_signal.pine` → *Add to chart*.
2. En la configuración del indicador, pon el mismo `WEBHOOK_SECRET`.
3. *Crear alerta* → Condición: **Claude Signal → "Any alert() function call"** → pestaña *Notifications* → **Webhook URL** = tu URL de Vercel.

### 4. (Opcional) Registro en Google Sheets
Sigue las instrucciones de `sheets/registro.gs`. Agrega a mano la columna "resultado" (TP1, TP2, SL, no activada) para medir.

## Prueba rápida sin TradingView

```bash
curl -X POST https://<proyecto>.vercel.app/api/webhook -H 'content-type: application/json' -d @test/sample.json
```
(Cambia `secret` en `test/sample.json` por tu `WEBHOOK_SECRET`. Gasta una llamada real a Claude.)

## Desarrollo

```bash
npm install
npm run typecheck
npm test
```

## Costo aproximado
Con `claude-opus-5-5` y esfuerzo `medium`: del orden de **US$0,02–0,06 por señal** (estimación; revisa el consumo real en la consola de Anthropic y en la columna de tokens del registro). En temporalidades cortas y muchos activos, sube rápido.

## Cómo saber si sirve (lo importante)
1. **Primero el indicador solo**: mira las señales históricas en el gráfico o pásalo a `strategy()` para backtest. Si el puntaje no tiene valor, Claude no lo arregla.
2. **Luego en paralelo**: registra todas las señales (Claude dice LONG/SHORT y también las STAY_OUT) y anota el resultado.
3. Compara tras ≥ 50–100 señales: ¿las aceptadas por Claude rinden mejor que las rechazadas? Si no, **Claude sobra**.

## Limitaciones conocidas
- Un LLM no es determinista: la misma señal puede recibir respuestas distintas.
- El Pine Script no fue compilado aquí (no hay compilador fuera de TradingView); si el editor marca un error, revisa la línea indicada.
- Mercados sin volumen (algunos CFD/FX) dejan el volumen en "Normal".
