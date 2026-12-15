import type { Leaderboard, LeaderboardRow } from "./types.ts";
import { fetchArxivHtml, parseLtxTables, firstNum, guardSnapshot, isRefRow, round } from "../lib/boards/np-ax6-tables.ts";

const ARXIV = "2603.06680";

export default {
  benchmark: "vb",
  static: "paper",
  url: `https://arxiv.org/abs/${ARXIV}`,
  feed: `https://arxiv.org/html/${ARXIV}`,
  terms: `Static paper results from Visual Blindspots / VB (arXiv:${ARXIV}) HTML Table 2.`,
  headline: "VB headline composite Final score (%) across 300 visual theory-of-mind and perspective-taking items from Table 2 (reported proportions scaled to percent), with CAA, MEFR, and ToMAcc in stats.",
  stats: {
    caa: { name: "Cost-Adjusted Accuracy (CAA)", unit: "%", better: "higher" },
    mefr: { name: "MEFR", unit: "%", better: "higher" },
    tomAcc: { name: "ToM Accuracy", unit: "%", better: "higher" },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV);
    const t = parseLtxTables(html).find((x) => /Table 2\b/i.test(x.caption) && /Headline results on VB/i.test(x.caption));
    if (!t) throw new Error("vb: Table 2 not found");
    const toPct = (v: number) => round(v <= 1 ? v * 100 : v, 1);
    const rows: LeaderboardRow[] = [];
    for (const r of t.rows.slice(1)) {
      const name = (r[0] ?? "").trim();
      if (!name || isRefRow(name)) continue;
      const fin = firstNum(r[1]);
      if (fin === undefined) continue;
      const metrics: Record<string, number> = {};
      const caa = firstNum(r[2]); if (caa !== undefined) metrics.caa = toPct(caa);
      const mefr = firstNum(r[5]); if (mefr !== undefined) metrics.mefr = toPct(mefr);
      const tom = firstNum(r[7]); if (tom !== undefined) metrics.tomAcc = toPct(tom);
      rows.push({ model: guardSnapshot(name), score: toPct(fin), ...(Object.keys(metrics).length ? { metrics } : {}) });
    }
    if (rows.length < 8) throw new Error(`vb: expected >=8 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
