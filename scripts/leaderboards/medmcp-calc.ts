import type { Leaderboard, LeaderboardRow } from "./types.ts";
import { fetchArxivHtml, parseLtxTables, firstNum, guardSnapshot, isRefRow, round } from "../lib/boards/np-ax6-tables.ts";

const ARXIV = "2601.23049";

const MAP: Record<string, string> = {
  "Qwen3-235B-Instruct-2507": "Qwen3-235B-A22B-Instruct-2507",
  "Qwen3-235B-Thinking-2507": "Qwen3-235B-A22B-Thinking-2507",
  "Qwen3-VL-235B": "Qwen3-VL-235B-A22B",
  "Qwen3-Next-80B-Instruct": "Qwen3-Next-80B-A3B-Instruct",
  "Qwen3-Next-80B-Thinking": "Qwen3-Next-80B-A3B-Thinking",
  "Qwen3-30B-Instruct-2507": "Qwen3-30B-A3B-Instruct-2507",
  "Qwen3-30B-Thinking-2507": "Qwen3-30B-A3B-Thinking-2507",
  "MedGemma-27B-IT": "MedGemma 27B",
};

export default {
  benchmark: "medmcp-calc",
  static: "paper",
  url: `https://arxiv.org/abs/${ARXIV}`,
  feed: `https://arxiv.org/html/${ARXIV}`,
  terms: `Static paper results from MedMCP-Calc (arXiv:${ARXIV}) HTML Table 2.`,
  headline: "MedMCP-Calc overall clinical question pass rate (QP %) across four medical calculator domains from Table 2, with overall calculator selection (CS) and execution accuracy (EA) in stats.",
  stats: {
    overallCs: { name: "Overall Calculator Selection (CS)", unit: "%", better: "higher" },
    overallEa: { name: "Overall Execution Accuracy (EA)", unit: "%", better: "higher" },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV);
    const t = parseLtxTables(html).find((x) => /Table 2\b/i.test(x.caption) && /MedMCP-Calc/i.test(x.caption));
    if (!t) throw new Error("medmcp-calc: Table 2 not found");
    const rows: LeaderboardRow[] = [];
    for (const r of t.rows.slice(2)) {
      const raw = (r[0] ?? "").trim();
      if (!raw || isRefRow(raw) || /LLMs$|^Ours$/i.test(raw)) continue;
      const qp = firstNum(r[17]);
      if (qp === undefined) continue;
      let model = MAP[raw] ?? raw;
      let setting: string | undefined;
      if (/^Qwen3-235B\s+non-thinking$/i.test(raw)) { model = "Qwen3-235B-A22B"; setting = "non-thinking"; }
      else if (/^Qwen3-235B\s+thinking$/i.test(raw)) { model = "Qwen3-235B-A22B"; setting = "thinking"; }
      const metrics: Record<string, number> = {};
      const cs = firstNum(r[15]); if (cs !== undefined) metrics.overallCs = round(cs, 2);
      const ea = firstNum(r[16]); if (ea !== undefined) metrics.overallEa = round(ea, 2);
      rows.push({ model: guardSnapshot(model), ...(setting ? { setting } : {}), score: round(qp, 2), metrics });
    }
    if (rows.length < 20) throw new Error(`medmcp-calc: expected >=20 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
