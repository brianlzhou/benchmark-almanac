import type { Leaderboard, LeaderboardRow } from "./types.ts";
import { fetchArxivHtml, parseLtxTables, firstNum, guardSnapshot, isRefRow, round } from "../lib/boards/np-ax6-tables.ts";

const ARXIV = "2602.14743";

export default {
  benchmark: "llmstructbench",
  static: "paper",
  url: `https://arxiv.org/abs/${ARXIV}`,
  feed: `https://arxiv.org/html/${ARXIV}`,
  terms: `Static paper results from LLMStructBench (arXiv:${ARXIV}) HTML Table V.`,
  headline: "LLMStructBench composite structured-extraction Score (%) combining token-level F1_micro and document-level DOC_micro from Table V (reported proportions scaled to percent).",
  parts: {
    f1Micro: "F1_micro",
    docMicro: "DOC_micro",
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV);
    const t = parseLtxTables(html).find((x) => /TABLE V\b/i.test(x.caption) && /Model performance leaderboard/i.test(x.caption));
    if (!t) throw new Error("llmstructbench: Table V not found");
    const toPct = (v: number) => round(v <= 1 ? v * 100 : v, 1);
    const rows: LeaderboardRow[] = [];
    for (const r of t.rows.slice(1)) {
      const fam = (r[0] ?? "").trim();
      const size = (r[1] ?? "").replace(/\s+/g, "").replace(/\*$/g, "").trim();
      if (!fam || isRefRow(fam) || fam.startsWith("*")) continue;
      const sc = firstNum(r[4]);
      if (sc === undefined) continue;
      let model = fam;
      if (/^GPT-4o$/i.test(fam)) model = "GPT-4o";
      else if (/^Deepseek-R1$/i.test(fam)) {
        if (size === "70B") model = "DeepSeek-R1-Distill-Llama-70B";
        else if (size === "8B") model = "DeepSeek-R1-Distill-Llama-8B";
        else if (size === "32B") model = "DeepSeek-R1-Distill-Qwen-32B";
        else if (size === "14B") model = "DeepSeek-R1-Distill-Qwen-14B";
        else if (size === "7B") model = "DeepSeek-R1-Distill-Qwen-7B";
        else if (size === "1.5B") model = "DeepSeek-R1-Distill-Qwen-1.5B";
      } else if (/^Phi3$/i.test(fam)) model = size === "14B" ? "Phi-3-medium" : "Phi-3-mini";
      else if (/^Phi3\.5$/i.test(fam)) model = "Phi-3.5-mini";
      else if (/^Phi4-mini$/i.test(fam)) model = "Phi-4-mini";
      else if (/^Phi4$/i.test(fam)) model = "Phi-4";
      else if (/^Gemma3$/i.test(fam)) model = `Gemma 3 ${size}`;
      else if (/^Llama3\.1$/i.test(fam)) model = `Llama 3.1 ${size}`;
      else if (/^Llama3\.3$/i.test(fam)) model = `Llama 3.3 ${size}`;
      else if (/^Qwen3$/i.test(fam)) model = `Qwen3-${size}`;
      const metrics: Record<string, number> = {};
      const f1 = firstNum(r[2]); if (f1 !== undefined) metrics.f1Micro = toPct(f1);
      const dm = firstNum(r[3]); if (dm !== undefined) metrics.docMicro = toPct(dm);
      rows.push({ model: guardSnapshot(model), score: toPct(sc), metrics });
    }
    if (rows.length < 20) throw new Error(`llmstructbench: expected >=20 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
