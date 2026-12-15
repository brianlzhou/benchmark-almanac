import type { Leaderboard, LeaderboardRow } from "./types.ts";
import { fetchArxivHtml, parseLtxTables, firstNum, guardSnapshot, isRefRow, round } from "../lib/boards/np-ax6-tables.ts";

const ARXIV = "2603.12147";

export default {
  benchmark: "egointent",
  static: "paper",
  url: `https://arxiv.org/abs/${ARXIV}`,
  feed: `https://arxiv.org/html/${ARXIV}`,
  terms: `Static paper results from EgoIntent (arXiv:${ARXIV}) HTML Table 1.`,
  headline: "EgoIntent reference-based overall semantic score (%) across 3,014 egocentric human intent instances from Table 1, with Local, Procedural, and Next intent scores in parts.",
  parts: {
    local: "Local intent",
    procedural: "Procedural intent",
    next: "Next intent",
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV);
    const t = parseLtxTables(html).find((x) => /Table 1\b/i.test(x.caption) && /EgoIntent/i.test(x.caption));
    if (!t) throw new Error("egointent: Table 1 not found");
    const rows: LeaderboardRow[] = [];
    for (const r of t.rows.slice(2)) {
      const name = (r[0] ?? "").trim();
      if (!name || isRefRow(name) || /MLLMs$/i.test(name)) continue;
      const ov = firstNum(r[4]);
      if (ov === undefined) continue;
      const metrics: Record<string, number> = {};
      const l = firstNum(r[1]); if (l !== undefined) metrics.local = round(l, 2);
      const p = firstNum(r[2]); if (p !== undefined) metrics.procedural = round(p, 2);
      const n = firstNum(r[3]); if (n !== undefined) metrics.next = round(n, 2);
      rows.push({ model: guardSnapshot(name), score: round(ov, 2), ...(Object.keys(metrics).length ? { metrics } : {}) });
    }
    if (rows.length < 12) throw new Error(`egointent: expected >=12 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
