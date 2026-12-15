import type { Leaderboard, LeaderboardRow } from './types.ts';
import { paperHtml } from '../lib/boards/arxiv-throttled.ts';
import { paperTables, grid } from '../lib/boards/arxiv-span-tables.ts';
import { num } from '../lib/html.ts';

const ARXIV = '2307.06908';

export default {
  benchmark: 'ai21-factor',
  static: 'paper',
  url: `https://arxiv.org/abs/${ARXIV}`,
  feed: `https://arxiv.org/html/${ARXIV}`,
  terms: 'Evaluation scores reported in Table 6 of arXiv:2307.06908 (Muhlgay et al., AI21 Labs, EACL 2024).',
  headline: 'Weighted manual factuality accuracy (%) across Right and Wrong FACTOR subsets from Table 6 of arXiv:2307.06908, with Right and Wrong subset accuracies in parts.',
  aliases: {
    'GPT-J 6B': 'gpt-j-6b',
    'OPT-66B': 'opt-66b',
  },
  parts: {
    rightSubset: 'Right subset factual accuracy',
    wrongSubset: 'Wrong subset factual accuracy',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await paperHtml(`https://arxiv.org/html/${ARXIV}`);
    const tables = paperTables(html).map(grid);
    const t = tables.find(
      (g) => g.length >= 7 && /^Model$/i.test(g[0]?.[0] ?? '') && /^Variant$/i.test(g[0]?.[1] ?? '') && /Fact\.\s*Accuracy/i.test(g[0]?.[5] ?? ''),
    );
    if (!t) throw new Error('ai21-factor: Table 6 not found');
    const byModel = new Map<string, { all?: number; right?: number; wrong?: number }>();
    for (const r of t.slice(1)) {
      const model = (r[0] ?? '').replace(/\s+/g, ' ').trim();
      const variant = (r[1] ?? '').replace(/\s+/g, ' ').trim().toLowerCase();
      const acc = num(r[5]);
      if (!model || acc === undefined) continue;
      const rec = byModel.get(model) ?? {};
      if (variant.startsWith('all')) rec.all = acc;
      else if (variant === 'right') rec.right = acc;
      else if (variant === 'wrong') rec.wrong = acc;
      byModel.set(model, rec);
    }
    const rows: LeaderboardRow[] = [];
    for (const [model, rec] of byModel) {
      if (rec.all === undefined) continue;
      const metrics: Record<string, number> = {};
      if (rec.right !== undefined) metrics.rightSubset = rec.right;
      if (rec.wrong !== undefined) metrics.wrongSubset = rec.wrong;
      rows.push({ model, score: rec.all, metrics });
    }
    if (rows.length !== 2) throw new Error(`ai21-factor: expected 2 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
