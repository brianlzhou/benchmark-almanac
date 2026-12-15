import type { Leaderboard, LeaderboardRow } from "./types.ts";
import { fetchArxivHtml, parseLtxTables, firstNum, guardSnapshot, isRefRow, round } from "../lib/boards/np-ax7-tables.ts";

const ARXIV = "2511.19875";

// Exact Hugging Face checkpoints specified in Section 5.1.2 footnotes
function normalizeModel(raw: string): string {
  const s = raw.trim();
  if (/^Qwen3-30B-A3B$/i.test(s)) return "Qwen3-30B-A3B-Instruct-2507";
  if (/^Llama-3\.1-8B$/i.test(s)) return "Llama-3.1-8B-Instruct";
  if (/^Mistral-Small-3\.2-24B$/i.test(s)) return "Mistral Small 3.2";
  return guardSnapshot(s);
}

function normalizeStrategy(raw: string): string {
  const s = raw.trim();
  if (/^few-shots$/i.test(s)) return "few-shot";
  return s;
}

export default {
  benchmark: "codefuse-commiteval",
  static: "paper",
  url: `https://arxiv.org/abs/${ARXIV}`,
  feed: `https://arxiv.org/html/${ARXIV}`,
  terms: `Static paper results from CodeFuse-CommitEval (arXiv:${ARXIV}, CC BY 4.0) HTML Tables 2 and 3 (checkpoints from Section 5.1.2).`,
  headline: "CodeFuse-CommitEval commit message and code diff inconsistency detection accuracy (%) under vanilla, 20 LoC context, few-shot, and CoT prompting from Tables 2 and 3, with precision, recall, specificity, and MCC in stats.",
  stats: {
    precision: { name: "Precision", unit: "%", better: "higher" },
    recall: { name: "Recall", unit: "%", better: "higher" },
    specificity: { name: "Specificity", unit: "%", better: "higher" },
    mcc: { name: "Matthews Correlation Coefficient (MCC)", unit: "score", better: "higher" },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV);
    const tables = parseLtxTables(html);
    const t2 = tables.find((x) => /Table 2\b/i.test(x.caption) && /vanilla prompt/i.test(x.caption));
    const t3 = tables.find((x) => /Table 3\b/i.test(x.caption) && /extra 20 adjacent/i.test(x.caption));
    if (!t2 || !t3) throw new Error("codefuse-commiteval: Tables 2 or 3 not found");

    const rows: LeaderboardRow[] = [];
    for (const r of t2.rows.slice(1)) {
      const raw = (r[0] ?? "").trim();
      if (!raw || isRefRow(raw)) continue;
      const acc = firstNum(r[1]);
      if (acc === undefined) continue;
      const metrics: Record<string, number> = {};
      const pre = firstNum(r[2]); if (pre !== undefined) metrics.precision = round(pre, 2);
      const rec = firstNum(r[3]); if (rec !== undefined) metrics.recall = round(rec, 2);
      const spec = firstNum(r[4]); if (spec !== undefined) metrics.specificity = round(spec, 2);
      const mcc = firstNum(r[5]); if (mcc !== undefined) metrics.mcc = round(mcc, 4);
      const tok = firstNum(r[6]);
      rows.push({
        model: normalizeModel(raw),
        setting: "vanilla",
        score: round(acc, 2),
        ...(tok !== undefined ? { tokens: round(tok, 2) } : {}),
        metrics,
      });
    }

    for (const r of t3.rows.slice(1)) {
      const raw = (r[0] ?? "").trim();
      const strat = (r[1] ?? "").trim();
      if (!raw || !strat || isRefRow(raw)) continue;
      const acc = firstNum(r[2]);
      if (acc === undefined) continue;
      const metrics: Record<string, number> = {};
      const pre = firstNum(r[3]); if (pre !== undefined) metrics.precision = round(pre, 2);
      const rec = firstNum(r[4]); if (rec !== undefined) metrics.recall = round(rec, 2);
      const spec = firstNum(r[5]); if (spec !== undefined) metrics.specificity = round(spec, 2);
      const mcc = firstNum(r[6]); if (mcc !== undefined) metrics.mcc = round(mcc, 4);
      const tok = firstNum(r[7]);
      rows.push({
        model: normalizeModel(raw),
        setting: normalizeStrategy(strat),
        score: round(acc, 2),
        ...(tok !== undefined ? { tokens: round(tok, 2) } : {}),
        metrics,
      });
    }

    if (rows.length < 24) throw new Error(`codefuse-commiteval: expected >=24 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
