import type { Leaderboard, LeaderboardRow } from "./types.ts";
import { cleanModel, findTable, firstNum, fetchHtml, parseLtxTables } from "../lib/boards/np-ax3-tables.ts";

const ARXIV = "2607.13465";

export default {
  benchmark: "devicesworld",
  url: `https://arxiv.org/abs/${ARXIV}`,
  feed: `https://arxiv.org/html/${ARXIV}`,
  terms: `Strict task completion Success (%) and execution statistics from Table 1 of DevicesWorld (arXiv:${ARXIV}).`,
  static: "paper",
  headline: "Strict cross-device task completion Success (%) on DevicesWorld",
  stats: {
    meanScore: { name: "Partial Mean Score", unit: "score" },
    steps: { name: "Avg Steps", unit: "count" },
    durationMin: { name: "Avg Duration", unit: "minutes" },
    budgetExh: { name: "Budget Exhaustion", unit: "%" },
    tokensPerTask: { name: "Tokens per Task", unit: "tokens" },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchHtml(`https://arxiv.org/html/${ARXIV}`);
    const table = findTable(parseLtxTables(html), /^Table\s+1\b/i);
    const rows: LeaderboardRow[] = [];
    for (const r of table.rows.slice(2)) {
      const model = cleanModel(r[0]);
      const score = firstNum(r[1]);
      if (!model || score == null) continue;
      const metrics: Record<string, number> = {};
      const ms = firstNum(r[2]);
      const st = firstNum(r[3]);
      const dur = firstNum(r[4]);
      const exh = firstNum(r[5]);
      const tokRaw = cleanModel(r[6]);
      const tokNum = firstNum(tokRaw);
      if (ms != null) metrics.meanScore = ms;
      if (st != null) metrics.steps = st;
      if (dur != null) metrics.durationMin = dur;
      if (exh != null) metrics.budgetExh = exh;
      if (tokNum != null) metrics.tokensPerTask = /k$/i.test(tokRaw) ? Math.round(tokNum * 1000) : tokNum;
      rows.push({ model, score, metrics });
    }
    return rows;
  },
} satisfies Leaderboard;
