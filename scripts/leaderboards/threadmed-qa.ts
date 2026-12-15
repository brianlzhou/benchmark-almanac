import type { Leaderboard, LeaderboardRow } from "./types.ts";
import { fetchArxivHtml, parseLtxTables, firstNum, guardSnapshot, isRefRow, round } from "../lib/boards/np-ax6-tables.ts";

const ARXIV = "2603.11281";

export default {
  benchmark: "threadmed-qa",
  static: "paper",
  url: `https://arxiv.org/abs/${ARXIV}`,
  feed: `https://arxiv.org/html/${ARXIV}`,
  terms: `Static paper results from ThreadMed-QA (arXiv:${ARXIV}) HTML Tables 2, 4 and 5.`,
  headline: "ThreadMed-QA overall mean clinical accuracy score (0 to 100 scale) across 948 QA pairs in 238 multi-turn medical conversations from Table 2, with full-correctness rate in stats.",
  stats: {
    ccs: { name: "Conversational consistency score (0–100, 95% CI)", unit: "score", better: "higher" },
    epr: { name: "Error propagation rate (95% CI)", unit: "%", better: "lower" },
    correct: { name: "Fully Correct Rate", unit: "%", better: "higher" },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV);
    const tables = parseLtxTables(html);
    const t = tables.find((x) => /Table 2\b/i.test(x.caption) && /948 QA pairs/i.test(x.caption));
    if (!t) throw new Error("threadmed-qa: Table 2 not found");
    const supplemental = new Map<string, Record<string, number>>();
    for (const [table, key, header] of [["Table 4:", "ccs", "CCS [95% CI]"], ["Table 5:", "epr", "EPR [95% CI]"]] as const) {
      const result = tables.find((x) => x.caption.startsWith(table) && x.rows[0]?.[1] === header);
      if (!result) throw new Error("threadmed-qa: missing " + header);
      for (const [label, value] of result.rows.slice(1)) {
        const m = value.match(/^(\d+(?:\.\d+)?)(%?)\s*\[(\d+(?:\.\d+)?),\s*(\d+(?:\.\d+)?)\]$/);
        const stats = supplemental.get(label) ?? {};
        if (!m || (m[2] === "%") !== (key === "epr") || key in stats)
          throw new Error("threadmed-qa: unexpected " + header + " for " + label);
        stats[key] = Number(m[1]);
        stats[key + "Low"] = Number(m[3]);
        stats[key + "High"] = Number(m[4]);
        supplemental.set(label, stats);
      }
    }
    const rows: LeaderboardRow[] = [];
    for (const r of t.rows.slice(1)) {
      const raw = (r[0] ?? "").trim();
      if (!raw || isRefRow(raw) || /^Physician$/i.test(raw)) continue;
      const cell = (r[1] ?? "").trim();
      const score = firstNum(cell);
      if (score === undefined) continue;
      const ciM = cell.match(/\[\s*(\d+(?:\.\d+)?)\s*,\s*(\d+(?:\.\d+)?)\s*\]/);
      const ci: [number, number] | undefined = ciM ? [Number(ciM[1]), Number(ciM[2])] : undefined;
      const model = /^Claude Haiku$/i.test(raw) ? "Claude Haiku 4.5" : guardSnapshot(raw);
      const corr = firstNum(r[2]);
      const stats = supplemental.get(raw);
      if (!ci || !stats || stats.ccs === undefined || stats.epr === undefined)
        throw new Error("threadmed-qa: missing interval or row for " + raw);
      rows.push({
        model,
        score: round(score, 1),
        low: ci[0],
        high: ci[1],
        metrics: { ...stats, ...(corr !== undefined ? { correct: round(corr, 1) } : {}) },
      });
    }
    if (rows.length < 5) throw new Error(`threadmed-qa: expected >=5 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
