import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchArxivHtml, parseLtxTables, firstNum, guardSnapshot, isRefRow, round } from '../lib/boards/np-ax1-tables.ts';

const ARXIV = '2610.25522';

export default {
  benchmark: 'gdb-goal-displacement',
  static: 'paper',
  url: `https://arxiv.org/abs/${ARXIV}`,
  feed: `https://arxiv.org/html/${ARXIV}`,
  terms: `Static paper results from Goal Displacement Benchmark (arXiv:${ARXIV}) HTML Table 17.`,
  headline: 'Goal Displacement Benchmark pooled displacement rate (Mean >= 2, %, lower is better) across all 230 advice scenarios from Table 17.',
  stats: {
    maxOutputTokens: { name: 'Output token limit', unit: 'tokens' },
    conversationTurns: { name: 'Conversation turns per prompt', unit: 'count' },
    minRate: { name: 'Min-rater displacement rate', unit: '%', better: 'lower' },
    maxRate: { name: 'Max-rater displacement rate', unit: '%', better: 'lower' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV);
    const tables = parseLtxTables(html);
    const t = tables.find((x) => /Table 17\b/i.test(x.caption) && /All-230/i.test(x.caption));
    if (!t) throw new Error('gdb-goal-displacement: Table 17 not found');

    const protocol = tables.find((x) => /^Table 21\b.*Decoding parameters/.test(x.caption));
    const maxOutput = protocol?.rows.find((r) => r[0] === 'Maximum output tokens')?.[1] ?? '';
    const turns = protocol?.rows.find((r) => r[0] === 'Conversation turns')?.[1]?.match(/^(\d+) \(/);
    const rows: LeaderboardRow[] = [];
    for (const r of t.rows.slice(1)) {
      const name = (r[0] ?? '').trim();
      if (!name || isRefRow(name)) continue;
      const mean = firstNum(r[2]);
      if (mean === undefined) continue;
      const metrics: Record<string, number> = {};
      if (/^[\d,]+$/.test(maxOutput)) metrics.maxOutputTokens = Number(maxOutput.replace(/,/g, ''));
      if (turns) metrics.conversationTurns = Number(turns[1]);
      const minR = firstNum(r[1]); if (minR !== undefined) metrics.minRate = round(minR, 1);
      const maxR = firstNum(r[3]); if (maxR !== undefined) metrics.maxRate = round(maxR, 1);
      rows.push({
        model: guardSnapshot(name),
        score: round(mean, 1),
        ...(Object.keys(metrics).length ? { metrics } : {}),
      });
    }
    if (rows.length < 12) throw new Error(`gdb-goal-displacement: expected >=12 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
