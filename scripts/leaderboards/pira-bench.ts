import type { Leaderboard, LeaderboardRow } from "./types.ts";
import { fetchArxivHtml, parseLtxTables, firstNum, guardSnapshot, isRefRow, round } from "../lib/boards/np-ax6-tables.ts";

const ARXIV = "2603.08013";

export default {
  benchmark: "pira-bench",
  static: "paper",
  harnesses: "system",
  reference: ["Naive"],
  url: `https://arxiv.org/abs/${ARXIV}`,
  feed: `https://arxiv.org/html/${ARXIV}`,
  terms: `Static paper results from PIRA-Bench (arXiv:${ARXIV}) HTML Table 1.`,
  headline: "PIRA-Bench final proactive intent recognition score (S_final %) combining detection F1 and normalized false-positive penalty across Naive and PIRF frameworks from Table 1.",
  stats: {
    f1Avg: { name: "Average Intent F1", unit: "%", better: "higher" },
    fpsNorm: { name: "Normalized False Positive Score", unit: "%", better: "higher" },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV);
    const t = parseLtxTables(html).find((x) => /Table 1\b/i.test(x.caption) && /PIRA-Bench/i.test(x.caption));
    if (!t) throw new Error("pira-bench: Table 1 not found");
    const rows: LeaderboardRow[] = [];
    let curMethod = "";
    for (const r of t.rows.slice(1)) {
      const m = (r[0] ?? "").trim();
      if (m) curMethod = m;
      if (/^Human$/i.test(curMethod)) continue;
      const model = (r[1] ?? "").trim();
      if (!model || model === "-" || isRefRow(model)) continue;
      const sFinal = firstNum(r[6]);
      if (sFinal === undefined) continue;
      const metrics: Record<string, number> = {};
      const f1 = firstNum(r[4]); if (f1 !== undefined) metrics.f1Avg = round(f1, 2);
      const fps = firstNum(r[5]); if (fps !== undefined) metrics.fpsNorm = round(fps, 2);
      rows.push({
        model: guardSnapshot(model),
        harness: curMethod,
        score: round(sFinal, 2),
        metrics,
      });
    }
    if (rows.length < 8) throw new Error(`pira-bench: expected >=8 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
