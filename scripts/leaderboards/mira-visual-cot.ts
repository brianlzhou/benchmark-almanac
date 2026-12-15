import type { Leaderboard, LeaderboardRow } from "./types.ts";
import { fetchArxivHtml, parseLtxTables, firstNum, guardSnapshot, isRefRow, round } from "../lib/boards/np-ax7-tables.ts";

const ARXIV = "2511.02779";

// Exact checkpoints from Table 3 of arXiv:2511.02779
const CHECKPOINTS: Record<string, string> = {
  "Gemini 2.5 Flash": "Gemini 2.5 Flash (May 2025)",
  "Gemini 2.5 Pro": guardSnapshot("Gemini 2.5 Pro"),
  "GPT-5": "gpt-5-2025-08-07",
  "GPT-5-mini": "gpt-5-mini-2025-08-07",
  "GPT-4.1": "gpt-4.1-2025-04-14",
  "GPT-4.1-mini": "gpt-4.1-mini-2025-04-14",
  "GPT-4o": "gpt-4o-2024-11-20",
  "GPT-4o-mini": "gpt-4o-mini-2024-07-18",
  o3: "o3-2025-04-16",
  "o4-mini": "o4-mini-2025-04-16",
  "Claude 4 Opus": "Claude Opus 4",
  "Claude 4 Sonnet": "Claude Sonnet 4",
  "Seed1.5-VL": "Doubao-1.5-Vision-Pro (Mar 2025 snapshot)",
  "Seed1.6 Vision Pro": "Doubao-Seed-1.6-Vision (Aug 2025 snapshot)",
  "Qwen-VL-Max": "Qwen-VL-Max (Aug 2025 snapshot)",
  "Qwen2.5-VL (32B)": "Qwen2.5-VL-32B-Instruct",
  "Qwen2.5-VL (72B)": "Qwen2.5-VL-72B-Instruct",
  "GLM 4.5 V (106B)": "GLM-4.5V",
  "Bagel (7B)": "BAGEL",
  "Janus-Pro (7B)": "Janus-Pro-7B",
};

function cellNum(raw: string | undefined): number | undefined {
  if (!raw) return undefined;
  const cleaned = raw.replace(/\\cellcolor\s+[A-Za-z]+!(?:90|40|10)\s*/g, "").trim();
  return firstNum(cleaned);
}

export default {
  benchmark: "mira-visual-cot",
  static: "paper",
  url: `https://arxiv.org/abs/${ARXIV}`,
  feed: `https://arxiv.org/html/${ARXIV}`,
  terms: `Static paper results from MIRA (arXiv:${ARXIV}) HTML Table 1 (exact model checkpoints from Table 3).`,
  headline: "MIRA overall multimodal reasoning accuracy (%) under Direct and Text-CoT settings from Table 1, with the four reasoning domains in parts and Simulated Visual-CoT (which provides human-annotated intermediate image clues) kept in stats.",
  parts: {
    geometry: "Euclidean Geometry (EG)",
    physics: "Physics-Based Reasoning (PBR)",
    puzzles: "Abstract Spatial & Logical Puzzles (ASLP)",
    causal: "Causal Transformations (CT)",
  },
  stats: {
    visualCotOracle: { name: "Simulated Visual-CoT (Human-Annotated Clues)", unit: "%", better: "higher" },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV);
    const t = parseLtxTables(html).find((x) => /Table 1\b/i.test(x.caption) && /Main results of various models on MIRA/i.test(x.caption));
    if (!t) throw new Error("mira-visual-cot: Table 1 not found");

    const rows: LeaderboardRow[] = [];
    for (const r of t.rows.slice(2)) {
      const raw = (r[0] ?? "").trim();
      if (!raw || isRefRow(raw)) continue;
      if (/^(?:Closed-Source|Open-Weight)/i.test(raw)) continue;
      const dOverall = cellNum(r[13]);
      const tOverall = cellNum(r[14]);
      const vOverall = cellNum(r[15]);
      if (dOverall === undefined && tOverall === undefined) continue;
      const model = CHECKPOINTS[raw] ?? guardSnapshot(raw);

      if (dOverall !== undefined) {
        const metrics: Record<string, number> = {};
        const eg = cellNum(r[1]); if (eg !== undefined) metrics.geometry = round(eg, 1);
        const pb = cellNum(r[4]); if (pb !== undefined) metrics.physics = round(pb, 1);
        const as = cellNum(r[7]); if (as !== undefined) metrics.puzzles = round(as, 1);
        const ct = cellNum(r[10]); if (ct !== undefined) metrics.causal = round(ct, 1);
        if (vOverall !== undefined) metrics.visualCotOracle = round(vOverall, 1);
        rows.push({ model, setting: "direct", score: round(dOverall, 1), metrics });
      }
      if (tOverall !== undefined) {
        const metrics: Record<string, number> = {};
        const eg = cellNum(r[2]); if (eg !== undefined) metrics.geometry = round(eg, 1);
        const pb = cellNum(r[5]); if (pb !== undefined) metrics.physics = round(pb, 1);
        const as = cellNum(r[8]); if (as !== undefined) metrics.puzzles = round(as, 1);
        const ct = cellNum(r[11]); if (ct !== undefined) metrics.causal = round(ct, 1);
        if (vOverall !== undefined) metrics.visualCotOracle = round(vOverall, 1);
        rows.push({ model, setting: "text-cot", score: round(tOverall, 1), metrics });
      }
    }

    if (rows.length < 40) throw new Error(`mira-visual-cot: expected >=40 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
