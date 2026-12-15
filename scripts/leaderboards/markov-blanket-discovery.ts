import type { Leaderboard, LeaderboardRow } from './types.ts';
import { paperHtml } from '../lib/boards/arxiv-throttled.ts';
import { paperTables, grid } from '../lib/boards/arxiv-span-tables.ts';
import { num } from '../lib/html.ts';

const ARXIV = '2607.26357';

export default {
  benchmark: 'markov-blanket-discovery',
  static: 'paper',
  url: `https://arxiv.org/abs/${ARXIV}`,
  feed: `https://arxiv.org/html/${ARXIV}`,
  terms: 'Evaluation scores reported in Table 2 of arXiv:2607.26357 (2026).',
  headline: 'Plain unweighted mean F1 score (0 to 1) across Alarm1, Barley, Insurance, and Mildew Bayesian networks from Table 2 of arXiv:2607.26357, with mean runtime in stats.',
  parts: {
    alarm1: 'Alarm1 F1',
    barley: 'Barley F1',
    insurance: 'Insurance F1',
    mildew: 'Mildew F1',
  },
  stats: {
    meanRuntimeSec: { name: 'Mean runtime across 4 networks', unit: 'seconds', better: 'lower' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await paperHtml(`https://arxiv.org/html/${ARXIV}`);
    const tables = paperTables(html).map(grid);
    const t = tables.find(
      (g) => g.length >= 12 && /F1 Score/i.test(g[0]?.[1] ?? '') && /Alarm1/i.test(g[1]?.[1] ?? ''),
    );
    if (!t) throw new Error('markov-blanket-discovery: Table 2 not found');
    const rows: LeaderboardRow[] = [];
    for (let i = 2; i < t.length; i += 2) {
      const base = (t[i][0] ?? '').trim();
      const sub = (t[i + 1]?.[0] ?? '').trim();
      const model = sub && !sub.startsWith('\\pm') ? `${base} ${sub}` : base;
      const f1s = [num(t[i][1]), num(t[i][2]), num(t[i][3]), num(t[i][4])];
      if (!model || f1s.some((v) => v === undefined)) continue;
      const [alarm1, barley, insurance, mildew] = f1s as number[];
      const meanF1 = Math.round(((alarm1 + barley + insurance + mildew) / 4) * 10000) / 10000;
      const rts = [num(t[i][5]), num(t[i][6]), num(t[i][7]), num(t[i][8])].filter((v): v is number => v !== undefined);
      const metrics: Record<string, number> = { alarm1, barley, insurance, mildew };
      if (rts.length === 4) {
        metrics.meanRuntimeSec = Math.round((rts.reduce((a, b) => a + b, 0) / 4) * 1000) / 1000;
      }
      rows.push({ model, score: meanF1, metrics });
    }
    if (rows.length !== 6) throw new Error(`markov-blanket-discovery: expected 6 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
