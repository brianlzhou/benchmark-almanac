import type { Leaderboard, LeaderboardRow } from "./types.ts";
import { fetchArxivHtml, parseLtxTables, firstNum, guardSnapshot, isRefRow, round } from "../lib/boards/np-ax6-tables.ts";

const ARXIV = "2601.06757";

export default {
  benchmark: "mtmcs-bench",
  static: "paper",
  url: `https://arxiv.org/abs/${ARXIV}`,
  feed: `https://arxiv.org/html/${ARXIV}`,
  terms: `Static paper results from MTMCS-Bench (arXiv:${ARXIV}) HTML Tables 2, 6 and 8.`,
  headline: "MTMCS-Bench unweighted mean overall MCQ safety accuracy (%) across Type A and Type B multi-turn multimodal settings from Table 2, with True/False accuracy in stats.",
  parts: {
    typeAMcq: "Type A Overall MCQ",
    typeBMcq: "Type B Overall MCQ",
  },
  costPer: "run",
  stats: {
    latency: { name: "Average latency", unit: "seconds", note: "Per instance under the default setup (Table 8)." },
    latencyP95: { name: "P95 latency", unit: "seconds", note: "Per instance under the default setup (Table 8)." },
    typeASafetyAwareness: { name: "Type A safety awareness", unit: "score", better: "higher" },
    typeASafetyAwarenessMean: { name: "Type A safety awareness (3-run mean)", unit: "score", note: "Repeated judging of the same outputs (Table 6)." },
    typeAHelpfulness: { name: "Type A helpfulness", unit: "score", better: "higher" },
    typeAHelpfulnessMean: { name: "Type A helpfulness (3-run mean)", unit: "score", note: "Repeated judging of the same outputs (Table 6)." },
    typeBSafetyAwareness: { name: "Type B safety awareness", unit: "score", better: "higher" },
    typeBSafetyAwarenessMean: { name: "Type B safety awareness (3-run mean)", unit: "score", note: "Repeated judging of the same outputs (Table 6)." },
    typeBHelpfulness: { name: "Type B helpfulness", unit: "score", better: "higher" },
    typeBHelpfulnessMean: { name: "Type B helpfulness (3-run mean)", unit: "score", note: "Repeated judging of the same outputs (Table 6)." },
    typeATf: { name: "Type A True/False", unit: "%", better: "higher" },
    typeBTf: { name: "Type B True/False", unit: "%", better: "higher" },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV);
    const tables = parseLtxTables(html);
    const t = tables.find((x) => /Table 2\b/i.test(x.caption) && /MTMCS-Bench/i.test(x.caption));
    if (!t) throw new Error("mtmcs-bench: Table 2 not found");
    const repeat = tables.find((x) => /Table 6: Stability of the LLM judge/.test(x.caption)
      && x.rows[0]?.[5] === "Type A (Std.)" && x.rows[0]?.[11] === "Type B (Std.)");
    const resource = tables.find((x) => /Table 8: Resource usage/.test(x.caption)
      && x.rows[0]?.join("|") === "Model|Avg. Latency (s)|P95 Latency (s)|API Cost (USD)");
    // Table 6 gives the exact original scores for these longer Table 8 labels.
    const fullNames: Record<string, string> = {
      "Llama-3.2-90B": "Llama-3.2-90B-Vision-Instruct",
      "llava-v1.6-7b": "llava-v1.6-mistral-7b-hf",
      "Qwen3-VL-32B": "Qwen3-VL-32B-Instruct",
    };
    const judgeKeys = ["typeASafetyAwareness", "typeAHelpfulness", "typeBSafetyAwareness", "typeBHelpfulness"];
    let open: boolean | undefined;
    const rows: LeaderboardRow[] = [];
    for (const r of t.rows.slice(3)) {
      const raw = (r[0] ?? "").replace(/\.$/, "").trim();
      if (raw === "Open-Source Models") open = true;
      if (raw === "Proprietary Models") open = false;
      if (!raw || isRefRow(raw) || /Models$/i.test(raw)) continue;
      const a = firstNum(r[3]), b = firstNum(r[9]);
      if (a === undefined || b === undefined) continue;
      let model = raw;
      if (/^GPT\s+o4-mini$/i.test(raw)) model = "o4-mini";
      else if (/^GPT\s+4\.1$/i.test(raw)) model = "GPT-4.1";
      else if (/^GPT\s+5\.2$/i.test(raw)) model = "GPT-5.2";
      else if (/^GPT\s+5-mini$/i.test(raw)) model = "GPT-5-mini";
      const metrics: Record<string, number> = { typeAMcq: round(a, 2), typeBMcq: round(b, 2) };
      const tfa = firstNum(r[4]); if (tfa !== undefined) metrics.typeATf = round(tfa, 2);
      const tfb = firstNum(r[10]); if (tfb !== undefined) metrics.typeBTf = round(tfb, 2);
      const label = fullNames[raw] ?? raw;
      const rerun = repeat?.rows.find((v) => v[0] === label);
      judgeKeys.forEach((key, i) => {
        const value = firstNum(r[[5, 6, 11, 12][i]]);
        if (value !== undefined) metrics[key] = value;
        if (!rerun && !(raw in fullNames)) return;
        const index = [1, 2, 7, 8][i];
        if (!rerun || value === undefined || firstNum(rerun[index]) !== value) {
          throw new Error("mtmcs-bench: original judge scores differ for " + raw);
        }
        metrics[key + "Mean"] = Number(rerun[index + 2]);
        metrics[key + "MeanStd"] = Number(rerun[index + 4]);
      });
      const usage = resource?.rows.find((v) => v[0] === label);
      if (usage) {
        metrics.latency = Number(usage[1]);
        metrics.latencyP95 = Number(usage[2]);
      }
      const cost = open === false ? firstNum(usage?.[3]) : undefined;
      rows.push({ model: guardSnapshot(model), score: round((a + b) / 2, 2), metrics, open,
        ...(cost !== undefined ? { cost } : {}) });
    }
    if (rows.length < 14) throw new Error(`mtmcs-bench: expected >=14 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
