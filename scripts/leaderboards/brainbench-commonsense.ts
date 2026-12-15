import type { Leaderboard, LeaderboardRow } from "./types.ts";
import { fetchArxivHtml, parseLtxTables, firstNum, guardSnapshot, isRefRow, round } from "../lib/boards/np-ax6-tables.ts";

const ARXIV = "2603.14761";

export default {
  benchmark: "brainbench-commonsense",
  static: "paper",
  url: `https://arxiv.org/abs/${ARXIV}`,
  feed: `https://arxiv.org/html/${ARXIV}`,
  terms: `Static paper results from BrainBench Commonsense (arXiv:${ARXIV}) HTML Table 3.`,
  headline: "BrainBench English commonsense reasoning accuracy (%) across 300 questions from Table 3, with 10-run consistency in stats.",
  stats: {
    consistency: { name: "10-Run Consistency", unit: "%", better: "higher" },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV);
    const t = parseLtxTables(html).find((x) => /Table 3\b/i.test(x.caption) && /BrainBench/i.test(x.caption));
    if (!t) throw new Error("brainbench-commonsense: Table 3 not found");
    const rows: LeaderboardRow[] = [];
    for (const r of t.rows.slice(1)) {
      const raw = (r[1] ?? "").trim();
      if (!raw || isRefRow(raw)) continue;
      const acc = firstNum(r[2]);
      if (acc === undefined) continue;
      let model = raw;
      let setting: string | undefined;
      if (/\s+Think$/i.test(raw)) { model = raw.replace(/\s+Think$/i, "").trim(); setting = "thinking"; }
      const cons = firstNum(r[3]);
      rows.push({
        model: guardSnapshot(model),
        score: round(acc, 1),
        ...(setting ? { setting } : {}),
        ...(cons !== undefined ? { metrics: { consistency: round(cons, 1) } } : {}),
      });
    }
    if (rows.length < 8) throw new Error(`brainbench-commonsense: expected >=8 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
