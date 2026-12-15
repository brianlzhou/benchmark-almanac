import type { Leaderboard, LeaderboardRow } from "./types.ts";
import { fetchArxivHtml, parseLtxTables, firstNum, guardSnapshot, isRefRow, round } from "../lib/boards/np-ax6-tables.ts";

const ARXIV = "2602.21950";

export default {
  benchmark: "medsyn",
  static: "paper",
  url: `https://arxiv.org/abs/${ARXIV}`,
  feed: `https://arxiv.org/html/${ARXIV}`,
  terms: `Static paper results from MedSyn (arXiv:${ARXIV}) HTML Table 2.`,
  headline: "MedSyn overall final diagnosis (FDx) selection accuracy (%) across English and Chinese clinical cases from Table 2, with language breakdowns in parts and overall DDx coverage in stats.",
  parts: {
    englishFdx: "English FDx Accuracy",
    chineseFdx: "Chinese FDx Accuracy",
  },
  stats: {
    overallDdx: { name: "Overall DDx Coverage Rate", unit: "%", better: "higher" },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV);
    const t = parseLtxTables(html).find((x) => /Table 2\b/i.test(x.caption) && /differential diagnosis/i.test(x.caption));
    if (!t) throw new Error("medsyn: Table 2 not found");
    const rows: LeaderboardRow[] = [];
    for (const r of t.rows.slice(2)) {
      const raw = (r[1] ?? "").trim();
      if (!raw || isRefRow(raw) || /Physician|Large|Medium|Small|Tiny/i.test(raw)) continue;
      const fdx = firstNum(r[7]);
      if (fdx === undefined) continue;
      let model = raw.replace(/\s*\((\d+(?:\.\d+)?B)\)\s*$/i, "-$1").trim();
      if (/^GPT-O3$/i.test(model)) model = "o3";
      const metrics: Record<string, number> = {};
      const ef = firstNum(r[3]); if (ef !== undefined) metrics.englishFdx = round(ef, 2);
      const cf = firstNum(r[5]); if (cf !== undefined) metrics.chineseFdx = round(cf, 2);
      const ddx = firstNum(r[6]); if (ddx !== undefined) metrics.overallDdx = round(ddx, 2);
      rows.push({ model: guardSnapshot(model), score: round(fdx, 2), metrics });
    }
    if (rows.length < 15) throw new Error(`medsyn: expected >=15 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
