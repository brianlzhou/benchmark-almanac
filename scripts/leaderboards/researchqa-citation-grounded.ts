import type { Leaderboard, LeaderboardRow } from "./types.ts";
import { cleanModel, firstNum, fetchHtml, parseLtxTables, round2 } from "../lib/boards/np-ax3-tables.ts";

const ARXIV = "2607.11074";
const ALIAS: Record<string, string> = {
  "zai-glm-4.7": "GLM-4.7",
};

export default {
  benchmark: "researchqa-citation-grounded",
  url: `https://arxiv.org/abs/${ARXIV}`,
  feed: `https://arxiv.org/html/${ARXIV}`,
  terms: `Citation accuracy (%) and answer-quality metrics from Table 1 of OpenPaper ResearchQA (arXiv:${ARXIV}).`,
  static: "paper",
  headline: "Citation accuracy (%) on 6,211 citation-grounded scientific paper questions",
  stats: {
    citePrec: { name: "Citation Precision", unit: "%" },
    sectCov: { name: "Section Coverage", unit: "%" },
    refusal: { name: "Adversarial Refusal", unit: "%" },
    factual: { name: "Factuality (1-5)", unit: "score" },
    completeness: { name: "Completeness (1-5)", unit: "score" },
    latencySec: { name: "Latency", unit: "seconds" },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchHtml(`https://arxiv.org/html/${ARXIV}`);
    const table = parseLtxTables(html).find(
      (t) => cleanModel(t.rows[0]?.[0] ?? "") === "Model" && /Cite\.\s*Acc/i.test(t.rows[0]?.[3] ?? ""),
    );
    if (!table) throw new Error("researchqa-citation-grounded: Table 1 not found");
    const rows: LeaderboardRow[] = [];
    for (const r of table.rows.slice(1)) {
      const raw = cleanModel(r[0]);
      const acc = firstNum(r[3]);
      if (!raw || acc == null) continue;
      const metrics: Record<string, number> = {};
      const prec = firstNum(r[1]);
      const cov = firstNum(r[2]);
      const ref = firstNum(r[4]);
      const fac = firstNum(r[5]);
      const comp = firstNum(r[6]);
      const lat = firstNum(r[7]);
      if (prec != null) metrics.citePrec = round2(prec * 100);
      if (cov != null) metrics.sectCov = round2(cov * 100);
      if (ref != null) metrics.refusal = round2(ref * 100);
      if (fac != null) metrics.factual = fac;
      if (comp != null) metrics.completeness = comp;
      if (lat != null) metrics.latencySec = lat;
      rows.push({ model: ALIAS[raw] ?? raw, score: round2(acc * 100), metrics });
    }
    return rows;
  },
} satisfies Leaderboard;
