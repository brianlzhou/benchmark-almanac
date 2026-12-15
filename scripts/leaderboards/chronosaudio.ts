import type { Leaderboard, LeaderboardRow } from "./types.ts";
import { fetchArxivHtml, parseLtxTables, firstNum, guardSnapshot, isRefRow, round } from "../lib/boards/np-ax6-tables.ts";

const ARXIV = "2601.04876";

const MAP: Record<string, string> = {
  "MiniCPM-o-2_6": "MiniCPM-o-2.6",
  "Gemini-3.0-Pro": "Gemini 3 Pro",
  "Qwen3-Omni-30B": "Qwen3-Omni-30B-A3B",
  "Qwen2-Audio-7B": "Qwen2-Audio-7B-Instruct",
  "Kimi-Audio-7B": "Kimi-Audio-7B-Instruct",
};

export default {
  benchmark: "chronosaudio",
  static: "paper",
  url: `https://arxiv.org/abs/${ARXIV}`,
  feed: `https://arxiv.org/html/${ARXIV}`,
  terms: `Static paper results from ChronosAudio (arXiv:${ARXIV}) HTML Table 2.`,
  headline: "ChronosAudio unweighted mean accuracy (%) across six long-context audio tasks and three duration tiers (Short, Middle, Long) from Table 2.",
  parts: {
    dictation: "Dictation",
    localization: "Localization",
    transcription: "Transcription",
    multiSpeaker: "Multi-Speaker",
    comprehension: "Comprehension",
    summary: "Summary",
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV);
    const t = parseLtxTables(html).find((x) => /Table 2\b/i.test(x.caption) && /six tasks with different audio lengths/i.test(x.caption));
    if (!t) throw new Error("chronosaudio: Table 2 not found");
    const keys = ["dictation", "localization", "transcription", "multiSpeaker", "comprehension", "summary"];
    const rows: LeaderboardRow[] = [];
    for (const r of t.rows.slice(2)) {
      const raw = (r[0] ?? "").trim();
      if (!raw || isRefRow(raw) || /Models$/i.test(raw)) continue;
      const vals = Array.from({ length: 18 }, (_, i) => firstNum(r[i + 1]));
      if (vals.some((v) => v === undefined)) continue;
      const nums = vals as number[];
      const metrics: Record<string, number> = {};
      keys.forEach((k, i) => {
        metrics[k] = round((nums[i * 3] + nums[i * 3 + 1] + nums[i * 3 + 2]) / 3, 2);
      });
      const overall = round(nums.reduce((a, b) => a + b, 0) / nums.length, 2);
      rows.push({ model: guardSnapshot(MAP[raw] ?? raw), score: overall, metrics });
    }
    if (rows.length < 14) throw new Error(`chronosaudio: expected >=14 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
