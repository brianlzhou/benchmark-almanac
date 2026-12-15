import type { Leaderboard, LeaderboardRow } from "./types.ts";
import { fetchArxivHtml, parseLtxTables, firstNum, guardSnapshot, isRefRow, round } from "../lib/boards/np-ax7-tables.ts";

const ARXIV = "2511.20857";

export default {
  benchmark: "evo-memory",
  static: "paper",
  harnesses: "system",
  reference: ["Baseline"],
  url: `https://arxiv.org/abs/${ARXIV}`,
  feed: `https://arxiv.org/html/${ARXIV}`,
  terms: `Static paper results from Evo-Memory (arXiv:${ARXIV}, CC BY 4.0) HTML Table 4.`,
  headline: "Evo-Memory multi-turn embodied task stream average success rate (%) across AlfWorld, BabyAI, PDDL, and ScienceWorld from Table 4 (reported proportions scaled to percent), with average progress rate in stats.",
  parts: {
    alfWorld: "AlfWorld",
    babyAI: "BabyAI",
    pddl: "PDDL",
    scienceWorld: "ScienceWorld",
  },
  stats: {
    progress: { name: "Average Progress Rate", unit: "%", better: "higher" },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV);
    const t = parseLtxTables(html).find((x) => /Table 4\b/i.test(x.caption) && /AlfWorld, BabyAI, PDDL, ScienceWorld/i.test(x.caption));
    if (!t) throw new Error("evo-memory: Table 4 not found");

    const toPct = (v: number) => round(v <= 1 ? v * 100 : v, 1);
    const rows: LeaderboardRow[] = [];
    for (const r of t.rows.slice(2)) {
      const rawModel = (r[0] ?? "").trim();
      const method = (r[1] ?? "").trim();
      if (!rawModel || !method || isRefRow(rawModel)) continue;
      const avgS = firstNum(r[10]);
      if (avgS === undefined) continue;
      const metrics: Record<string, number> = {};
      const aw = firstNum(r[2]); if (aw !== undefined) metrics.alfWorld = toPct(aw);
      const ba = firstNum(r[4]); if (ba !== undefined) metrics.babyAI = toPct(ba);
      const pd = firstNum(r[6]); if (pd !== undefined) metrics.pddl = toPct(pd);
      const sw = firstNum(r[8]); if (sw !== undefined) metrics.scienceWorld = toPct(sw);
      const avgP = firstNum(r[11]); if (avgP !== undefined) metrics.progress = toPct(avgP);
      rows.push({
        model: guardSnapshot(rawModel),
        harness: method,
        score: toPct(avgS),
        metrics,
      });
    }

    if (rows.length < 40) throw new Error(`evo-memory: expected >=40 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
