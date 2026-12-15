import type { Leaderboard, LeaderboardRow } from "./types.ts";
import { fetchArxivHtml, parseLtxTables, guardSnapshot, isRefRow, round } from "../lib/boards/np-ax6-tables.ts";

const ARXIV = "2601.07602";

function parseLeadNum(cell: string | undefined): number | undefined {
  const m = (cell ?? "").trim().match(/^(-?(?:\d+(?:\.\d+)?|\.\d+))/);
  return m ? Number(m[1]) : undefined;
}

export default {
  benchmark: "oodeval",
  static: "paper",
  url: `https://arxiv.org/abs/${ARXIV}`,
  feed: `https://arxiv.org/html/${ARXIV}`,
  terms: `Static paper results from OODEval (arXiv:${ARXIV}) HTML Table 10.`,
  headline: "OODEval overall CLUE object-oriented design fidelity score (%) across 29 models from Table 10 (reported proportions scaled to percent), with class, attribute, method, and relation scores in parts and pass@1 in stats.",
  parts: {
    clueClass: "CLUE Class",
    clueAttr: "CLUE Attribute",
    clueMethod: "CLUE Method",
    clueRel: "CLUE Relation",
  },
  stats: {
    passAt1: { name: "pass@1", unit: "%", better: "higher" },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV);
    const t = parseLtxTables(html).find((x) => /Table 10\b/i.test(x.caption) && /OODEval/i.test(x.caption));
    if (!t) throw new Error("oodeval: Table 10 not found");
    const toPct = (v: number) => round(v <= 1 ? v * 100 : v, 1);
    const rows: LeaderboardRow[] = [];
    for (const r of t.rows.slice(1)) {
      const raw = (r[0] ?? "").trim();
      if (!raw || isRefRow(raw)) continue;
      const clue = parseLeadNum(r[2]);
      if (clue === undefined) continue;
      let model = raw;
      if (/^llama3\.1-(8b|70b)-it$/i.test(raw)) model = raw.replace(/^llama3\.1-/i, "Llama-3.1-").replace(/-it$/i, "-Instruct");
      else if (/^codellama-(7b|13b|34b)-it$/i.test(raw)) model = raw.replace(/^codellama-/i, "CodeLlama-").replace(/-it$/i, "-Instruct");
      else if (/^codellama-(7b|13b|34b)$/i.test(raw)) model = raw.replace(/^codellama-/i, "CodeLlama-") + "-Base";
      else if (/^gemma3-(4b|12b|27b)-pt$/i.test(raw)) model = raw.replace(/^gemma3-/i, "Gemma-3-").replace(/-pt$/i, "-Base");
      else if (/^gemma3-(4b|12b|27b)-it$/i.test(raw)) model = raw.replace(/^gemma3-/i, "Gemma-3-").replace(/-it$/i, "-it");
      else if (/^qwen3-coder-30b$/i.test(raw)) model = "Qwen3-Coder-30B-A3B";
      const metrics: Record<string, number> = {};
      const p1 = parseLeadNum(r[1]); if (p1 !== undefined) metrics.passAt1 = toPct(p1);
      const cc = parseLeadNum(r[3]); if (cc !== undefined) metrics.clueClass = toPct(cc);
      const ca = parseLeadNum(r[4]); if (ca !== undefined) metrics.clueAttr = toPct(ca);
      const cm = parseLeadNum(r[5]); if (cm !== undefined) metrics.clueMethod = toPct(cm);
      const cr = parseLeadNum(r[6]); if (cr !== undefined) metrics.clueRel = toPct(cr);
      rows.push({ model: guardSnapshot(model), score: toPct(clue), metrics });
    }
    if (rows.length < 25) throw new Error(`oodeval: expected >=25 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
