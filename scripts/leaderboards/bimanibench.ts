import type { Leaderboard, LeaderboardRow } from "./types.ts";
import { fetchArxivHtml, parseLtxTables, firstNum, guardSnapshot, isRefRow, round } from "../lib/boards/np-ax6-tables.ts";

const ARXIV = "2602.08392";

export default {
  benchmark: "bimanibench",
  static: "paper",
  url: `https://arxiv.org/abs/${ARXIV}`,
  feed: `https://arxiv.org/html/${ARXIV}`,
  terms: `Static paper results from BiManiBench (arXiv:${ARXIV}) HTML Table 1.`,
  headline: "BiManiBench overall bimanual strategic coordination planning success rate (%) across independent parallel and sequential collaborative manipulation tasks from Table 1.",
  parts: {
    parallel: "Independent Parallel Avg",
    sequential: "Sequential Collaborative Avg",
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV);
    const t = parseLtxTables(html).find((x) => /Table 1\b/i.test(x.caption) && /Strategic Coordination Planning/i.test(x.caption));
    if (!t) throw new Error("bimanibench: Table 1 not found");
    const rows: LeaderboardRow[] = [];
    let open: boolean | undefined;
    for (const r of t.rows.slice(2)) {
      const raw = (r[0] ?? "").trim();
      if (/^Open-source Vision Language Models \((?:70|27|7)b\+\)$/i.test(raw)) {
        open = true;
        continue;
      }
      if (/^Closed-source Vision Language Models$/i.test(raw)) {
        open = false;
        continue;
      }
      if (!raw || isRefRow(raw) || /Vision Language Models|Mixture-of-Experts/i.test(raw)) continue;
      const tot = firstNum(r[17]);
      if (tot === undefined) continue;
      let model = raw;
      if (/^Claude-sonnet-3\.7$/i.test(raw)) model = "Claude 3.7 Sonnet";
      else if (/^Claude-sonnet-4$/i.test(raw)) model = "Claude Sonnet 4";
      const metrics: Record<string, number> = {};
      const pa = firstNum(r[1]); if (pa !== undefined) metrics.parallel = round(pa, 2);
      const sq = firstNum(r[8]); if (sq !== undefined) metrics.sequential = round(sq, 2);
      rows.push({ model: guardSnapshot(model), ...(open !== undefined ? { open } : {}), score: round(tot, 2), metrics });
    }
    if (rows.length < 25) throw new Error(`bimanibench: expected >=25 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
