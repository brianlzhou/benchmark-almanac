import type { Leaderboard, LeaderboardRow } from "./types.ts";
import { fetchArxivHtml, parseLtxTables, firstNum, guardSnapshot, isRefRow, round } from "../lib/boards/np-ax6-tables.ts";

const ARXIV = "2602.22465";

export default {
  benchmark: "constraintbench-direct-optimization",
  static: "paper",
  url: `https://arxiv.org/abs/${ARXIV}`,
  feed: `https://arxiv.org/html/${ARXIV}`,
  terms: `Static paper results from ConstraintBench (arXiv:${ARXIV}) HTML Table 3.`,
  headline: "ConstraintBench aggregate solution feasibility rate (%) across ten direct combinatorial optimization domains from Table 3, with objective quality and optimality rate in stats.",
  stats: {
    maxOutputTokens: { name: 'Output token limit', unit: 'tokens' },
    reasoningBudget: { name: 'OpenAI reasoning token budget', unit: 'tokens', note: 'High reasoning effort, Table 7.' },
    objQuality: { name: "Objective Quality", unit: "%", better: "higher" },
    pctOptimal: { name: "Optimal Solution Rate", unit: "%", better: "higher" },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV);
    const tables = parseLtxTables(html);
    const t = tables.find((x) => /Table 3\b/i.test(x.caption) && /Aggregate results/i.test(x.caption));
    if (!t) throw new Error("constraintbench-direct-optimization: Table 3 not found");
    const protocol = tables.find((x) => /^Table 7\b.*Evaluation hyperparameters/.test(x.caption));
    const limit = (key: string) => {
      const cell = protocol?.rows.find((r) => r[0] === key)?.[1];
      const value = cell?.match(/^([\d,]+)(?: \(effort: high\))?$/);
      return value ? Number(value[1].replace(/,/g, '')) : undefined;
    };
    const maxOutputTokens = limit('Max output tokens');
    const reasoningBudget = limit('Reasoning tokens (OpenAI)');
    const trials = limit('Trials per task');
    const openAI = new Set(['GPT-5.2-pro', 'GPT-5.2', 'o4-mini']);
    const rows: LeaderboardRow[] = [];
    for (const r of t.rows.slice(1)) {
      const raw = (r[0] ?? "").trim();
      if (!raw || isRefRow(raw)) continue;
      const feas = firstNum(r[1]);
      if (feas === undefined) continue;
      const metrics: Record<string, number> = {};
      const oq = firstNum(r[2]); if (oq !== undefined) metrics.objQuality = round(oq, 1);
      const opt = firstNum(r[3]); if (opt !== undefined) metrics.pctOptimal = round(opt, 1);
      if (maxOutputTokens !== undefined) metrics.maxOutputTokens = maxOutputTokens;
      if (reasoningBudget !== undefined && openAI.has(raw)) metrics.reasoningBudget = reasoningBudget;
      rows.push({ model: guardSnapshot(raw), ...(trials !== undefined ? { trials } : {}), score: round(feas, 1), metrics });
    }
    if (rows.length < 6) throw new Error(`constraintbench-direct-optimization: expected >=6 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
