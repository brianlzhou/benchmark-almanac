import type { Leaderboard, LeaderboardRow } from './types.ts';
import { paperHtml } from '../lib/boards/arxiv-throttled.ts';
import { paperTables, grid } from '../lib/boards/arxiv-span-tables.ts';
import { num } from '../lib/html.ts';

const ARXIV = '1707.07328';

export default {
  benchmark: 'adversarial-squad',
  static: 'paper',
  url: `https://arxiv.org/abs/${ARXIV}`,
  feed: `https://arxiv.org/html/${ARXIV}`,
  terms: 'Evaluation scores reported in Table 3 of arXiv:1707.07328 (Jia and Liang, EMNLP 2017).',
  headline: 'F1 score (%) on Adversarial SQuAD AddSent across all 16 evaluated reading comprehension models from Table 3 of arXiv:1707.07328, with AddOneSent and original SQuAD F1 in stats.',
  stats: {
    addOneSent: { name: 'AddOneSent F1', unit: '%', better: 'higher' },
    original: { name: 'Original SQuAD F1', unit: '%', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await paperHtml(`https://arxiv.org/html/${ARXIV}`);
    const tables = paperTables(html).map(grid);
    const t = tables.find(
      (g) => g.length >= 16 && /^Model$/i.test(g[0]?.[0] ?? '') && /^Original$/i.test(g[0]?.[1] ?? '') && /^AddSent$/i.test(g[0]?.[2] ?? '') && /^AddOneSent$/i.test(g[0]?.[3] ?? ''),
    );
    if (!t) throw new Error('adversarial-squad: Table 3 not found');
    const rows: LeaderboardRow[] = [];
    for (const r of t.slice(1)) {
      const model = (r[0] ?? '').replace(/\s+/g, ' ').trim();
      const addSent = num((r[2] ?? '').replace(/\\bf\s*/g, ''));
      if (!model || addSent === undefined) continue;
      const metrics: Record<string, number> = {};
      const orig = num((r[1] ?? '').replace(/\\bf\s*/g, '')); if (orig !== undefined) metrics.original = orig;
      const addOne = num((r[3] ?? '').replace(/\\bf\s*/g, '')); if (addOne !== undefined) metrics.addOneSent = addOne;
      rows.push({ model, score: addSent, metrics });
    }
    if (rows.length !== 16) throw new Error(`adversarial-squad: expected 16 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
