import type { Leaderboard, LeaderboardRow } from "./types.ts";
import { cleanModel, findTable, firstNum, fetchHtml, parseLtxTables, round2 } from "../lib/boards/np-ax3-tables.ts";

const ARXIV = "2607.05202";

export default {
  benchmark: "evoagentbench",
  url: `https://arxiv.org/abs/${ARXIV}`,
  feed: `https://arxiv.org/html/${ARXIV}`,
  terms: `Vanilla base-model average task completion (%) across OpenClaw and Nanobot with self-evolution method comparisons from Table 3 of EvoAgentBench (arXiv:${ARXIV}).`,
  static: "paper",
  headline: "Vanilla base-model average completion (%) across 267 held-out tasks",
  parts: {
    openClaw: { name: "OpenClaw Avg" },
    nanobot: { name: "Nanobot Avg" },
  },
  stats: {
    anchorAvg: { name: "Anchor Avg", unit: "%" },
    gepaAvg: { name: "GEPA Avg", unit: "%" },
    rbAvg: { name: "RB Avg", unit: "%" },
    mementoAvg: { name: "Memento Avg", unit: "%" },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchHtml(`https://arxiv.org/html/${ARXIV}`);
    const table = findTable(parseLtxTables(html), /^Table\s+3\b/i);
    const byModel = new Map<string, { score: number; metrics: Record<string, number> }>();
    let cur = "";
    for (const r of table.rows.slice(2)) {
      const c0 = cleanModel(r[0]);
      const avg = firstNum(r[9]);
      if (c0 && avg == null) {
        cur = c0 === "Qwen3.5-397B" ? "Qwen3.5-397B-A17B" : c0;
        if (!byModel.has(cur)) byModel.set(cur, { score: 0, metrics: {} });
        continue;
      }
      if (!cur || avg == null) continue;
      const rec = byModel.get(cur)!;
      if (c0 === "Vanilla") {
        rec.score = avg;
        const oc = [1, 2, 3, 4].map((i) => firstNum(r[i])).filter((v): v is number => v != null);
        const nb = [5, 6, 7, 8].map((i) => firstNum(r[i])).filter((v): v is number => v != null);
        if (oc.length === 4) rec.metrics.openClaw = round2(oc.reduce((a, b) => a + b, 0) / 4);
        if (nb.length === 4) rec.metrics.nanobot = round2(nb.reduce((a, b) => a + b, 0) / 4);
      } else if (/Anchor/i.test(c0)) {
        rec.metrics.anchorAvg = avg;
      } else if (/GEPA/i.test(c0)) {
        rec.metrics.gepaAvg = avg;
      } else if (/\bRB\b/.test(c0)) {
        rec.metrics.rbAvg = avg;
      } else if (/Memento/i.test(c0)) {
        rec.metrics.mementoAvg = avg;
      }
    }
    return [...byModel.entries()]
      .filter(([, v]) => v.score > 0)
      .map(([model, v]) => ({ model, score: v.score, metrics: v.metrics }));
  },
} satisfies Leaderboard;
