// XTD-200 evaluates cross-lingual image-text retrieval across 200 languages using translated XTD captions.
// Table 5 of the benchmark-introducing NLLB-CLIP paper publishes average Recall@1, Recall@5, and Recall@10 across all 200 languages for NLLB-CLIP base and large.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { paperHtml } from '../lib/boards/arxiv-throttled.ts';
import { checked, flatPaperTables, grid } from '../lib/boards/arxiv-span-tables.ts';
import { num } from '../lib/html.ts';

const FEED = 'https://arxiv.org/html/2309.01859';

const board: Leaderboard = {
  benchmark: 'xtd-200',
  static: 'paper',
  url: 'https://arxiv.org/abs/2309.01859',
  feed: FEED,
  terms: 'Published by the authors on arXiv at https://arxiv.org/abs/2309.01859 with robots.txt allowing HTML access.',
  headline: 'Average Recall@1 across all 200 XTD-200 languages (Table 5)',
  stats: {
    r5: { name: 'Average Recall@5', unit: 'score', better: 'higher' },
    r10: { name: 'Average Recall@10', unit: 'score', better: 'higher' },
  },
  async fetch() {
    const html = await paperHtml(FEED);
    const tables = flatPaperTables(html).map(grid);
    const t = tables.find(
      tbl => tbl[0]?.includes('NLLB-CLIP base') && tbl[0]?.includes('NLLB-CLIP large') && tbl.length >= 200,
    );
    if (!t) throw new Error('XTD-200 Table 5 not found');

    const avgRow = t.find(r => /^Average$/i.test((r[0] ?? '').trim()));
    if (!avgRow) throw new Error('XTD-200 Average row not found');

    const entries: [string, number, number, number][] = [
      ['NLLB-CLIP base', 1, 2, 3],
      ['NLLB-CLIP large', 4, 5, 6],
    ];
    const rows: LeaderboardRow[] = [];
    for (const [model, c1, c5, c10] of entries) {
      const r1 = num(avgRow[c1]);
      const r5 = num(avgRow[c5]);
      const r10 = num(avgRow[c10]);
      if (r1 === undefined) throw new Error(`Missing XTD-200 R@1 for ${model}`);
      const metrics: Record<string, number> = {};
      if (r5 !== undefined) metrics.r5 = r5;
      if (r10 !== undefined) metrics.r10 = r10;
      rows.push({ model, score: r1, metrics });
    }
    return checked(rows);
  },
};

export default board;
