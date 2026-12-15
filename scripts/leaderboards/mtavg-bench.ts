import type { Leaderboard, LeaderboardRow } from "./types.ts";
import { fetchArxivHtml, parseLtxTables, firstNum, guardSnapshot, isRefRow, round } from "../lib/boards/np-ax6-tables.ts";

const ARXIV = "2602.00607";

export default {
  benchmark: "mtavg-bench",
  static: "paper",
  url: `https://arxiv.org/abs/${ARXIV}`,
  feed: `https://arxiv.org/html/${ARXIV}`,
  terms: `Static paper results from MTAVG-Bench (arXiv:${ARXIV}) HTML Table 3.`,
  headline: "MTAVG-Bench overall average audio-video generation evaluation accuracy (%) across nine hierarchical dimensions from Table 3.",
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV);
    const t = parseLtxTables(html).find((x) => /Table 3\b/i.test(x.caption) && /MTAVG-Bench/i.test(x.caption));
    if (!t) throw new Error("mtavg-bench: Table 3 not found");
    const rows: LeaderboardRow[] = [];
    for (const r of t.rows.slice(2)) {
      const raw = (r[0] ?? "").trim();
      const size = (r[1] ?? "").trim();
      if (!raw || isRefRow(raw) || /Omni Models$/i.test(raw)) continue;
      const avg = firstNum(r[11]);
      if (avg === undefined) continue;
      let model = raw;
      let setting: string | undefined;
      if (/^Gemini 2\.5 Flash Thinking$/i.test(raw)) { model = "Gemini 2.5 Flash"; setting = "thinking"; }
      else if (/^Gemini 2\.5 Pro Thinking$/i.test(raw)) { model = "Gemini 2.5 Pro"; setting = "thinking"; }
      else if (/^Qwen2\.5-Omni$/i.test(raw) && size === "7B") model = "Qwen2.5-Omni-7B";
      else if (/^Qwen3-Omni$/i.test(raw) && size === "30B") model = "Qwen3-Omni-30B-A3B";
      rows.push({ model: guardSnapshot(model), ...(setting ? { setting } : {}), score: round(avg, 2) });
    }
    if (rows.length < 10) throw new Error(`mtavg-bench: expected >=10 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
