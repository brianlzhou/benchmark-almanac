import type { Leaderboard, LeaderboardRow } from "./types.ts";
import { fetchArxivHtml, parseLtxTables, firstNum, guardSnapshot, isRefRow, round } from "../lib/boards/np-ax6-tables.ts";

const ARXIV = "2602.03130";

export default {
  benchmark: "finmtm",
  static: "paper",
  url: `https://arxiv.org/abs/${ARXIV}`,
  feed: `https://arxiv.org/html/${ARXIV}`,
  terms: `Static paper results from FinMTM (arXiv:${ARXIV}) HTML Tables 3 and 5.`,
  headline: "FinMTM unweighted mean score (%) across all eight objective, open-ended, and financial agent tracks for full-benchmark VLMs from Table 3.",
  parts: {
    singleChoice: "Objective Single-Choice",
    multiChoice: "Objective Multi-Choice",
    comprehension: "Open Comprehension",
    calculation: "Open Calculation",
    selfCorr: "Open Self-Correction",
    memory: "Open Memory",
    agentFuzz: "Financial Agent w/ Fuzz",
    agentNoFuzz: "Financial Agent w/o Fuzz",
  },
  stats: {
    turn1: { name: "Turn 1 score", unit: "score", better: "higher" },
    turn2: { name: "Turn 2 score", unit: "score", better: "higher" },
    turn3: { name: "Turn 3 score", unit: "score", better: "higher" },
    turn4: { name: "Turn 4 score", unit: "score", better: "higher" },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV);
    const tables = parseLtxTables(html);
    const t = tables.find((x) => /Table 3\b/i.test(x.caption) && /FinMTM/i.test(x.caption));
    if (!t) throw new Error("finmtm: Table 3 not found");
    const turnTable = tables.find((x) => /^Table 5\b/.test(x.caption) &&
      x.rows[0].slice(1, 5).join() === "Turn 1,Turn 2,Turn 3,Turn 4");
    if (!turnTable) throw new Error("finmtm: Table 5 not found");
    const turns = new Map<string, Record<string, number>>();
    const labels: Record<string, string> = {
      "Qwen3-VL-30B-A3B-Inst.": "Qwen3-VL-30B-A3B-Instruct",
      "Qwen3-VL-30B-A3B-Think.": "Qwen3-VL-30B-A3B-Thinking",
      "Qwen3-VL-32B-Inst.": "Qwen3-VL-32B-Instruct",
      "Qwen3-VL-235B-A22B-Think.": "Qwen3-VL-235B-A22B-Thinking",
    };
    for (const [label, ...cells] of turnTable.rows.slice(1)) {
      // Table 5 says A32B here. Table 3 has only A22B and distinguishes variants.
      if (label === "Qwen3-VL-235B-A32B") continue;
      const model = labels[label] ?? label;
      if (turns.has(model) || !t.rows.some((r) => r[0] === model))
        throw new Error("finmtm: check Table 5 model " + label);
      const metrics: Record<string, number> = {};
      for (let i = 0; i < 4; i++) {
        if (!/^\d+(?:\.\d+)?$/.test(cells[i])) throw new Error("finmtm: check turn score");
        metrics["turn" + (i + 1)] = Number(cells[i]);
      }
      turns.set(model, metrics);
    }
    const keys = ["singleChoice", "multiChoice", "comprehension", "calculation", "selfCorr", "memory", "agentFuzz", "agentNoFuzz"];
    const rows: LeaderboardRow[] = [];
    for (const r of t.rows.slice(2)) {
      const raw = (r[0] ?? "").trim();
      if (!raw || isRefRow(raw) || /Models$|Series$/i.test(raw)) continue;
      // Skip models evaluated only on a subset due to provider policy constraints (marked with *)
      if (raw.endsWith("*") || /ChatGPT-(?:o3|5)|Grok-4-fast-non-reasoning/i.test(raw)) continue;
      const vals = keys.map((_, i) => firstNum(r[i + 1]));
      if (vals.some((v) => v === undefined)) continue;
      const nums = vals as number[];
      let model = raw;
      if (/^ChatGPT-4o$/i.test(raw)) model = "GPT-4o";
      else if (/^GLM4\.5V-108B$/i.test(raw)) model = "GLM-4.5V";
      const metrics: Record<string, number> = {};
      keys.forEach((k, i) => { metrics[k] = round(nums[i], 1); });
      Object.assign(metrics, turns.get(raw));
      rows.push({
        model: guardSnapshot(model),
        score: round(nums.reduce((a, b) => a + b, 0) / nums.length, 2),
        metrics,
      });
    }
    if (rows.length < 16) throw new Error(`finmtm: expected >=16 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
