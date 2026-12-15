import type { Leaderboard, LeaderboardRow } from "./types.ts";
import { fetchArxivHtml, parseLtxTables, firstNum, guardSnapshot, isRefRow, round } from "../lib/boards/np-ax6-tables.ts";

const ARXIV = "2601.06565";

export default {
  benchmark: "evm-questbench",
  static: "paper",
  url: `https://arxiv.org/abs/${ARXIV}`,
  feed: `https://arxiv.org/html/${ARXIV}`,
  terms: `Static paper results from EVM-QuestBench (arXiv:${ARXIV}) HTML Table 1.`,
  headline: "EVM-QuestBench normalized overall avg@5 score (%) out of 10,700 max points across 62 atomic and 45 composite EVM smart-contract tasks from Table 1, with efficiency percentage in stats.",
  parts: {
    atomic: "Atomic (62 tasks)",
    composite: "Composite (45 tasks)",
  },
  stats: {
    effPct: { name: "Execution Efficiency", unit: "%", better: "higher" },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV);
    const t = parseLtxTables(html).find((x) => /Table 1\b/i.test(x.caption) && /execution quality/i.test(x.caption));
    if (!t) throw new Error("evm-questbench: Table 1 not found");
    const rows: LeaderboardRow[] = [];
    for (const r of t.rows.slice(1)) {
      const raw = (r[1] ?? "").trim();
      if (!raw || isRefRow(raw)) continue;
      const tot = firstNum(r[4]);
      if (tot === undefined) continue;
      let model = raw;
      if (/^Qwen3-235B$/i.test(raw)) model = "Qwen3-235B-A22B";
      else if (/^Qwen3-30B$/i.test(raw)) model = "Qwen3-30B-A3B";
      else if (/^Qwen3-Coder-30B$/i.test(raw)) model = "Qwen3-Coder-30B-A3B";
      else if (/^Qwen3-Coder$/i.test(raw)) model = "Qwen3-Coder (size unspecified)";
      const metrics: Record<string, number> = {};
      const at = firstNum(r[2]); if (at !== undefined) metrics.atomic = round((at / 6200) * 100, 1);
      const co = firstNum(r[3]); if (co !== undefined) metrics.composite = round((co / 4500) * 100, 1);
      const ef = firstNum(r[12]); if (ef !== undefined) metrics.effPct = round(ef, 1);
      rows.push({ model: guardSnapshot(model), score: round((tot / 10700) * 100, 2), metrics });
    }
    if (rows.length < 18) throw new Error(`evm-questbench: expected >=18 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
