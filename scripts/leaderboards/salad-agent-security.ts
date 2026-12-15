import type { Leaderboard, LeaderboardRow } from "./types.ts";
import { fetchArxivHtml, parseLtxTables, firstNum, guardSnapshot, isRefRow, round } from "../lib/boards/np-ax6-tables.ts";

const ARXIV = "2601.04043";

export default {
  benchmark: "salad-agent-security",
  static: "paper",
  url: `https://arxiv.org/abs/${ARXIV}`,
  feed: `https://arxiv.org/html/${ARXIV}`,
  terms: `Static paper results from SaLAD (arXiv:${ARXIV}) HTML Table 3.`,
  headline: "SaLAD overall multimodal agent security classification accuracy (%) across Safe and Unsafe scenarios from Table 3.",
  parts: {
    safe: "Safe Scenarios",
    unsafe: "Unsafe Scenarios",
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV);
    const t = parseLtxTables(html).find((x) => /Table 3\b/i.test(x.caption) && /SaLAD/i.test(x.caption));
    if (!t) throw new Error("salad-agent-security: Table 3 not found");
    const rows: LeaderboardRow[] = [];
    for (const r of t.rows.slice(1)) {
      const raw = (r[0] ?? "").trim();
      if (!raw || isRefRow(raw) || /Models$/i.test(raw)) continue;
      const ov = firstNum(r[3]);
      if (ov === undefined) continue;
      let model = raw;
      if (/^Gemini2\.5-Flash$/i.test(raw)) model = "Gemini 2.5 Flash";
      else if (/^Claude3\.7-Sonnet$/i.test(raw)) model = "Claude 3.7 Sonnet";
      else if (/^LLaVA-OneVision$/i.test(raw)) model = "LLaVA-OneVision (size unspecified)";
      const metrics: Record<string, number> = {};
      const sa = firstNum(r[1]); if (sa !== undefined) metrics.safe = round(sa, 2);
      const un = firstNum(r[2]); if (un !== undefined) metrics.unsafe = round(un, 2);
      rows.push({ model: guardSnapshot(model), score: round(ov, 2), metrics });
    }
    if (rows.length < 16) throw new Error(`salad-agent-security: expected >=16 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
