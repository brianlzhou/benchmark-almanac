import type { Leaderboard, LeaderboardRow } from "./types.ts";
import { fetchArxivHtml, parseLtxTables, firstNum, guardSnapshot, isRefRow, round } from "../lib/boards/np-ax6-tables.ts";

const ARXIV = "2603.10303";

export default {
  benchmark: "rinobench",
  static: "paper",
  url: `https://arxiv.org/abs/${ARXIV}`,
  feed: `https://arxiv.org/html/${ARXIV}`,
  terms: `Static paper results from RinoBench (arXiv:${ARXIV}) HTML Table 3.`,
  headline: "RinoBench research-idea novelty judgment macro F1 (%) on the test set from Table 3, with rubric score MAE in stats.",
  stats: {
    mae: { name: "Novelty Score MAE", unit: "score", better: "lower" },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV);
    const t = parseLtxTables(html).find((x) => /Table 3\b/i.test(x.caption) && /novelty judgments/i.test(x.caption));
    if (!t) throw new Error("rinobench: Table 3 not found");
    const rows: LeaderboardRow[] = [];
    for (const r of t.rows.slice(3)) {
      const name = (r[0] ?? "").trim();
      if (!name || isRefRow(name) || /Models$/i.test(name)) continue;
      const f1 = firstNum(r[1]);
      if (f1 === undefined) continue;
      const mae = firstNum(r[7]);
      rows.push({
        model: guardSnapshot(name),
        score: round(f1, 1),
        ...(mae !== undefined ? { metrics: { mae: round(mae, 2) } } : {}),
      });
    }
    if (rows.length < 7) throw new Error(`rinobench: expected >=7 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
