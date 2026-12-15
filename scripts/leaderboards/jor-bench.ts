import type { Leaderboard, LeaderboardRow } from "./types.ts";
import { cleanModel, findTable, firstNum, fetchHtml, parseLtxTables, round2 } from "../lib/boards/np-ax3-tables.ts";

const ARXIV = "2607.16777";
const FULL_NAMES: Record<string, string> = {
  "Qwen3-8B": "Qwen/Qwen3-8B",
  "Qwen3-32B": "Qwen/Qwen3-32B",
  "Swallow-8B": "tokyotech-llm/Qwen3-Swallow-8B-RL-v0.2",
  "Swallow-32B": "tokyotech-llm/Qwen3-Swallow-32B-RL-v0.2",
  "CAT-Thinking": "cyberagent/CAT-Thinking-8B",
  "Nemotron": "nvidia/NVIDIA-Nemotron-Nano-9B-v2-JP",
  "GPT-OSS": "openai/gpt-oss-120b",
};

export default {
  benchmark: "jor-bench",
  url: `https://arxiv.org/abs/${ARXIV}`,
  feed: `https://arxiv.org/html/${ARXIV}`,
  terms: `Unweighted 5-dataset macro-average Japanese OR solving accuracy (%) from Table 4 with English comparison from Table 3 of JOR-Bench (arXiv:${ARXIV}).`,
  static: "paper",
  headline: "Macro-average accuracy (%) across five Japanese operations research datasets",
  parts: {
    industryOr: { name: "IndustryOR" },
    mamo: { name: "MAMO" },
    nl4opt: { name: "NL4OPT" },
    optibench: { name: "OptiBench" },
    optmath: { name: "OptMATH" },
  },
  stats: {
    englishAvg: { name: "English 5-Dataset Avg", unit: "%" },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchHtml(`https://arxiv.org/html/${ARXIV}`);
    const tables = parseLtxTables(html);
    const tEn = findTable(tables, /^Table\s+3\b/i);
    const tJa = findTable(tables, /^Table\s+4\b/i);
    const enAvg = new Map<string, number>();
    for (const r of tEn.rows.slice(1)) {
      const m = cleanModel(r[0]);
      const vals = [1, 2, 3, 4, 5].map((i) => firstNum(r[i])).filter((v): v is number => v != null);
      if (m && vals.length === 5) enAvg.set(m, round2(vals.reduce((a, b) => a + b, 0) / 5));
    }
    const keys = ["industryOr", "mamo", "nl4opt", "optibench", "optmath"];
    const rows: LeaderboardRow[] = [];
    for (const r of tJa.rows.slice(1)) {
      const short = cleanModel(r[0]);
      const vals = [1, 2, 3, 4, 5].map((i) => firstNum(r[i]));
      if (!short || vals.some((v) => v == null)) continue;
      const nums = vals as number[];
      const score = round2(nums.reduce((a, b) => a + b, 0) / 5);
      const metrics: Record<string, number> = {};
      keys.forEach((k, i) => {
        metrics[k] = nums[i];
      });
      const ea = enAvg.get(short);
      if (ea !== undefined) metrics.englishAvg = ea;
      rows.push({ model: FULL_NAMES[short] ?? short, score, metrics });
    }
    return rows;
  },
} satisfies Leaderboard;
