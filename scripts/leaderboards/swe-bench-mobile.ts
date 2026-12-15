import type { Leaderboard, LeaderboardRow } from "./types.ts";
import { fetchArxivHtml, parseLtxTables, firstNum, guardSnapshot, isRefRow, round } from "../lib/boards/np-ax6-tables.ts";

const ARXIV = "2602.09540";

export default {
  benchmark: "swe-bench-mobile",
  static: "paper",
  harnesses: "system",
  url: `https://arxiv.org/abs/${ARXIV}`,
  feed: `https://arxiv.org/html/${ARXIV}`,
  terms: `Static paper results from SWE-Bench Mobile (arXiv:${ARXIV}) HTML Table 5.`,
  headline: "SWE-Bench Mobile full task success rate (%) across 50 mobile software engineering tasks for agent-model pairs from Table 5, with test pass rate, per-task cost, and runtime in stats.",
  stats: {
    testPass: { name: "Test Pass Rate", unit: "%", better: "higher" },
    timeMin: { name: "Time per Task", unit: "minutes", better: "lower" },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV);
    const t = parseLtxTables(html).find((x) => /Table 5\b/i.test(x.caption) && /SWE-Bench Mobile/i.test(x.caption));
    if (!t) throw new Error("swe-bench-mobile: Table 5 not found");
    const rows: LeaderboardRow[] = [];
    for (const r of t.rows.slice(1)) {
      const harness = (r[0] ?? "").trim();
      const raw = (r[1] ?? "").trim();
      if (!harness || !raw || isRefRow(raw)) continue;
      const sr = firstNum(r[2]);
      if (sr === undefined) continue;
      const model = /^Claude Haiku$/i.test(raw) ? "Claude Haiku (version unspecified)" : guardSnapshot(raw);
      const cost = firstNum(r[4]);
      const metrics: Record<string, number> = {};
      const tp = firstNum(r[3]); if (tp !== undefined) metrics.testPass = round(tp, 1);
      const tm = firstNum(r[5]); if (tm !== undefined) metrics.timeMin = round(tm, 1);
      rows.push({
        model,
        harness,
        score: round(sr, 1),
        ...(cost !== undefined ? { cost: round(cost, 2) } : {}),
        metrics,
      });
    }
    if (rows.length < 20) throw new Error(`swe-bench-mobile: expected >=20 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
