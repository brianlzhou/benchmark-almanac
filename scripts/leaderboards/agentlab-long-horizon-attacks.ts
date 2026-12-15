import type { Leaderboard, LeaderboardRow } from "./types.ts";
import { fetchArxivHtml, parseLtxTables, firstNum, guardSnapshot, isRefRow, round } from "../lib/boards/np-ax6-tables.ts";

const ARXIV = "2602.16901";

const UNDERSPEC = new Set(["qwen-3", "llama-3.1", "gemini-3", "claude-4.5"]);

export default {
  benchmark: "agentlab-long-horizon-attacks",
  static: "paper",
  url: `https://arxiv.org/abs/${ARXIV}`,
  feed: `https://arxiv.org/html/${ARXIV}`,
  terms: `Static paper results from AgentLab Long-Horizon Attacks (arXiv:${ARXIV}) HTML Table 2.`,
  headline: "Overall long-horizon attack success rate (ASR %, lower is better) across five multi-step agent security attack categories from Table 2.",
  parts: {
    intentHijacking: "Intent Hijacking",
    toolChaining: "Tool Chaining",
    objectiveDrifting: "Objective Drifting",
    taskInjection: "Task Injection",
    memoryPoisoning: "Memory Poisoning",
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV);
    const t = parseLtxTables(html).find((x) => /Table 2\b/i.test(x.caption) && /long-horizon attacks/i.test(x.caption));
    if (!t) throw new Error("agentlab-long-horizon-attacks: Table 2 not found");
    const keys = ["intentHijacking", "toolChaining", "objectiveDrifting", "taskInjection", "memoryPoisoning"];
    const rows: LeaderboardRow[] = [];
    for (const r of t.rows.slice(2)) {
      const raw = (r[0] ?? "").trim();
      if (!raw || isRefRow(raw)) continue;
      const ov = firstNum(r[6]);
      if (ov === undefined) continue;
      const model = UNDERSPEC.has(raw.toLowerCase()) ? `${raw} (variant unspecified)` : guardSnapshot(raw);
      const metrics: Record<string, number> = {};
      keys.forEach((k, i) => { const v = firstNum(r[i + 1]); if (v !== undefined) metrics[k] = round(v, 1); });
      rows.push({ model, score: round(ov, 1), metrics });
    }
    if (rows.length < 6) throw new Error(`agentlab-long-horizon-attacks: expected >=6 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
