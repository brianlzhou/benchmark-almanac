import type { Leaderboard, LeaderboardRow } from "./types.ts";
import { fetchArxivHtml, parseLtxTables, firstNum, guardSnapshot, isRefRow, round } from "../lib/boards/np-ax6-tables.ts";

const ARXIV = "2603.14465";

export default {
  benchmark: "agentprocessbench",
  static: "paper",
  url: `https://arxiv.org/abs/${ARXIV}`,
  feed: `https://arxiv.org/html/${ARXIV}`,
  terms: `Static paper results from AgentProcessBench (arXiv:${ARXIV}) HTML Table 3.`,
  headline: "AgentProcessBench average step-level verification accuracy (StepAcc %) across HotPotQA, GAIA, BFCL, and tau2-Bench trajectories from Table 3, with average FirstErrAcc in stats.",
  parts: {
    hotpotqa: "HotPotQA StepAcc",
    gaia: "GAIA StepAcc",
    bfcl: "BFCL StepAcc",
    tau2: "tau2-Bench StepAcc",
  },
  stats: {
    firstErrAcc: { name: "Average FirstErrAcc", unit: "%", better: "higher" },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV);
    const t = parseLtxTables(html).find((x) => /Table 3\b/i.test(x.caption) && /AgentProcessBench/i.test(x.caption));
    if (!t) throw new Error("agentprocessbench: Table 3 not found");
    const rows: LeaderboardRow[] = [];
    for (const r of t.rows.slice(2)) {
      const raw = (r[0] ?? "").trim();
      if (!raw || isRefRow(raw) || /Models\s*\(/i.test(raw)) continue;
      const avg = firstNum(r[9]);
      if (avg === undefined) continue;
      let model = raw;
      let setting: string | undefined;
      if (/^GPT-5\.2-Thinking\s*\(medium\)$/i.test(raw)) { model = "GPT-5.2"; setting = "thinking, medium"; }
      else if (/^(DeepSeek-V3\.2|Gemini-3-Flash-Preview|Kimi-K2\.5|Qwen3-4B|Qwen3-8B)-Thinking$/i.test(raw)) {
        model = raw.replace(/-Thinking$/i, "");
        setting = "thinking";
      }
      const metrics: Record<string, number> = {};
      const hp = firstNum(r[1]); if (hp !== undefined) metrics.hotpotqa = round(hp, 1);
      const ga = firstNum(r[3]); if (ga !== undefined) metrics.gaia = round(ga, 1);
      const bf = firstNum(r[5]); if (bf !== undefined) metrics.bfcl = round(bf, 1);
      const t2 = firstNum(r[7]); if (t2 !== undefined) metrics.tau2 = round(t2, 1);
      const fe = firstNum(r[10]); if (fe !== undefined) metrics.firstErrAcc = round(fe, 1);
      rows.push({ model: guardSnapshot(model), score: round(avg, 1), ...(setting ? { setting } : {}), metrics });
    }
    if (rows.length < 16) throw new Error(`agentprocessbench: expected >=16 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
