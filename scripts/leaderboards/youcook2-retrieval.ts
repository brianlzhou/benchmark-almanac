import type { Leaderboard, LeaderboardRow } from './types.ts';
import { paperHtml } from '../lib/boards/arxiv-throttled.ts';
import { paperTables, grid } from '../lib/boards/arxiv-span-tables.ts';
import { num } from '../lib/html.ts';

const ARXIV = '1906.03327';

// Table 5 of Miech et al. (2019), "HowTo100M: Learning a Text-Video Embedding
// by Watching Hundred Million Narrated Video Clips" (arXiv:1906.03327):
// YouCook2 text-to-video clip retrieval results (R@1, R@5, R@10, Median R).
export default {
  benchmark: 'youcook2-retrieval',
  static: 'paper',
  headline: 'YouCook2 clip retrieval Recall@10 (%) from Table 5 of Miech et al. (2019), with R@1, R@5, and Median Rank in metrics.',
  url: `https://arxiv.org/abs/${ARXIV}`,
  feed: `https://arxiv.org/html/${ARXIV}`,
  terms: 'Evaluation scores reported in Table 5 of arXiv:1906.03327 (Miech et al., 2019, ICCV 2019).',
  parts: {
    r1: 'Recall@1 (%)',
    r5: 'Recall@5 (%)',
  },
  stats: {
    medianR: { name: 'Median retrieval rank', unit: 'score', better: 'lower' },
  },
  async fetch() {
    const html = await paperHtml(`https://arxiv.org/html/${ARXIV}`);
    const tables = paperTables(html).map(grid);
    const t = tables.find(
      (g) =>
        g[0]?.some((c) => /Method/i.test(c)) &&
        g[0]?.some((c) => /Trainset/i.test(c)) &&
        g.some((r) => /HGLMM/i.test(r[0] ?? '') && /YouCook2/i.test(r[1] ?? '')),
    );
    if (!t) throw new Error('youcook2-retrieval: Table 5 not found');

    const rows: LeaderboardRow[] = [];
    for (let i = 1; i < t.length; i++) {
      const r = t[i];
      const rawMethod = (r[0] ?? '').replace(/\[[^\]]*\]/g, '').replace(/\s+/g, ' ').trim();
      const trainset = (r[1] ?? '').replace(/\s+/g, ' ').trim();
      if (!rawMethod || /^random$/i.test(rawMethod)) continue;
      const r1 = num(r[2]);
      const r5 = num(r[3]);
      const r10 = num(r[4]);
      const medianR = num(r[5]);
      if (r10 === undefined) continue;
      const model = /^ours$/i.test(rawMethod) ? `HowTo100M (${trainset})` : rawMethod;
      const metrics: Record<string, number> = {};
      if (r1 !== undefined) metrics.r1 = r1;
      if (r5 !== undefined) metrics.r5 = r5;
      if (medianR !== undefined) metrics.medianR = medianR;
      rows.push({ model, setting: trainset, score: r10, metrics });
    }
    if (rows.length < 3) throw new Error(`youcook2-retrieval: expected >=3 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
