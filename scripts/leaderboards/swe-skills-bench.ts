import type { Leaderboard, LeaderboardRow } from "./types.ts";
import { fetchArxivHtml, parseLtxTables, firstNum, guardSnapshot, isRefRow, round } from "../lib/boards/np-ax6-tables.ts";

const ARXIV = "2603.15401";

export default {
  benchmark: "swe-skills-bench",
  static: "paper",
  harnesses: "system",
  url: `https://arxiv.org/abs/${ARXIV}`,
  feed: `https://arxiv.org/html/${ARXIV}`,
  terms: `Static paper results from SWE-Skills-Bench (arXiv:${ARXIV}) HTML Table 2.`,
  headline: "SWE-Skills-Bench mean pass rate (%) with agent skills across 980 paired requirement-driven software engineering runs per configuration from Table 2, with without-skill baseline in stats.",
  stats: {
    withoutSkill: { name: "Without Skill Pass Rate", unit: "%", better: "higher" },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV);
    const t = parseLtxTables(html).find((x) => /Table 2\b/i.test(x.caption) && /paired with\/without/i.test(x.caption));
    if (!t) throw new Error("swe-skills-bench: Table 2 not found");
    const rows: LeaderboardRow[] = [];
    for (const r of t.rows.slice(1)) {
      const harness = (r[0] ?? "").trim();
      let model = (r[1] ?? "").trim();
      if (!harness || !model || /^All pairs$/i.test(harness) || isRefRow(model)) continue;
      if (/^Haiku\s+4\.5$/i.test(model)) model = "Claude Haiku 4.5";
      const withSkill = firstNum(r[3]);
      if (withSkill === undefined) continue;
      const wo = firstNum(r[2]);
      rows.push({
        model: guardSnapshot(model),
        harness,
        score: round(withSkill, 2),
        ...(wo !== undefined ? { metrics: { withoutSkill: round(wo, 2) } } : {}),
      });
    }
    if (rows.length < 4) throw new Error(`swe-skills-bench: expected >=4 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
