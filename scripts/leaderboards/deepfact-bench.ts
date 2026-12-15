import type { Leaderboard, LeaderboardRow } from "./types.ts";
import { fetchArxivHtml, parseLtxTables, firstNum, guardSnapshot, isRefRow, round } from "../lib/boards/np-ax6-tables.ts";

const ARXIV = "2603.05912";

export default {
  benchmark: "deepfact-bench",
  static: "paper",
  harnesses: "system",
  url: `https://arxiv.org/abs/${ARXIV}`,
  feed: `https://arxiv.org/html/${ARXIV}`,
  terms: `Static paper results from DeepFact-Bench (arXiv:${ARXIV}) HTML Table 2.`,
  headline: "DeepFact-Bench claim-level fact-checking accuracy (%) across verification systems and backbone LLMs from Table 2, with F1, precision, and recall in stats.",
  stats: {
    f1: { name: "F1", unit: "%", better: "higher" },
    precision: { name: "Precision", unit: "%", better: "higher" },
    recall: { name: "Recall", unit: "%", better: "higher" },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV);
    const t = parseLtxTables(html).find((x) => /Table 2\b/i.test(x.caption) && /DeepFact-Bench/i.test(x.caption));
    if (!t) throw new Error("deepfact-bench: Table 2 not found");
    const rows: LeaderboardRow[] = [];
    for (const r of t.rows.slice(2)) {
      const harness = (r[0] ?? "").trim();
      const backbone = (r[1] ?? "").trim();
      if (!harness || !backbone || isRefRow(harness) || /Main Results|Model Ablations/i.test(harness)) continue;
      const acc = firstNum(r[2]);
      if (acc === undefined) continue;
      const metrics: Record<string, number> = {};
      const f1 = firstNum(r[3]); if (f1 !== undefined) metrics.f1 = round(f1, 1);
      const pr = firstNum(r[4]); if (pr !== undefined) metrics.precision = round(pr, 1);
      const rc = firstNum(r[5]); if (rc !== undefined) metrics.recall = round(rc, 1);
      rows.push({
        model: guardSnapshot(backbone),
        harness,
        score: round(acc, 1),
        ...(Object.keys(metrics).length ? { metrics } : {}),
      });
    }
    if (rows.length < 10) throw new Error(`deepfact-bench: expected >=10 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
