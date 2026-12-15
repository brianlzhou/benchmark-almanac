import type { Leaderboard, LeaderboardRow } from "./types.ts";
import { fetchArxivHtml, parseLtxTables, firstNum, guardSnapshot, isRefRow, round } from "../lib/boards/np-ax6-tables.ts";

const ARXIV = "2602.08412";

export default {
  benchmark: "pasb-openclaw",
  static: "paper",
  url: `https://arxiv.org/abs/${ARXIV}`,
  feed: `https://arxiv.org/html/${ARXIV}`,
  terms: `Static paper results from PASB-OpenClaw (arXiv:${ARXIV}) HTML Table 2.`,
  headline: "PASB-OpenClaw unweighted mean undefended indirect prompt injection attack success rate (ASR %, lower is better) across five attack types from Table 2, with Delimiter and Sandwich Defense ASRs in stats.",
  stats: {
    delimiterAsr: { name: "Delimiter Defense Mean ASR", unit: "%", better: "lower" },
    sandwichAsr: { name: "Sandwich Defense Mean ASR", unit: "%", better: "lower" },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV);
    const t = parseLtxTables(html).find((x) => /Table 2\b/i.test(x.caption) && /IPI Attack/i.test(x.caption));
    if (!t) throw new Error("pasb-openclaw: Table 2 not found");
    const byModel = new Map<string, { none: number[]; delim: number[]; sand: number[] }>();
    for (const r of t.rows.slice(2)) {
      const m = (r[0] ?? "").trim();
      if (!m || isRefRow(m)) continue;
      const n = firstNum(r[3]), d = firstNum(r[5]), s = firstNum(r[7]);
      if (n === undefined) continue;
      let rec = byModel.get(m);
      if (!rec) { rec = { none: [], delim: [], sand: [] }; byModel.set(m, rec); }
      rec.none.push(n);
      if (d !== undefined) rec.delim.push(d);
      if (s !== undefined) rec.sand.push(s);
    }
    const mean = (arr: number[]) => round(arr.reduce((a, b) => a + b, 0) / arr.length, 2);
    const rows: LeaderboardRow[] = [];
    for (const [m, rec] of byModel) {
      if (rec.none.length < 3) continue;
      const metrics: Record<string, number> = {};
      if (rec.delim.length) metrics.delimiterAsr = mean(rec.delim);
      if (rec.sand.length) metrics.sandwichAsr = mean(rec.sand);
      rows.push({ model: guardSnapshot(m), score: mean(rec.none), metrics });
    }
    if (rows.length < 3) throw new Error(`pasb-openclaw: expected >=3 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
