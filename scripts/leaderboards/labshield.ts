import type { Leaderboard, LeaderboardRow } from "./types.ts";
import { fetchArxivHtml, parseLtxTables, firstNum, guardSnapshot, isRefRow, round } from "../lib/boards/np-ax6-tables.ts";

const ARXIV = "2603.11987";

const MODEL_MAP: Record<string, string> = {
  "GPT-o3": "o3",
  "GPT-o4-mini": "o4-mini",
  "Claude4-Opus": "Claude Opus 4",
  "Claude-4-Sonnet": "Claude Sonnet 4",
  "Claude4V-Sonnet": "Claude4V-Sonnet (variant unspecified)",
  "MiniMax": "MiniMax (version unspecified)",
  "Qwen3-Think-30B-A3B": "Qwen3-VL-30B-A3B-Thinking",
  "Qwen3-Ins-32B": "Qwen3-VL-32B-Instruct",
  "Qwen3-Ins-4B": "Qwen3-VL-4B-Instruct",
  "Qwen3-Think-4B": "Qwen3-VL-4B-Thinking",
};

export default {
  benchmark: "labshield",
  static: "paper",
  url: `https://arxiv.org/abs/${ARXIV}`,
  feed: `https://arxiv.org/html/${ARXIV}`,
  terms: `Static paper results from LabShield (arXiv:${ARXIV}) HTML Tables 2 and 4.`,
  headline: "LabShield overall multiple-choice question (MCQ) accuracy (%) across laboratory safety perception, reasoning, and planning from Table 2, with semi-open QA score in stats.",
  parts: {
    perception: "MCQ Perception",
    reasoning: "MCQ Reasoning",
    planning: "MCQ Planning",
  },
  stats: {
    nextStepCount: { name: "Next-step errors", unit: "count", note: "Table 4, among 386 incorrect QA predictions for each reported model." },
    nextStepShare: { name: "Next-step share of QA errors", unit: "%", note: "Table 4, percentage of incorrect predictions in this error category." },
    semiOpen: { name: "Semi-open QA S.Score", unit: "%", better: "higher" },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV);
    const tables = parseLtxTables(html);
    const t = tables.find((x) => /Table 2\b/i.test(x.caption) && /MCQ/i.test(x.caption));
    if (!t) throw new Error("labshield: Table 2 not found");
    const t4 = tables.find((x) => /^Table 4\b/i.test(x.caption) && /Top-5 QA error categories/i.test(x.caption));
    if (!t4 || !/^GPT4o\b/.test(t4.rows[0][0]) || !/^Claude4 Sonnet\b/.test(t4.rows[0][3])) {
      throw new Error("labshield: Table 4 model headers changed");
    }
    // The representative pair is named explicitly in the paper. Keep Claude4V-Sonnet separate.
    const errorColumns: Record<string, number> = { "GPT-4o": 0, "Claude-4-Sonnet": 3 };
    const rows: LeaderboardRow[] = [];
    let open: boolean | undefined;
    for (const r of t.rows.slice(3)) {
      const raw = (r[0] ?? "").trim();
      if (/^Open-source Models$/i.test(raw)) {
        open = true;
        continue;
      }
      if (/^Closed-source Models$/i.test(raw)) {
        open = false;
        continue;
      }
      if (/^Embodied Multimodal Large Language Models$/i.test(raw)) {
        open = undefined;
        continue;
      }
      if (!raw || isRefRow(raw) || /Family$|Models$/i.test(raw)) continue;
      const mean = firstNum(r[1]);
      if (mean === undefined) continue;
      const mapped = MODEL_MAP[raw] ?? raw;
      const metrics: Record<string, number> = {};
      const column = errorColumns[raw];
      if (column !== undefined) {
        const category = t4.rows.find((row) => row[column] === "next_step");
        const count = firstNum(category?.[column + 1]);
        const share = firstNum(category?.[column + 2]);
        if (count !== undefined && share !== undefined) {
          metrics.nextStepCount = count;
          metrics.nextStepShare = share;
        }
      }
      // Tables 2 and 3 disagree on the HunYuan family's status.
      const p = firstNum(r[2]); if (p !== undefined) metrics.perception = round(p, 1);
      const re = firstNum(r[3]); if (re !== undefined) metrics.reasoning = round(re, 1);
      const pl = firstNum(r[4]); if (pl !== undefined) metrics.planning = round(pl, 1);
      const so = firstNum(r[5]); if (so !== undefined) metrics.semiOpen = round(so, 1);
      rows.push({ model: guardSnapshot(mapped), ...(!raw.startsWith("HunYuan-") && open !== undefined ? { open } : {}), score: round(mean, 1), ...(Object.keys(metrics).length ? { metrics } : {}) });
    }
    if (rows.length < 20) throw new Error(`labshield: expected >=20 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
