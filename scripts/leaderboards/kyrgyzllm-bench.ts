import type { Leaderboard, LeaderboardRow } from "./types.ts";
import { cleanModel, findTable, firstNum, fetchHtml, parseLtxTables } from "../lib/boards/np-ax3-tables.ts";

const ARXIV = "2607.17173";

export default {
  benchmark: "kyrgyzllm-bench",
  url: `https://arxiv.org/abs/${ARXIV}`,
  feed: `https://arxiv.org/html/${ARXIV}`,
  terms: `Zero-shot and few-shot average accuracy (%) across six Kyrgyz tasks from Table 7 of KyrgyzLLM-Bench (arXiv:${ARXIV}).`,
  static: "paper",
  headline: "Average accuracy (%) across six Kyrgyz language understanding tasks",
  parts: {
    kyrgyzMmlu: { name: "KyrgyzMMLU" },
    kyrgyzRc: { name: "KyrgyzRC" },
    winogrande: { name: "WinoGrande" },
    boolq: { name: "BoolQ" },
    hellaswag: { name: "HellaSwag" },
    truthfulqa: { name: "TruthfulQA" },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchHtml(`https://arxiv.org/html/${ARXIV}`);
    const table = findTable(parseLtxTables(html), /^Table\s+7\b/i);
    const keys = ["kyrgyzMmlu", "kyrgyzRc", "winogrande", "boolq", "hellaswag", "truthfulqa"];
    const rows: LeaderboardRow[] = [];
    for (const r of table.rows.slice(2)) {
      const model = cleanModel(r[0]);
      const zsAvg = firstNum(r[7]);
      const fsAvg = firstNum(r[14]);
      if (!model) continue;
      if (zsAvg != null) {
        const metrics: Record<string, number> = {};
        keys.forEach((k, i) => {
          const v = firstNum(r[i + 1]);
          if (v != null) metrics[k] = v;
        });
        rows.push({ model, setting: "zero-shot", score: zsAvg, metrics });
      }
      if (fsAvg != null) {
        const metrics: Record<string, number> = {};
        keys.forEach((k, i) => {
          const v = firstNum(r[i + 8]);
          if (v != null) metrics[k] = v;
        });
        rows.push({ model, setting: "few-shot", score: fsAvg, metrics });
      }
    }
    return rows;
  },
} satisfies Leaderboard;
