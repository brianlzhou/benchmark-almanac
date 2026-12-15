import type { Leaderboard, LeaderboardRow } from "./types.ts";
import { fetchArxivHtml, parseLtxTables, firstNum, guardSnapshot, isRefRow, round } from "../lib/boards/np-ax6-tables.ts";

const ARXIV = "2602.04482";

export default {
  benchmark: "proagentbench",
  static: "paper",
  url: `https://arxiv.org/abs/${ARXIV}`,
  feed: `https://arxiv.org/html/${ARXIV}`,
  terms: `Static paper results from ProAgentBench (arXiv:${ARXIV}) HTML Table 2.`,
  headline: "ProAgentBench proactive assistance trigger accuracy (When to Assist %) across Zero-shot, CoT, and Self-Consistency prompting from Table 2, with F1 and intent accuracy in stats.",
  stats: {
    f1: { name: "When to Assist F1", unit: "%", better: "higher" },
    intentAcc: { name: "How to Assist Intent Accuracy", unit: "%", better: "higher" },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV);
    const t = parseLtxTables(html).find((x) => /Table 2\b/i.test(x.caption) && /When to Assist/i.test(x.caption));
    if (!t) throw new Error("proagentbench: Table 2 not found");
    const rows: LeaderboardRow[] = [];
    let open: boolean | undefined;
    for (const r of t.rows.slice(2)) {
      const model = (r[0] ?? "").trim();
      if (model === 'Open-Source Models') open = true;
      if (model === 'Closed-Source Models') open = false;
      const method = (r[1] ?? "").trim();
      if (!model || !method || isRefRow(model) || /Models$/i.test(model)) continue;
      const acc = firstNum(r[2]);
      if (acc === undefined) continue;
      const metrics: Record<string, number> = {};
      const f1 = firstNum(r[5]); if (f1 !== undefined) metrics.f1 = round(f1, 1);
      const ia = firstNum(r[6]); if (ia !== undefined) metrics.intentAcc = round(ia, 1);
      rows.push({
        model: guardSnapshot(model),
        ...(open !== undefined ? { open } : {}),
        setting: method.toLowerCase(),
        score: round(acc, 1),
        metrics,
      });
    }
    if (rows.length < 15) throw new Error(`proagentbench: expected >=15 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
