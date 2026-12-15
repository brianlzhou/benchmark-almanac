import type { Leaderboard, LeaderboardRow } from "./types.ts";
import { fetchArxivHtml, parseLtxTables, firstNum, guardSnapshot, isRefRow, round } from "../lib/boards/np-ax6-tables.ts";

const ARXIV = "2602.04064";

const MAP: Record<string, string> = {
  "Claude-4.5-Haiku": "Claude Haiku 4.5",
  "ChatGPT 4o": "GPT-4o",
  "ChatGPT 4.1": "GPT-4.1",
  "ChatGPT 5.2": "GPT-5.2",
  "ChatGPT o3": "o3",
};

export default {
  benchmark: "citizenquery-uk",
  static: "paper",
  url: `https://arxiv.org/abs/${ARXIV}`,
  feed: `https://arxiv.org/html/${ARXIV}`,
  terms: `Static paper results from CitizenQuery-UK (arXiv:${ARXIV}) HTML Table 3.`,
  headline: "CitizenQuery-UK zero-shot mean F1@K (%) on UK public-sector citizen information queries from Table 3 (reported proportions scaled to percent), with median F1@K and abstention rate in stats.",
  stats: {
    medianF1: { name: "Median F1@K", unit: "%", better: "higher" },
    abstention: { name: "Abstention Rate", unit: "%", better: "lower" },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV);
    const t = parseLtxTables(html).find((x) => /Table 3\b/i.test(x.caption) && /Zero-Shot Performance/i.test(x.caption));
    if (!t) throw new Error("citizenquery-uk: Table 3 not found");
    const toPct = (v: number) => round(v <= 1 ? v * 100 : v, 2);
    const rows: LeaderboardRow[] = [];
    for (const r of t.rows.slice(2)) {
      const raw = (r[0] ?? "").trim();
      if (!raw || isRefRow(raw)) continue;
      const mean = firstNum(r[2]);
      if (mean === undefined) continue;
      const metrics: Record<string, number> = {};
      const med = firstNum(r[3]); if (med !== undefined) metrics.medianF1 = toPct(med);
      const abs = firstNum(r[1]); if (abs !== undefined) metrics.abstention = round(abs, 2);
      rows.push({ model: guardSnapshot(MAP[raw] ?? raw), score: toPct(mean), metrics });
    }
    if (rows.length < 10) throw new Error(`citizenquery-uk: expected >=10 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
