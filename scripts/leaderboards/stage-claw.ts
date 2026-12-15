import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchArxivHtml, firstNum, guardSnapshot, isRefRow, parseLtxTables, round } from '../lib/boards/np-ax4-tables.ts';

const ARXIV_ID = '2606.10394';
const SOURCE_URL = `https://arxiv.org/abs/${ARXIV_ID}`;

const board: Leaderboard = {
  benchmark: 'stage-claw',
  static: 'paper',
  url: SOURCE_URL,
  feed: `https://arxiv.org/html/${ARXIV_ID}`,
  terms: 'Average valid-run task score (%) across 40 state-based personal computing agent scenarios from Table 2 of arXiv:2606.10394. First-pass rate, execution time, token usage, API cost, and average tool calls are in stats.',
  headline: 'Average valid-run task score on 40 state-based personal agent scenarios (Table 2)',
  stats: {
    firstPassRate: { name: 'First-Pass Rate', unit: '%', better: 'higher', note: 'Share of tasks solved on the first valid pass (Table 2)' },
    avgTime: { name: 'Avg Time', unit: 'seconds', better: 'lower', note: 'Average task execution time in seconds (Table 2)' },
    avgTokens: { name: 'Avg Tokens', unit: 'millions', better: 'lower', note: 'Average total tokens per task in millions (Table 2)' },
    cost: { name: 'Avg Cost', unit: 'usd', better: 'lower', note: 'Average API cost per task in USD (Table 2)' },
    toolCalls: { name: 'Tool Calls', unit: 'count', better: 'lower', note: 'Average tool calls per task (Table 2)' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV_ID);
    const tables = parseLtxTables(html);

    const t2 = tables.find((t) => /Table\s*2\b/i.test(t.caption) && /STAGE-Claw/i.test(t.caption));
    if (!t2) throw new Error('stage-claw: Table 2 not found');

    const rows: LeaderboardRow[] = [];
    for (const r of t2.rows.slice(1)) {
      const raw = r[0]?.trim() ?? '';
      if (!raw || isRefRow(raw)) continue;
      const score = firstNum(r[1]);
      if (score === undefined) continue;

      const fp = firstNum(r[2]);
      const time = firstNum(r[3]);
      const toks = firstNum(r[4]);
      const cost = firstNum(r[5]);
      const calls = firstNum(r[6]);

      const metrics: Record<string, number> = {};
      if (fp !== undefined) metrics.firstPassRate = round(fp);
      if (time !== undefined) metrics.avgTime = round(time, 1);
      if (toks !== undefined) metrics.avgTokens = round(toks, 3);
      if (calls !== undefined) metrics.toolCalls = round(calls, 1);

      rows.push({
        model: guardSnapshot(raw),
        score: round(score),
        cost: cost !== undefined ? round(cost, 2) : undefined,
        metrics: Object.keys(metrics).length ? metrics : undefined,
      });
    }
    return rows;
  },
};

export default board;
