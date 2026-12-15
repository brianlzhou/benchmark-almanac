import type { Leaderboard, LeaderboardRow } from "./types.ts";
import { cleanModel, findTable, firstNum, fetchHtml, guardSnapshot, parseLtxTables } from "../lib/boards/np-ax3-tables.ts";

const ARXIV = "2607.11079";

function normModel(raw: string): string {
  const m = cleanModel(raw);
  if (m === "Qwen 3-235B-Instruct") return "Qwen3-235B-Instruct (unversioned)";
  if (m === "Qwen 3.5-397B-A17B") return "Qwen3.5-397B-A17B";
  return guardSnapshot(m);
}

export default {
  benchmark: "sdabench",
  url: `https://arxiv.org/abs/${ARXIV}`,
  feed: `https://arxiv.org/html/${ARXIV}`,
  terms: `Zero-shot open-ended scientific data analysis accuracy (%) on SDA-Synth from Table 2 of SDABench (arXiv:${ARXIV}), excluding task-fine-tuned checkpoints.`,
  static: "paper",
  headline: "Open-ended question (OEQ) accuracy (%) on SDA-Synth across six analytical capabilities",
  parts: {
    descriptive: { name: "Descriptive" },
    inferential: { name: "Inferential" },
    exploratory: { name: "Exploratory" },
    predictive: { name: "Predictive" },
    causal: { name: "Causal" },
    mechanistic: { name: "Mechanistic" },
  },
  stats: {
    mcqOverall: { name: "MCQ Overall", unit: "%" },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchHtml(`https://arxiv.org/html/${ARXIV}`);
    const table = findTable(parseLtxTables(html), /^Table\s+2\b/i);
    const keys = ["descriptive", "inferential", "exploratory", "predictive", "causal", "mechanistic"];
    const rows: LeaderboardRow[] = [];
    let inFinetuned = false;
    let open: boolean | undefined;
    for (const r of table.rows.slice(2)) {
      const groupLabel = r[0]?.trim();
      if (groupLabel === 'Open-source LLMs') { open = true; continue; }
      if (groupLabel === 'Closed-source LLMs') { open = false; continue; }
      const raw = cleanModel(r[0]);
      if (/^Fine-tuned/i.test(raw)) {
        inFinetuned = true;
        continue;
      }
      if (inFinetuned || /^Average\b/i.test(raw) || /^FT\s+/i.test(raw)) continue;
      const score = firstNum(r[1]);
      if (!raw || score == null) continue;
      const metrics: Record<string, number> = {};
      keys.forEach((k, i) => {
        const v = firstNum(r[i + 2]);
        if (v != null) metrics[k] = v;
      });
      const mcq = firstNum(r[8]);
      if (mcq != null) metrics.mcqOverall = mcq;
      rows.push({ model: normModel(raw), ...(open !== undefined ? { open } : {}), score, metrics });
    }
    return rows;
  },
} satisfies Leaderboard;
