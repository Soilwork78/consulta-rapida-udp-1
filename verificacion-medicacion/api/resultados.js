import { list } from "@vercel/blob";

export default async function handler(req, res) {
  const key = process.env.RESULTS_KEY;
  if (!key || req.query.k !== key) return res.status(401).json({ error: "No autorizado" });

  const blobs = [];
  let cursor;
  do {
    const r = await list({ prefix: "respuestas/", cursor, limit: 1000 });
    blobs.push(...r.blobs);
    cursor = r.hasMore ? r.cursor : undefined;
  } while (cursor);

  const rows = (await Promise.all(
    blobs.map((b) => fetch(b.url).then((r) => r.json()).catch(() => null))
  )).filter(Boolean).sort((a, b) => String(a.ts).localeCompare(String(b.ts)));

  res.setHeader("Cache-Control", "no-store");
  return res.status(200).json({ n: rows.length, rows });
}
