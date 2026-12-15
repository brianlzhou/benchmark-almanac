import type { Leaderboard, LeaderboardRow } from "./types.ts";
import { fetchArxivHtml, parseLtxTables, firstNum, guardSnapshot, isRefRow, round } from "../lib/boards/np-ax6-tables.ts";

const ARXIV = "2602.11144";

export default {
  benchmark: "genius",
  static: "paper",
  url: `https://arxiv.org/abs/${ARXIV}`,
  feed: `https://arxiv.org/html/${ARXIV}`,
  terms: `Static paper results from GENIUS (arXiv:${ARXIV}) HTML Table 2.`,
  headline: "GENIUS weighted overall generative fluid intelligence score (%) across implicit pattern induction, constraint execution, and contextual adaptation from Table 2.",
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV);
    const t = parseLtxTables(html).find((x) => /Table 2\b/i.test(x.caption) && /Overall column represents weighted/i.test(x.caption));
    if (!t) throw new Error("genius: Table 2 not found");
    const rows: LeaderboardRow[] = [];
    for (const r of t.rows.slice(3)) {
      const raw = (r[0] ?? "").trim();
      if (!raw || isRefRow(raw) || /Models$/i.test(raw)) continue;
      const ov = firstNum(r[2]);
      if (ov === undefined) continue;
      let model = raw;
      if (/^Ours$/i.test(raw)) model = "GENIUS (Ours)";
      else if (/^GPT-Image$/i.test(raw)) model = "GPT-Image (version unspecified)";
      rows.push({ model: guardSnapshot(model), score: round(ov, 2) });
    }
    if (rows.length < 10) throw new Error(`genius: expected >=10 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
