import type { Leaderboard, LeaderboardRow } from "./types.ts";
import { fetchArxivHtml, parseLtxTables, firstNum, guardSnapshot, isRefRow, round } from "../lib/boards/np-ax6-tables.ts";

const ARXIV = "2603.04738";

export default {
  benchmark: "if-rewardbench",
  static: "paper",
  url: `https://arxiv.org/abs/${ARXIV}`,
  feed: `https://arxiv.org/html/${ARXIV}`,
  terms: `Static paper results from IF-RewardBench (arXiv:${ARXIV}) HTML Table 3.`,
  headline: "IF-RewardBench constraint verification positive-class F1 (%) averaged across Single-Turn, Multi-Turn, and System-Prompt splits from Table 3 (reported proportions scaled to percent), with negative-class F1 and Kendall tau-b in stats.",
  parts: {
    singleTurn: "Single-Turn P-F1",
    multiTurn: "Multi-Turn P-F1",
    systemPrompt: "System-Prompt P-F1",
  },
  stats: {
    negF1: { name: "Average Negative-Class F1", unit: "%", better: "higher" },
    kendallTau: { name: "Average Kendall tau-b", unit: "score", better: "higher" },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV);
    const t = parseLtxTables(html).find((x) => /Table 3\b/i.test(x.caption) && /P-F1/i.test(x.caption));
    if (!t) throw new Error("if-rewardbench: Table 3 not found");
    const toPct = (v: number) => round(v <= 1 ? v * 100 : v, 1);
    const rows: LeaderboardRow[] = [];
    for (const r of t.rows.slice(2)) {
      const name = (r[0] ?? "").trim();
      if (!name || isRefRow(name) || /prompted as judge/i.test(name)) continue;
      const pAvg = firstNum(r[10]);
      if (pAvg === undefined) continue;
      const metrics: Record<string, number> = {};
      const st = firstNum(r[1]); if (st !== undefined) metrics.singleTurn = toPct(st);
      const mt = firstNum(r[4]); if (mt !== undefined) metrics.multiTurn = toPct(mt);
      const sp = firstNum(r[7]); if (sp !== undefined) metrics.systemPrompt = toPct(sp);
      const nf = firstNum(r[11]); if (nf !== undefined) metrics.negF1 = toPct(nf);
      const tau = firstNum(r[12]); if (tau !== undefined) metrics.kendallTau = round(tau, 3);
      rows.push({ model: guardSnapshot(name), score: toPct(pAvg), ...(Object.keys(metrics).length ? { metrics } : {}) });
    }
    if (rows.length < 10) throw new Error(`if-rewardbench: expected >=10 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
