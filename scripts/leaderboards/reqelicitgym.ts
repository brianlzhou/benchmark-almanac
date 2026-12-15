import type { Leaderboard, LeaderboardRow } from "./types.ts";
import { fetchArxivHtml, parseLtxTables, firstNum, guardSnapshot, isRefRow, round } from "../lib/boards/np-ax6-tables.ts";

const ARXIV = "2602.18306";

export default {
  benchmark: "reqelicitgym",
  static: "paper",
  url: `https://arxiv.org/abs/${ARXIV}`,
  feed: `https://arxiv.org/html/${ARXIV}`,
  terms: `Static paper results from ReqElicitGym (arXiv:${ARXIV}) HTML Table 4.`,
  headline: "ReqElicitGym Turn-Discounted Key Question Rate (TKQR %) under Non-CoT and CoT prompting across requirement elicitation interviews from Table 4 (reported proportions scaled to percent), with IRE and turns in stats.",
  stats: {
    ire: { name: "Implicit Requirement Elicitation Ratio", unit: "%", better: "higher" },
    turns: { name: "Average Turns", unit: "count", better: "lower" },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV);
    const t = parseLtxTables(html).find((x) => /Table 4\b/i.test(x.caption) && /interview competence/i.test(x.caption));
    if (!t) throw new Error("reqelicitgym: Table 4 not found");
    const toPct = (v: number) => round(v <= 1 ? v * 100 : v, 1);
    const rows: LeaderboardRow[] = [];
    for (const r of t.rows.slice(2)) {
      const raw = (r[0] ?? "").trim();
      if (!raw || isRefRow(raw)) continue;
      const model = /^Qwen3\s+235B$/i.test(raw) ? "Qwen3-235B-A22B" : guardSnapshot(raw);
      const configs: [string, number, number, number][] = [
        ["non-cot", 5, 3, 1],
        ["cot", 6, 4, 2],
      ];
      for (const [setting, tkIdx, ireIdx, trIdx] of configs) {
        const tk = firstNum(r[tkIdx]);
        if (tk === undefined) continue;
        const metrics: Record<string, number> = {};
        const ire = firstNum(r[ireIdx]); if (ire !== undefined) metrics.ire = toPct(ire);
        const tr = firstNum(r[trIdx]); if (tr !== undefined) metrics.turns = round(tr, 2);
        rows.push({ model, setting, score: toPct(tk), metrics });
      }
    }
    if (rows.length < 14) throw new Error(`reqelicitgym: expected >=14 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
