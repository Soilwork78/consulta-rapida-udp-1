import { it, expect } from "vitest";
import { readFileSync } from "node:fs";
import { AlertPayload } from "../lib/schema.js";

it("test/sample.json cumple el esquema que envía el Pine Script", () => {
  const raw = JSON.parse(readFileSync(new URL("./sample.json", import.meta.url), "utf8"));
  expect(AlertPayload.safeParse(raw).success).toBe(true);
});
