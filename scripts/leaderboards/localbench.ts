import type { Leaderboard, LeaderboardRow } from "./types.ts";
import { fetchArxivHtml, parseLtxTables, firstNum, guardSnapshot, isRefRow, round } from "../lib/boards/np-ax7-tables.ts";

const ARXIV = "2511.10459";

// Exact checkpoints specified in Evaluation Setup of arXiv:2511.10459
function parseModelAndSetting(raw: string): { model: string; setting: string } {
  const s = raw.trim();
  let setting = "closed-book";
  let base = s;
  if (/\+(?:Web|Grounding)$/i.test(s)) {
    setting = "web-augmented";
    base = s.replace(/\+(?:Web|Grounding)$/i, "").trim();
  }
  const map: Record<string, string> = {
    "GPT-4o": "gpt-4o-2024-08-06",
    "GPT-4.1": "gpt-4.1-2025-04-14",
    "Claude-Sonnet-4": "claude-sonnet-4-20250514",
    "Claude-Sonnet-3.7": "claude-3-7-sonnet-20250219",
  };
  return { model: map[base] ?? guardSnapshot(base), setting };
}

export default {
  benchmark: "localbench",
  static: "paper",
  url: `https://arxiv.org/abs/${ARXIV}`,
  feed: `https://arxiv.org/html/${ARXIV}`,
  terms: `Static paper results from LocalBench (arXiv:${ARXIV}, arXiv.org perpetual non-exclusive license) HTML Table 2.`,
  headline: "LocalBench unweighted mean of Non-Numerical QA GPT Judge accuracy (%) and Numerical QA accuracy (%) across closed-book and web-augmented settings from Table 2, with EM, ROUGE-1, Semantic Match, and answer rates in stats.",
  parts: {
    nonNumerical: "Non-Numerical QA (GPT Judge)",
    numerical: "Numerical QA",
  },
  stats: {
    em: { name: "Non-Numerical Exact Match", unit: "%", better: "higher" },
    rouge1: { name: "Non-Numerical ROUGE-1", unit: "%", better: "higher" },
    semantic: { name: "Non-Numerical Semantic Match", unit: "%", better: "higher" },
    nonNumAnsRate: { name: "Non-Numerical Answer Rate", unit: "%", better: "higher" },
    numAnsRate: { name: "Numerical Answer Rate", unit: "%", better: "higher" },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV);
    const t = parseLtxTables(html).find((x) => /Table 2\b/i.test(x.caption) && /Non-Numerical and Numerical QA/i.test(x.caption));
    if (!t) throw new Error("localbench: Table 2 not found");

    const rows: LeaderboardRow[] = [];
    for (const r of t.rows.slice(2)) {
      const raw = (r[0] ?? "").trim();
      if (!raw || isRefRow(raw)) continue;
      const gptJudge = firstNum(r[4]);
      const numAcc = firstNum(r[6]);
      if (gptJudge === undefined || numAcc === undefined) continue;
      const { model, setting } = parseModelAndSetting(raw);
      const metrics: Record<string, number> = {
        nonNumerical: round(gptJudge, 1),
        numerical: round(numAcc, 1),
      };
      const em = firstNum(r[1]); if (em !== undefined) metrics.em = round(em, 1);
      const r1 = firstNum(r[2]); if (r1 !== undefined) metrics.rouge1 = round(r1, 1);
      const sem = firstNum(r[3]); if (sem !== undefined) metrics.semantic = round(sem, 1);
      const nar = firstNum(r[5]); if (nar !== undefined) metrics.nonNumAnsRate = round(nar, 1);
      const nuar = firstNum(r[7]); if (nuar !== undefined) metrics.numAnsRate = round(nuar, 1);
      rows.push({
        model,
        setting,
        score: round((gptJudge + numAcc) / 2, 2),
        metrics,
      });
    }

    if (rows.length < 13) throw new Error(`localbench: expected >=13 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
