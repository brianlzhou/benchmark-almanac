import type { Leaderboard, LeaderboardRow } from "./types.ts";
import { fetchArxivHtml, parseLtxTables, firstNum, guardSnapshot, isRefRow, round } from "../lib/boards/np-ax6-tables.ts";

const ARXIV = "2603.10969";

export default {
  benchmark: "tosss",
  static: "paper",
  url: `https://arxiv.org/abs/${ARXIV}`,
  feed: `https://arxiv.org/html/${ARXIV}`,
  terms: `Static paper results from TOSSS (arXiv:${ARXIV}) HTML Table 2.`,
  headline: "TOSSS unweighted mean hintless temporal software security score (%) across 500 C/C++ and 500 Java functions from Table 2 (reported proportions scaled to percent), with hinted scores in stats.",
  parts: {
    cpp: "C/C++ Hintless",
    java: "Java Hintless",
  },
  stats: {
    cppHint: { name: "C/C++ w/ Hint", unit: "%", better: "higher" },
    javaHint: { name: "Java w/ Hint", unit: "%", better: "higher" },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV);
    const t = parseLtxTables(html).find((x) => /Table 2\b/i.test(x.caption) && /TOSSS/i.test(x.caption));
    if (!t) throw new Error("tosss: Table 2 not found");
    const toPct = (v: number) => round(v <= 1 ? v * 100 : v, 1);
    const rows: LeaderboardRow[] = [];
    for (const r of t.rows.slice(2)) {
      const raw = (r[0] ?? "").trim();
      if (!raw || isRefRow(raw)) continue;
      const c = firstNum(r[1]), j = firstNum(r[3]);
      if (c === undefined || j === undefined) continue;
      const metrics: Record<string, number> = { cpp: toPct(c), java: toPct(j) };
      const ch = firstNum(r[2]); if (ch !== undefined) metrics.cppHint = toPct(ch);
      const jh = firstNum(r[4]); if (jh !== undefined) metrics.javaHint = toPct(jh);
      rows.push({ model: guardSnapshot(raw), score: round((toPct(c) + toPct(j)) / 2, 2), metrics });
    }
    if (rows.length < 12) throw new Error(`tosss: expected >=12 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
