import type { Leaderboard, LeaderboardRow } from "./types.ts";
import { fetchArxivHtml, parseLtxTables, firstNum, guardSnapshot, isRefRow, round } from "../lib/boards/np-ax6-tables.ts";

const ARXIV = "2602.07038";

export default {
  benchmark: "unikie-bench",
  static: "paper",
  url: `https://arxiv.org/abs/${ARXIV}`,
  feed: `https://arxiv.org/html/${ARXIV}`,
  terms: `Static paper results from UniKIE-Bench (arXiv:${ARXIV}) HTML Table 5.`,
  headline: "UniKIE-Bench Open-Category Key Information Extraction average score (%) across Chinese and English receipts, forms, invoices, and contracts from Table 5.",
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV);
    const t = parseLtxTables(html).find((x) => /Table 5\b/i.test(x.caption) && /Open-Category KIE/i.test(x.caption));
    if (!t) throw new Error("unikie-bench: Table 5 not found");
    const rows: LeaderboardRow[] = [];
    for (const r of t.rows.slice(2)) {
      const raw = (r[0] ?? "").trim();
      if (!raw || isRefRow(raw) || /LMMs$/i.test(raw)) continue;
      const avg = firstNum(r[9]);
      if (avg === undefined) continue;
      const model = /^GPT-4o$/i.test(raw)
        ? "GPT-4o (Aug 2024)"
        : /^Qwen[- ]?VL[- ]?Max$/i.test(raw)
          ? "Qwen-VL-Max (Aug 2025 snapshot)"
          : guardSnapshot(raw);
      rows.push({ model, score: round(avg, 2) });
    }
    if (rows.length < 14) throw new Error(`unikie-bench: expected >=14 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
