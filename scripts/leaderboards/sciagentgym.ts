import type { Leaderboard, LeaderboardRow } from "./types.ts";
import { fetchArxivHtml, parseLtxTables, firstNum, guardSnapshot, isRefRow, round } from "../lib/boards/np-ax6-tables.ts";

const ARXIV = "2602.12984";

const MAP: Record<string, string> = {
  "O3": "o3",
  "O4-mini": "o4-mini",
  "Grok-4-1": "Grok 4.1",
  "Qwen3-VL-235B-Think": "Qwen3-VL-235B-A22B-Thinking",
  "Qwen3-VL-235B-Inst": "Qwen3-VL-235B-A22B-Instruct",
  "Qwen3-VL-32B-Think": "Qwen3-VL-32B-Thinking",
  "Qwen3-VL-32B-Inst": "Qwen3-VL-32B-Instruct",
  "Qwen3-VL-8B-Inst": "Qwen3-VL-8B-Instruct",
  "Qwen3-VL-4B-Inst": "Qwen3-VL-4B-Instruct",
};

export default {
  benchmark: "sciagentgym",
  static: "paper",
  url: `https://arxiv.org/abs/${ARXIV}`,
  feed: `https://arxiv.org/html/${ARXIV}`,
  terms: `Static paper results from SciAgentGym / SciAgentBench (arXiv:${ARXIV}) HTML Table 3.`,
  headline: "SciAgentBench overall task success rate (%) with scientific tool execution from Table 3, with per-discipline rates in parts and without-tool baseline in stats.",
  parts: {
    physics: "Physics",
    chemistry: "Chemistry",
    materials: "Materials",
    life: "Life Sciences",
  },
  stats: {
    withoutTools: { name: "Without Tools SR", unit: "%", better: "higher" },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV);
    const t = parseLtxTables(html).find((x) => /Table 3\b/i.test(x.caption) && /SciAgentBench/i.test(x.caption));
    if (!t) throw new Error("sciagentgym: Table 3 not found");
    const rows: LeaderboardRow[] = [];
    for (const r of t.rows.slice(2)) {
      const raw = (r[0] ?? "").trim();
      if (!raw || isRefRow(raw) || /Models\b/i.test(raw)) continue;
      const sr = firstNum(r[2]);
      if (sr === undefined) continue;
      let model = MAP[raw] ?? raw;
      let setting: string | undefined;
      if (/^Gemini-2\.5-Pro-Think$/i.test(raw)) {
        model = "Gemini 2.5 Pro (snapshot unspecified)";
        setting = "thinking";
      } else {
        model = guardSnapshot(model);
      }
      const metrics: Record<string, number> = {};
      const wo = firstNum(r[1]); if (wo !== undefined) metrics.withoutTools = round(wo, 1);
      const ph = firstNum(r[5]); if (ph !== undefined) metrics.physics = round(ph, 1);
      const ch = firstNum(r[6]); if (ch !== undefined) metrics.chemistry = round(ch, 1);
      const ma = firstNum(r[7]); if (ma !== undefined) metrics.materials = round(ma, 1);
      const li = firstNum(r[8]); if (li !== undefined) metrics.life = round(li, 1);
      rows.push({ model, score: round(sr, 1), ...(setting ? { setting } : {}), metrics });
    }
    if (rows.length < 16) throw new Error(`sciagentgym: expected >=16 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
