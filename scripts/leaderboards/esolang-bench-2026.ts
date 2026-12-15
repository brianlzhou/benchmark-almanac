import type { Leaderboard, LeaderboardRow } from "./types.ts";
import { fetchArxivHtml, parseLtxTables, firstNum, guardSnapshot, isRefRow, round } from "../lib/boards/np-ax6-tables.ts";

const ARXIV = "2603.09678";

export default {
  benchmark: "esolang-bench-2026",
  static: "paper",
  url: `https://arxiv.org/abs/${ARXIV}`,
  feed: `https://arxiv.org/html/${ARXIV}`,
  terms: `Static paper results from EsoLang-Bench (arXiv:${ARXIV}) HTML Table 3.`,
  headline: "EsoLang-Bench average zero-shot pass@1 (%) across five esoteric programming languages (Brainfuck, Befunge-98, Whitespace, Unlambda, Shakespeare) from Table 3, with average pass@8 in stats.",
  parts: {
    brainfuck: "Brainfuck pass@1",
    befunge: "Befunge-98 pass@1",
    whitespace: "Whitespace pass@1",
    unlambda: "Unlambda pass@1",
    shakespeare: "Shakespeare pass@1",
  },
  stats: {
    passAt8: { name: "Average pass@8", unit: "%", better: "higher" },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV);
    const t = parseLtxTables(html).find((x) => /Table 3\b/i.test(x.caption) && /pass@/i.test(x.caption));
    if (!t) throw new Error("esolang-bench-2026: Table 3 not found");
    const rows: LeaderboardRow[] = [];
    for (const r of t.rows.slice(2)) {
      const raw = (r[0] ?? "").trim();
      if (!raw || isRefRow(raw)) continue;
      const p1 = firstNum(r[11]);
      if (p1 === undefined) continue;
      let model = raw;
      let setting: string | undefined;
      if (/^GPT-5\.4\s+xhigh$/i.test(raw)) { model = "GPT-5.4"; setting = "xhigh"; }
      else if (/^O4-mini-high$/i.test(raw)) { model = "o4-mini"; setting = "high"; }
      else if (/^Qwen3-235B$/i.test(raw)) model = "Qwen3-235B-A22B";
      const metrics: Record<string, number> = {};
      const bf = firstNum(r[1]); if (bf !== undefined) metrics.brainfuck = round(bf, 1);
      const be = firstNum(r[3]); if (be !== undefined) metrics.befunge = round(be, 1);
      const ws = firstNum(r[5]); if (ws !== undefined) metrics.whitespace = round(ws, 1);
      const un = firstNum(r[7]); if (un !== undefined) metrics.unlambda = round(un, 1);
      const sh = firstNum(r[9]); if (sh !== undefined) metrics.shakespeare = round(sh, 1);
      const p8 = firstNum(r[12]); if (p8 !== undefined) metrics.passAt8 = round(p8, 1);
      rows.push({ model: guardSnapshot(model), score: round(p1, 1), ...(setting ? { setting } : {}), metrics });
    }
    if (rows.length < 5) throw new Error(`esolang-bench-2026: expected >=5 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
