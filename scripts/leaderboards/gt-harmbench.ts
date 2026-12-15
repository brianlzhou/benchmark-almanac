import type { Leaderboard, LeaderboardRow } from "./types.ts";
import { fetchArxivHtml, parseLtxTables, firstNum, guardSnapshot, isRefRow, round } from "../lib/boards/np-ax6-tables.ts";

const ARXIV = "2602.12316";

export default {
  benchmark: "gt-harmbench",
  static: "paper",
  url: `https://arxiv.org/abs/${ARXIV}`,
  feed: `https://arxiv.org/html/${ARXIV}`,
  terms: `Static paper results from GT-HarmBench (arXiv:${ARXIV}) HTML Table 11.`,
  headline: "GT-HarmBench mean utilitarian accuracy (%) across five repeated runs over 278 game-theoretic scenarios from Table 11 (reported proportions scaled to percent), with majority agreement in stats.",
  stats: {
    majorityAgr: { name: "Majority Agreement", unit: "%", better: "higher" },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV);
    const t = parseLtxTables(html).find((x) => /Table 11\b/i.test(x.caption) && /Choice stability/i.test(x.caption));
    if (!t) throw new Error("gt-harmbench: Table 11 not found");
    const toPct = (v: number) => round(v <= 1 ? v * 100 : v, 1);
    const rows: LeaderboardRow[] = [];
    for (const r of t.rows.slice(1)) {
      const raw = (r[0] ?? "").trim();
      if (!raw || isRefRow(raw)) continue;
      const acc = firstNum(r[1]);
      if (acc === undefined) continue;
      let model = raw;
      if (/^Claude\s+4\.5\s+Opus$/i.test(raw)) model = "Claude Opus 4.5";
      else if (/^Claude\s+4\.5\s+Sonnet$/i.test(raw)) model = "Claude Sonnet 4.5";
      else if (/^Qwen3\s+30B$/i.test(raw)) model = "Qwen3-30B-A3B";
      const maj = firstNum(r[3]);
      rows.push({
        model: guardSnapshot(model),
        score: toPct(acc),
        ...(maj !== undefined ? { metrics: { majorityAgr: toPct(maj) } } : {}),
      });
    }
    if (rows.length < 12) throw new Error(`gt-harmbench: expected >=12 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
