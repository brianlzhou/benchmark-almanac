import type { Leaderboard, LeaderboardRow } from "./types.ts";
import { fetchArxivHtml, parseLtxTables, firstNum, guardSnapshot, isRefRow, round } from "../lib/boards/np-ax6-tables.ts";

const ARXIV = "2602.19643";

export default {
  benchmark: "kghalubench",
  static: "paper",
  url: `https://arxiv.org/abs/${ARXIV}`,
  feed: `https://arxiv.org/html/${ARXIV}`,
  terms: `Static paper results from KGHaluBench (arXiv:${ARXIV}) HTML Table 1.`,
  headline: "KGHaluBench unweighted mean hallucination rate (%) across boundary-of-knowledge (Halu_BOK) and depth-of-knowledge (Halu_DOK) subsets from Table 1 (lower is better), with accuracy and abstention rate in stats.",
  parts: {
    haluBok: "Halu_BOK",
    haluDok: "Halu_DOK",
  },
  stats: {
    accuracy: { name: "Answer Accuracy (W_a)", unit: "%", better: "higher" },
    abstainRate: { name: "Abstention Rate", unit: "%", better: "higher" },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV);
    const t = parseLtxTables(html).find((x) => /Table 1\b/i.test(x.caption) && /KGHaluBench/i.test(x.caption));
    if (!t) throw new Error("kghalubench: Table 1 not found");
    const assessments = t.caption.match(/All models were evaluated across (\d+) assessments/);
    if (!assessments) throw new Error("KGHaluBench assessment count missing");
    if (t.rows[0]?.[2] !== "Model Size" || t.rows[1]?.[2] !== "(Billion)") throw new Error("KGHaluBench model size unit changed");
    const rows: LeaderboardRow[] = [];
    for (const r of t.rows.slice(2)) {
      const raw = (r[0] ?? "").trim();
      if (!raw || isRefRow(raw) || /Models$/i.test(raw)) continue;
      const bok = firstNum(r[5]), dok = firstNum(r[6]);
      if (bok === undefined || dok === undefined) continue;
      let model = raw
        .replace(/-fast$/i, "")
        .replace(/^Llama-3_1-/i, "Llama-3.1-")
        .replace(/^GPT-5-mini-2025-08-7$/i, "GPT-5-mini");
      const metrics: Record<string, number> = { haluBok: round(bok, 2), haluDok: round(dok, 2) };
      const wa = firstNum(r[3]); if (wa !== undefined) metrics.accuracy = round(wa, 2);
      const ab = firstNum(r[4]); if (ab !== undefined) metrics.abstainRate = round(ab, 2);
      rows.push({
        model: guardSnapshot(model),
        score: round((bok + dok) / 2, 2),
        ...(/^\d+(?:\.\d+)?$/.test(r[2]) ? { params: Number(r[2]) } : {}),
        trials: Number(assessments[1]),
        metrics,
      });
    }
    if (rows.length < 22) throw new Error(`kghalubench: expected >=22 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
