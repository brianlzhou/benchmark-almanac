import type { Leaderboard, LeaderboardRow } from "./types.ts";
import { fetchArxivHtml, parseLtxTables, firstNum, guardSnapshot, isRefRow, round } from "../lib/boards/np-ax6-tables.ts";

const ARXIV = "2603.00285";

export default {
  benchmark: "traderbench",
  static: "paper",
  url: `https://arxiv.org/abs/${ARXIV}`,
  feed: `https://arxiv.org/html/${ARXIV}`,
  terms: `Static paper results from TraderBench (arXiv:${ARXIV}) HTML Table 5.`,
  headline: "TraderBench overall trading competency score (%) averaged equally across Knowledge Retrieval, Analytical Reasoning, Options, and Crypto sections from Table 5.",
  parts: {
    kr: "Knowledge Retrieval",
    ar: "Analytical Reasoning",
    opt: "Options",
    cry: "Crypto",
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV);
    const t = parseLtxTables(html).find((x) => /Table 5\b/i.test(x.caption) && /Main results/i.test(x.caption));
    if (!t) throw new Error("traderbench: Table 5 not found");
    const rows: LeaderboardRow[] = [];
    for (const r of t.rows.slice(1)) {
      const raw = (r[0] ?? "").trim();
      if (!raw || isRefRow(raw)) continue;
      const ov = firstNum(r[1]);
      if (ov === undefined) continue;
      const metrics: Record<string, number> = {};
      const kr = firstNum(r[2]); if (kr !== undefined) metrics.kr = round(kr, 1);
      const ar = firstNum(r[3]); if (ar !== undefined) metrics.ar = round(ar, 1);
      const opt = firstNum(r[4]); if (opt !== undefined) metrics.opt = round(opt, 1);
      const cry = firstNum(r[5]); if (cry !== undefined) metrics.cry = round(cry, 1);
      rows.push({ model: guardSnapshot(raw), score: round(ov, 1), metrics });
    }
    if (rows.length < 10) throw new Error(`traderbench: expected >=10 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
