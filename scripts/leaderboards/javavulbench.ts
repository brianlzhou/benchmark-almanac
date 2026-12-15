import type { Leaderboard, LeaderboardRow } from "./types.ts";
import { cleanModel, findTable, firstNum, fetchHtml, guardSnapshot, parseLtxTables, round2 } from "../lib/boards/np-ax3-tables.ts";

const ARXIV = "2607.02825";

function normModel(raw: string): string {
  const m = cleanModel(raw);
  if (/^DeepSeek-v3$/i.test(m)) return guardSnapshot("DeepSeek-V3");
  if (/^Qwen-2\.5-Coder-/i.test(m)) return m.replace(/^Qwen-2\.5-Coder-/i, "Qwen2.5-Coder-");
  return guardSnapshot(m);
}

export default {
  benchmark: "javavulbench",
  url: `https://arxiv.org/abs/${ARXIV}`,
  feed: `https://arxiv.org/html/${ARXIV}`,
  terms: `Vulnerability detection F1 (%) on the project-disjoint 200-sample API-LLM probe from Table 3 and post-cutoff clean F1 from Table 4 of JavaVulBench (arXiv:${ARXIV}).`,
  static: "paper",
  headline: "Vulnerability detection F1 (%) on the project-disjoint 200-sample Java probe",
  stats: {
    mcc: { name: "MCC", unit: "score" },
    prAuc: { name: "PR-AUC", unit: "%" },
    ece: { name: "ECE", unit: "score" },
    brier: { name: "Brier Score", unit: "brier" },
    f1Clean: { name: "Post-Cutoff Clean F1", unit: "%" },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchHtml(`https://arxiv.org/html/${ARXIV}`);
    const tables = parseLtxTables(html);
    const t3 = findTable(tables, /^Table\s+3\b/i);
    const t4 = findTable(tables, /^Table\s+4\b/i);
    const cleanF1 = new Map<string, number>();
    for (const r of t4.rows.slice(1)) {
      const m = cleanModel(r[0]);
      const v = firstNum(r[5]);
      if (m && v != null) cleanF1.set(m, round2(v * 100));
    }
    const rows: LeaderboardRow[] = [];
    for (const r of t3.rows.slice(1)) {
      const raw = cleanModel(r[0]);
      const f1 = firstNum(r[1]);
      if (!raw || f1 == null) continue;
      const metrics: Record<string, number> = {};
      const mcc = firstNum(r[2]);
      const prAuc = firstNum(r[3]);
      const ece = firstNum(r[4]);
      const brier = firstNum(r[5]);
      if (mcc != null) metrics.mcc = mcc;
      if (prAuc != null) metrics.prAuc = round2(prAuc * 100);
      if (ece != null) metrics.ece = ece;
      if (brier != null) metrics.brier = brier;
      const cf1 = cleanF1.get(raw);
      if (cf1 !== undefined) metrics.f1Clean = cf1;
      rows.push({ model: normModel(raw), score: round2(f1 * 100), metrics });
    }
    return rows;
  },
} satisfies Leaderboard;
