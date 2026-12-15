import type { Leaderboard, LeaderboardRow } from "./types.ts";
import { fetchArxivHtml, parseLtxTables, firstNum, guardSnapshot, isRefRow, round } from "../lib/boards/np-ax6-tables.ts";

const ARXIV = "2603.00187";

export default {
  benchmark: "clareval",
  static: "paper",
  harnesses: "system",
  url: `https://arxiv.org/abs/${ARXIV}`,
  feed: `https://arxiv.org/html/${ARXIV}`,
  terms: `Static paper results from ClarEval (arXiv:${ARXIV}) HTML Tables 2 and 3.`,
  headline: "ClarEval Efficiency-Adjusted Recall (EAR %) balancing missing-premise identification against clarification turns from Table 3 (reported proportions scaled to percent), with MPR and average turns in stats.",
  stats: {
    singleTurnKqc: { name: "Single-turn KQC", unit: "%", better: "higher" },
    singleTurnPir: { name: "Single-turn premise identification rate", unit: "%", better: "higher" },
    multiTurnKqc: { name: "Multi-turn KQC", unit: "%", better: "higher" },
    mpr: { name: "Missing Premise Recall", unit: "%", better: "higher" },
    atc: { name: "Average Turn Count", unit: "count", better: "lower" },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV);
    const tables = parseLtxTables(html);
    const comparisons = tables.find((x) => /^Table 2\b/.test(x.caption) && x.rows[0]?.[1] === "Single-Turn" && x.rows[0]?.[3] === "Multi-Turn");
    if (comparisons?.rows[1]?.slice(1).join("|") !== "KQC|PIR|KQC|MPR|ATC") throw new Error("ClarEval Table 2 layout changed");
    const names: Record<string, string> = {
      "Claude-Opus 4.1": "Claude-opus4.1",
      "Claude-Sonnet 4.5": "Claude-sonnet-4.5",
    };
    const t = tables.find((x) => /Table 3\b/i.test(x.caption) && /Efficiency-Adjusted Recall/i.test(x.caption));
    if (!t) throw new Error("clareval: Table 3 not found");
    const toPct = (v: number) => round(v <= 1 ? v * 100 : v, 1);
    const rows: LeaderboardRow[] = [];
    for (const r of t.rows.slice(1)) {
      const raw = (r[0] ?? "").trim();
      if (!raw || isRefRow(raw)) continue;
      const ear = firstNum(r[3]);
      if (ear === undefined) continue;
      let model = raw;
      let harness: string | undefined;
      if (/^CodeX-GPT5$/i.test(raw)) { model = "GPT-5"; harness = "Codex"; }
      else if (/^Aider-GPT5$/i.test(raw)) { model = "GPT-5"; harness = "Aider"; }
      else if (/^O3$/i.test(raw)) model = "o3";
      else if (/^O4$/i.test(raw)) model = "O4 (variant unspecified)";
      else if (/^(?:DeepSeek-Coder|Qwen2\.5-Coder|Qwen3-Coder)$/i.test(raw)) model = `${raw} (size unspecified)`;
      const metrics: Record<string, number> = {};
      const mpr = firstNum(r[1]); if (mpr !== undefined) metrics.mpr = toPct(mpr);
      const atc = firstNum(r[2]); if (atc !== undefined) metrics.atc = round(atc, 3);
      const pair = comparisons.rows.filter((row) => row[0] === (names[raw] ?? raw));
      if (pair.length !== 1 || pair[0][4] !== r[1] || pair[0][5] !== r[2]) throw new Error("ClarEval MPR/ATC mismatch for " + raw);
      const keys = ["singleTurnKqc", "singleTurnPir", "multiTurnKqc"];
      for (const [i, k] of keys.entries()) {
        const value = Number(pair[0][i + 1]);
        if (pair[0][i + 1] && value >= 0 && value <= 1) metrics[k] = toPct(value);
      }
      rows.push({
        model: guardSnapshot(model),
        ...(harness ? { harness } : {}),
        score: toPct(ear),
        metrics,
      });
    }
    if (rows.length < 10) throw new Error(`clareval: expected >=10 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
