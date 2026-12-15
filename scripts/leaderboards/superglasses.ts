import type { Leaderboard, LeaderboardRow } from "./types.ts";
import { fetchArxivHtml, parseLtxTables, firstNum, guardSnapshot, isRefRow, round } from "../lib/boards/np-ax6-tables.ts";

const ARXIV = "2602.22683";

const MAP: Record<string, string> = {
  "LLaMA-3.2-11B": "Llama 3.2 11B Vision",
  "LLaMA-3.2-90B": "Llama 3.2 90B Vision",
  "Claude 4 Sonnet": "Claude Sonnet 4",
};

export default {
  benchmark: "superglasses",
  static: "paper",
  url: `https://arxiv.org/abs/${ARXIV}`,
  feed: `https://arxiv.org/html/${ARXIV}`,
  terms: `Static paper results from SuperGlasses (arXiv:${ARXIV}) HTML Table 3.`,
  headline: "SuperGlasses direct-answer overall accuracy (%) across 21 vision-language models on smart-glasses egocentric queries from Table 3, with difficulty splits in parts.",
  parts: {
    easy: "Easy",
    medium: "Medium",
    hard: "Hard",
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV);
    const t = parseLtxTables(html).find((x) => /Table 3\b/i.test(x.caption) && /SuperGlasses Leaderboard/i.test(x.caption));
    if (!t) throw new Error("superglasses: Table 3 not found");
    const rows: LeaderboardRow[] = [];
    for (const r of t.rows.slice(2)) {
      const raw = (r[0] ?? "").trim();
      const ragType = (r[1] ?? "").trim();
      if (/^Heuristic RAG$/i.test(raw)) break;
      if (!raw || !/^Direct Answer$/i.test(ragType) || isRefRow(raw)) continue;
      const all = firstNum(r[11]);
      if (all === undefined) continue;
      const mapped = MAP[raw] ?? raw;
      const metrics: Record<string, number> = {};
      const e = firstNum(r[2]); if (e !== undefined) metrics.easy = round(e, 2);
      const m = firstNum(r[3]); if (m !== undefined) metrics.medium = round(m, 2);
      const h = firstNum(r[4]); if (h !== undefined) metrics.hard = round(h, 2);
      rows.push({ model: guardSnapshot(mapped), score: round(all, 2), metrics });
    }
    if (rows.length < 18) throw new Error(`superglasses: expected >=18 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
