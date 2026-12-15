import type { Leaderboard, LeaderboardRow } from "./types.ts";
import { cleanModel, findTable, firstNum, fetchHtml, parseLtxTables } from "../lib/boards/np-ax3-tables.ts";

const ARXIV = "2607.04686";

function parseCi(cell: string | undefined): [number, number] | null {
  if (!cell) return null;
  const m = cell.match(/\[\s*([0-9]+(?:\.[0-9]+)?)\s*,\s*([0-9]+(?:\.[0-9]+)?)\s*\]/);
  return m ? [Number(m[1]), Number(m[2])] : null;
}

export default {
  benchmark: "toolfailbench",
  url: `https://arxiv.org/abs/${ARXIV}`,
  feed: `https://arxiv.org/html/${ARXIV}`,
  terms: `Ensemble Clean Tool-Use Rate (CTUR, %) from Table 2 with 95% Wilson confidence intervals from Table 6 of ToolFailBench (arXiv:${ARXIV}).`,
  static: "paper",
  headline: "Ensemble Clean Tool-Use Rate (CTUR, %) across 1,000 diagnostic tool-use tasks",
  stats: {
    ruleCtur: { name: "Rule-Based CTUR", unit: "%" },
    tsr: { name: "Tool Skipping Rate", unit: "%" },
    rir: { name: "Result Ignoring Rate", unit: "%" },
    ofr: { name: "Output Fabrication Rate", unit: "%" },
    utr: { name: "Unnecessary Tool Rate", unit: "%" },
    ctrlAcc: { name: "No-Tool Control Accuracy", unit: "%" },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchHtml(`https://arxiv.org/html/${ARXIV}`);
    const tables = parseLtxTables(html);
    const t2 = findTable(tables, /^Table\s+2\b/i);
    const t6 = findTable(tables, /^Table\s+6\b/i);
    const cis = new Map<string, [number, number]>();
    for (const r of t6.rows.slice(1)) {
      const m = cleanModel(r[0]);
      const ci = parseCi(r[2]);
      if (m && ci) cis.set(m, ci);
    }
    const rows: LeaderboardRow[] = [];
    for (const r of t2.rows.slice(1)) {
      const model = cleanModel(r[1]);
      const score = firstNum(r[2]);
      if (!model || score == null) continue;
      const metrics: Record<string, number> = {};
      const rule = firstNum(r[3]);
      const tsr = firstNum(r[4]);
      const rir = firstNum(r[5]);
      const ofr = firstNum(r[6]);
      const utr = firstNum(r[7]);
      const ctrl = firstNum(r[8]);
      if (rule != null) metrics.ruleCtur = rule;
      if (tsr != null) metrics.tsr = tsr;
      if (rir != null) metrics.rir = rir;
      if (ofr != null) metrics.ofr = ofr;
      if (utr != null) metrics.utr = utr;
      if (ctrl != null) metrics.ctrlAcc = ctrl;
      const ci = cis.get(model);
      rows.push(ci ? { model, score, low: ci[0], high: ci[1], metrics } : { model, score, metrics });
    }
    return rows;
  },
} satisfies Leaderboard;
