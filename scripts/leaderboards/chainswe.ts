import type { Leaderboard, LeaderboardRow } from "./types.ts";
import { cleanModel, findTable, firstNum, fetchHtml, parseLtxTables } from "../lib/boards/np-ax3-tables.ts";

const ARXIV = "2607.02606";

export default {
  benchmark: "chainswe",
  url: `https://arxiv.org/abs/${ARXIV}`,
  feed: `https://arxiv.org/html/${ARXIV}`,
  terms: `Sequential baseline per-bug resolution rate (%) across 100 chains (304 issues) under SWE-Edit from Table 2 of ChainSWE (arXiv:${ARXIV}).`,
  static: "paper",
  headline: "Sequential per-bug resolution rate (%) under the SWE-Edit baseline",
  stats: {
    subAgentChain: { name: 'Sub-Agent (Seq) full-chain resolution', unit: '%', better: 'higher' },
    subAgentCost: { name: 'Sub-Agent (Seq) estimated average cost per chain', unit: 'usd', better: 'lower' },
    subAgentMemPerBug: { name: 'Sub-Agent (Seq+Mem) per-bug resolution', unit: '%', better: 'higher' },
    subAgentMemChain: { name: 'Sub-Agent (Seq+Mem) full-chain resolution', unit: '%', better: 'higher' },
    subAgentMemCost: { name: 'Sub-Agent (Seq+Mem) estimated average cost per chain', unit: 'usd', better: 'lower' },
    subAgentOraclePerBug: { name: 'Sub-Agent (Oracle) per-bug resolution', unit: '%', better: 'higher' },
    subAgentOracleChain: { name: 'Sub-Agent (Oracle) full-chain resolution', unit: '%', better: 'higher' },
    subAgentOracleCost: { name: 'Sub-Agent (Oracle) estimated average cost per chain', unit: 'usd', better: 'lower' },
    chainAcc: { name: "Full-Chain Resolution", unit: "%" },
    costUsd: { name: "Avg Cost", unit: "usd" },
    seqMemPerBug: { name: "Seq+Mem Per-Bug", unit: "%" },
    summarizePerBug: { name: "Summarize Per-Bug", unit: "%" },
    subAgentPerBug: { name: "Sub-Agent Per-Bug", unit: "%" },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchHtml(`https://arxiv.org/html/${ARXIV}`);
    const table = findTable(parseLtxTables(html), /^Table\s+2\b/i);
    if (table.rows[0][8] !== "Sub-Agent" || table.rows[1].slice(8, 11).join("|") !== "Per-Bug|Chain|Cost")
      throw new Error("ChainSWE Table 2 Sub-Agent columns changed");
    const subAgent = new Map<string, Record<string, number>>();
    const byModel = new Map<string, { score: number; metrics: Record<string, number> }>();
    for (const r of table.rows.slice(3)) {
      const model = cleanModel(r[0]);
      const mode = cleanModel(r[1]);
      if (!model) continue;
      const prefix = mode === "Seq" ? "subAgent" : mode === "Seq+Mem" ? "subAgentMem" : mode === "Oracle" ? "subAgentOracle" : undefined;
      if (prefix) {
        const extra = subAgent.get(model) ?? {};
        for (const [offset, suffix] of ["PerBug", "Chain", "Cost"].entries()) {
          if (prefix === "subAgent" && offset === 0) continue; // existing Seq per-bug metric
          const cell = r[8 + offset]?.trim();
          // Percent deltas after the first number refer to the Oracle comparison.
          const number = cell?.match(/^(\d+(?:\.\d+)?)(?:\s+[+-]\s*\d+%)?$/);
          if (!number || prefix + suffix in extra) throw new Error("Unexpected ChainSWE value for " + model + " " + mode);
          extra[prefix + suffix] = Number(number[1]);
        }
        subAgent.set(model, extra);
      }
      if (mode === "Seq") {
        const score = firstNum(r[2]);
        if (score == null) continue;
        const entry = byModel.get(model) ?? { score, metrics: {} };
        entry.score = score;
        const ch = firstNum(r[3]);
        const cost = firstNum(r[4]);
        const sum = firstNum(r[5]);
        const sub = firstNum(r[8]);
        if (ch != null) entry.metrics.chainAcc = ch;
        if (cost != null) entry.metrics.costUsd = cost;
        if (sum != null) entry.metrics.summarizePerBug = sum;
        if (sub != null) entry.metrics.subAgentPerBug = sub;
        byModel.set(model, entry);
      } else if (mode === "Seq+Mem") {
        const sm = firstNum(r[2]);
        if (sm != null) {
          const entry = byModel.get(model) ?? { score: 0, metrics: {} };
          entry.metrics.seqMemPerBug = sm;
          byModel.set(model, entry);
        }
      }
    }
    return [...byModel.entries()]
      .filter(([, v]) => v.score > 0)
      .map(([model, v]) => ({ model, score: v.score, metrics: { ...v.metrics, ...subAgent.get(model) } }));
  },
} satisfies Leaderboard;
