import type { Leaderboard, LeaderboardRow } from "./types.ts";
import { fetchArxivHtml, parseLtxTables, firstNum, guardSnapshot, isRefRow, round } from "../lib/boards/np-ax6-tables.ts";

const ARXIV = "2601.20335";

export default {
  benchmark: "mobilebench-ol",
  static: "paper",
  url: `https://arxiv.org/abs/${ARXIV}`,
  feed: `https://arxiv.org/html/${ARXIV}`,
  terms: `Static paper results from MobileBench-OL (arXiv:${ARXIV}) HTML Table 5.`,
  headline: "MobileBench-OL unweighted mean task success rate (SR %) across Base, Long-Tail, Long-Horizon, GUI-Reasoning, and Noise-Robust mobile GUI evaluation suites from Table 5.",
  parts: {
    base: "Base SR",
    longTail: "Long-Tail SR",
    longHorizon: "Long-Horizon SR",
    guiReasoning: "GUI-Reasoning SR",
    noiseRobust: "Noise-Robust SR",
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV);
    const t = parseLtxTables(html).find((x) => /Table 5\b/i.test(x.caption) && /MobileBench-OL/i.test(x.caption));
    if (!t) throw new Error("mobilebench-ol: Table 5 not found");
    const keys = ["base", "longTail", "longHorizon", "guiReasoning", "noiseRobust"];
    const cols = [1, 3, 5, 7, 9];
    const rows: LeaderboardRow[] = [];
    for (const r of t.rows.slice(2)) {
      const raw = (r[0] ?? "").trim();
      if (!raw || isRefRow(raw)) continue;
      const vals = cols.map((c) => firstNum(r[c]));
      if (vals.some((v) => v === undefined)) continue;
      const nums = vals as number[];
      const metrics: Record<string, number> = {};
      keys.forEach((k, i) => { metrics[k] = round(nums[i], 2); });
      rows.push({
        model: guardSnapshot(raw),
        score: round(nums.reduce((a, b) => a + b, 0) / nums.length, 2),
        metrics,
      });
    }
    if (rows.length < 10) throw new Error(`mobilebench-ol: expected >=10 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
