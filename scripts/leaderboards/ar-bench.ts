import type { Leaderboard, LeaderboardRow } from "./types.ts";
import { fetchArxivHtml, parseLtxTables, firstNum, guardSnapshot, isRefRow, round } from "../lib/boards/np-ax6-tables.ts";

const ARXIV = "2601.22742";

export default {
  benchmark: "ar-bench",
  static: "paper",
  url: `https://arxiv.org/abs/${ARXIV}`,
  feed: `https://arxiv.org/html/${ARXIV}`,
  terms: `Static paper results from AR-Bench (arXiv:${ARXIV}) HTML Table 3.`,
  headline: "AR-Bench unweighted mean Macro-F1 (%) across Error Detection, Error Classification, and Error Correction legal reasoning tasks from Table 3.",
  parts: {
    detection: "Error Detection MaF1",
    classification: "Error Classification MaF1",
    correction: "Error Correction MaF1",
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV);
    const t = parseLtxTables(html).find((x) => /Table 3\b/i.test(x.caption) && /error detection/i.test(x.caption));
    if (!t) throw new Error("ar-bench: Table 3 not found");
    const rows: LeaderboardRow[] = [];
    for (const r of t.rows.slice(2)) {
      const raw = (r[0] ?? "").trim();
      if (!raw || isRefRow(raw) || /LLMs$/i.test(raw)) continue;
      const d = firstNum(r[4]), c = firstNum(r[8]), cor = firstNum(r[12]);
      if (d === undefined || c === undefined || cor === undefined) continue;
      let model = raw;
      let setting: string | undefined;
      if (/^DeepSeek-V3\.2-Chat$/i.test(raw)) { model = "DeepSeek-V3.2"; setting = "non-thinking"; }
      else if (/^DeepSeek-V3\.2-Thinking$/i.test(raw)) { model = "DeepSeek-V3.2"; setting = "thinking"; }
      else if (/^GLM-4\.6-Chat$/i.test(raw)) model = "GLM-4.6";
      else if (/^Qwen3-(8B|14B)-Chat$/i.test(raw)) model = raw.replace(/-Chat$/i, "");
      rows.push({
        model: guardSnapshot(model),
        ...(setting ? { setting } : {}),
        score: round((d + c + cor) / 3, 2),
        metrics: { detection: round(d, 2), classification: round(c, 2), correction: round(cor, 2) },
      });
    }
    if (rows.length < 12) throw new Error(`ar-bench: expected >=12 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
