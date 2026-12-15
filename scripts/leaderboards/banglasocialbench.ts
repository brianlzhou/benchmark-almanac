import type { Leaderboard, LeaderboardRow } from "./types.ts";
import { fetchArxivHtml, parseLtxTables, firstNum, guardSnapshot, isRefRow, round } from "../lib/boards/np-ax6-tables.ts";

const ARXIV = "2603.15949";

export default {
  benchmark: "banglasocialbench",
  static: "paper",
  url: `https://arxiv.org/abs/${ARXIV}`,
  feed: `https://arxiv.org/html/${ARXIV}`,
  terms: `Static paper results from BanglaSocialBench (arXiv:${ARXIV}) HTML Table 2.`,
  headline: "BanglaSocialBench unweighted mean zero-shot accuracy (%) across Address Term, Kinship Reasoning, and Social Customs domains from Table 2.",
  parts: {
    addressTerm: "Address Term",
    kinshipReasoning: "Kinship Reasoning",
    socialCustoms: "Social Customs",
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV);
    const t = parseLtxTables(html).find((x) => /Table 2\b/i.test(x.caption) && /BanglaSocialBench/i.test(x.caption));
    if (!t) throw new Error("banglasocialbench: Table 2 not found");
    const rows: LeaderboardRow[] = [];
    for (const r of t.rows.slice(1)) {
      const name = (r[0] ?? "").trim();
      if (!name || isRefRow(name)) continue;
      const a = firstNum(r[1]), k = firstNum(r[2]), s = firstNum(r[3]);
      if (a === undefined || k === undefined || s === undefined) continue;
      rows.push({
        model: guardSnapshot(name),
        score: round((a + k + s) / 3, 2),
        metrics: { addressTerm: round(a, 2), kinshipReasoning: round(k, 2), socialCustoms: round(s, 2) },
      });
    }
    if (rows.length < 10) throw new Error(`banglasocialbench: expected >=10 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
