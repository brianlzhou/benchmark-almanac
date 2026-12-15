import type { Leaderboard, LeaderboardRow } from "./types.ts";
import { fetchArxivHtml, parseLtxTables, firstNum, guardSnapshot, isRefRow, round } from "../lib/boards/np-ax6-tables.ts";

const ARXIV = "2601.04693";

const BASE_MODELS = new Set([
  "llama-3.2-1b", "llama-3.2-3b", "llama-3.1-8b", "llama-3.1-70b", "solar-10.7b-v1.0",
]);

export default {
  benchmark: "thunder-konubench",
  static: "paper",
  url: `https://arxiv.org/abs/${ARXIV}`,
  feed: `https://arxiv.org/html/${ARXIV}`,
  terms: `Static paper results from Thunder-KoNUBench (arXiv:${ARXIV}) HTML Table 16.`,
  headline: "Thunder-KoNUBench zero-shot symbol multiple-choice Korean negation accuracy (%) from Table 16, with zero-shot cloze and 5-shot symbol accuracy in stats.",
  stats: {
    zeroShotCloze: { name: "0-Shot Cloze Accuracy", unit: "%", better: "higher" },
    fiveShotSymbol: { name: "5-Shot Symbol Accuracy", unit: "%", better: "higher" },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV);
    const t = parseLtxTables(html).find((x) => /Table 16\b/i.test(x.caption) && /Thunder-KoNUBench/i.test(x.caption));
    if (!t) throw new Error("thunder-konubench: Table 16 not found");
    const rows: LeaderboardRow[] = [];
    for (const r of t.rows.slice(2)) {
      const raw = (r[0] ?? "").replace(/-\s+/g, "-").trim();
      if (!raw || isRefRow(raw)) continue;
      const sym0 = firstNum(r[2]);
      if (sym0 === undefined) continue;
      let model = raw.replace(/\s*\(\d+(?:\.\d+)?B\)\s*$/i, "").trim();
      if (BASE_MODELS.has(model.toLowerCase())) model = `${model}-Base`;
      const metrics: Record<string, number> = {};
      const cl0 = firstNum(r[1]); if (cl0 !== undefined) metrics.zeroShotCloze = round(cl0, 1);
      const sym5 = firstNum(r[8]); if (sym5 !== undefined) metrics.fiveShotSymbol = round(sym5, 1);
      rows.push({ model: guardSnapshot(model), score: round(sym0, 1), metrics });
    }
    if (rows.length < 30) throw new Error(`thunder-konubench: expected >=30 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
