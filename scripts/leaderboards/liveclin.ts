import type { Leaderboard, LeaderboardRow } from "./types.ts";
import { fetchArxivHtml, parseLtxTables, firstNum, guardSnapshot, isRefRow, round } from "../lib/boards/np-ax6-tables.ts";

const ARXIV = "2602.16747";

const MAP: Record<string, string> = {
  "GPT-4o": "GPT-4o (Nov 2024)",
  "GPT-4o-mini": "GPT-4o mini",
  "O3": "o3",
  "InternVL 3.5-241B": "InternVL3.5-241B-A28B",
  "InternVL 3.5-38B": "InternVL3.5-38B",
  "InternVL 3.5-8B": "InternVL3.5-8B",
  "MedGemma-27B It": "MedGemma 27B",
  "MedGemma-4B It": "MedGemma 4B",
};

export default {
  benchmark: "liveclin",
  static: "paper",
  url: `https://arxiv.org/abs/${ARXIV}`,
  feed: `https://arxiv.org/html/${ARXIV}`,
  terms: `Static paper results from LiveClin (arXiv:${ARXIV}) HTML Table 12.`,
  headline: "LiveClin overall clinical case accuracy (%) across 1,407 real-world medical cases from Table 12, with rare and unrare case subsets in parts.",
  parts: {
    rare: "Rare Cases (84%)",
    unrare: "Unrare Cases (16%)",
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV);
    const t = parseLtxTables(html).find((x) => /Table 12\b/i.test(x.caption) && /Model Case Accuracy/i.test(x.caption));
    if (!t) throw new Error("liveclin: Table 12 not found");
    const rows: LeaderboardRow[] = [];
    for (const r of t.rows.slice(1)) {
      const raw = (r[0] ?? "").trim();
      if (!raw || isRefRow(raw)) continue;
      const ov = firstNum(r[4]);
      if (ov === undefined) continue;
      const mapped = MAP[raw] ?? guardSnapshot(raw);
      const metrics: Record<string, number> = {};
      const rare = firstNum(r[1]); if (rare !== undefined) metrics.rare = round(rare, 2);
      const unrare = firstNum(r[2]); if (unrare !== undefined) metrics.unrare = round(unrare, 2);
      rows.push({ model: mapped, score: round(ov, 1), metrics });
    }
    if (rows.length < 22) throw new Error(`liveclin: expected >=22 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
