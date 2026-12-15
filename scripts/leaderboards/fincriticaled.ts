import type { Leaderboard, LeaderboardRow } from "./types.ts";
import { fetchArxivHtml, parseLtxTables, firstNum, guardSnapshot, isRefRow, round } from "../lib/boards/np-ax7-tables.ts";

const ARXIV = "2511.14998";

export default {
  benchmark: "fincriticaled",
  static: "paper",
  url: `https://arxiv.org/abs/${ARXIV}`,
  feed: `https://arxiv.org/html/${ARXIV}`,
  terms: `Static paper results from FinCriticalED (arXiv:${ARXIV}, CC BY 4.0) HTML Table 5.`,
  headline: "FinCriticalED overall Financial Fact Accuracy (FFA, %) across five critical financial fact categories from Table 5, with ROUGE-1, ROUGE-L, and Edit Distance in stats.",
  parts: {
    numeric: "Numeric Facts (N-FFA)",
    temporal: "Temporal Facts (T-FFA)",
    monetaryUnit: "Monetary Units (MU-FFA)",
    reportingEntity: "Reporting Entities (RE-FFA)",
    financialConcept: "Financial Concepts (FC-FFA)",
  },
  stats: {
    rouge1: { name: "ROUGE-1", unit: "%", better: "higher" },
    rougeL: { name: "ROUGE-L", unit: "%", better: "higher" },
    editDistance: { name: "Edit Distance", unit: "%", better: "lower" },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV);
    const t = parseLtxTables(html).find((x) => /Table 5\b/i.test(x.caption) && /Model performances for traditional OCR/i.test(x.caption));
    if (!t) throw new Error("fincriticaled: Table 5 not found");

    const rows: LeaderboardRow[] = [];
    for (const r of t.rows.slice(2)) {
      const raw = (r[0] ?? "").trim();
      if (!raw || isRefRow(raw)) continue;
      if (/^(?:OCR Pipelines|Specialized OCR VLMs|Open-source MLLMs|Proprietary MLLMs)$/i.test(raw)) continue;
      const ffa = firstNum(r[10]);
      if (ffa === undefined) continue;
      const metrics: Record<string, number> = {};
      const r1 = firstNum(r[2]); if (r1 !== undefined) metrics.rouge1 = round(r1, 2);
      const rL = firstNum(r[3]); if (rL !== undefined) metrics.rougeL = round(rL, 2);
      const ed = firstNum(r[4]); if (ed !== undefined) metrics.editDistance = round(ed, 2);
      const nf = firstNum(r[5]); if (nf !== undefined) metrics.numeric = round(nf, 2);
      const tf = firstNum(r[6]); if (tf !== undefined) metrics.temporal = round(tf, 2);
      const mf = firstNum(r[7]); if (mf !== undefined) metrics.monetaryUnit = round(mf, 2);
      const rf = firstNum(r[8]); if (rf !== undefined) metrics.reportingEntity = round(rf, 2);
      const cf = firstNum(r[9]); if (cf !== undefined) metrics.financialConcept = round(cf, 2);
      rows.push({
        model: guardSnapshot(raw),
        score: round(ffa, 2),
        metrics,
      });
    }

    if (rows.length < 13) throw new Error(`fincriticaled: expected >=13 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
