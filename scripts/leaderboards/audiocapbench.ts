import type { Leaderboard, LeaderboardRow } from "./types.ts";
import { fetchArxivHtml, parseLtxTables, firstNum, guardSnapshot, isRefRow, round } from "../lib/boards/np-ax6-tables.ts";

const ARXIV = "2602.23649";

export default {
  benchmark: "audiocapbench",
  static: "paper",
  url: `https://arxiv.org/abs/${ARXIV}`,
  feed: `https://arxiv.org/html/${ARXIV}`,
  terms: `Static paper results from AudioCapBench (arXiv:${ARXIV}) HTML Table 1.`,
  headline: "AudioCapBench overall LLM-judge audio captioning score (%) across 1,000 samples from Table 1 (0 to 10 judge scores scaled to percent), with accuracy, completeness, and hallucination resistance in parts.",
  parts: {
    accuracy: "Accuracy",
    completeness: "Completeness",
    hallucination: "Hallucination Resistance",
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV);
    const t = parseLtxTables(html).find((x) => /Table 1\b/i.test(x.caption) && /AudioCapBench/i.test(x.caption));
    if (!t) throw new Error("audiocapbench: Table 1 not found");
    const rows: LeaderboardRow[] = [];
    for (const r of t.rows.slice(1)) {
      const raw = (r[1] ?? "").trim();
      if (!raw || isRefRow(raw)) continue;
      const ov = firstNum(r[5]);
      if (ov === undefined) continue;
      const metrics: Record<string, number> = {};
      const ac = firstNum(r[2]); if (ac !== undefined) metrics.accuracy = round(ac * 10, 1);
      const co = firstNum(r[3]); if (co !== undefined) metrics.completeness = round(co * 10, 1);
      const ha = firstNum(r[4]); if (ha !== undefined) metrics.hallucination = round(ha * 10, 1);
      rows.push({ model: guardSnapshot(raw), score: round(ov * 10, 1), metrics });
    }
    if (rows.length < 12) throw new Error(`audiocapbench: expected >=12 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
