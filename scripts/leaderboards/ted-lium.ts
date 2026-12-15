import type { Leaderboard, LeaderboardRow } from './types.ts';
import { paperHtml } from '../lib/boards/arxiv-throttled.ts';
import { paperTables, grid } from '../lib/boards/arxiv-span-tables.ts';
import { num } from '../lib/html.ts';

const ARXIV = '1805.04699';

export default {
  benchmark: 'ted-lium',
  static: 'paper',
  url: `https://arxiv.org/abs/${ARXIV}`,
  feed: `https://arxiv.org/html/${ARXIV}`,
  terms: 'Evaluation scores reported in Table 2 of arXiv:1805.04699 (Hernandez et al., SPECOM 2018, TED-LIUM 3).',
  headline: 'Test word error rate (WER, %, lower is better) on TED-LIUM 290h alignments from Table 2 of arXiv:1805.04699, with dev WER and original 207h alignment WER in stats.',
  stats: {
    devWer290h: { name: 'Dev WER (New 290h alignments)', unit: '%', better: 'lower' },
    testWer207h: { name: 'Test WER (Original 207h alignments)', unit: '%', better: 'lower' },
    devWer207h: { name: 'Dev WER (Original 207h alignments)', unit: '%', better: 'lower' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await paperHtml(`https://arxiv.org/html/${ARXIV}`);
    const tables = paperTables(html).map(grid);
    const t = tables.find(
      (g) => g.length >= 6 && /Model\s*\(rescoring\)/i.test(g[0]?.[0] ?? '') && /New\s*-\s*290h/i.test(g[0]?.[3] ?? ''),
    );
    if (!t) throw new Error('ted-lium: Table 2 not found');
    const rows: LeaderboardRow[] = [];
    for (const r of t.slice(2)) {
      const model = (r[0] ?? '').replace(/\s+/g, ' ').trim();
      const testNew = num(r[4]);
      if (!model || testNew === undefined) continue;
      const metrics: Record<string, number> = {};
      const devNew = num(r[3]); if (devNew !== undefined) metrics.devWer290h = devNew;
      const testOrig = num(r[2]); if (testOrig !== undefined) metrics.testWer207h = testOrig;
      const devOrig = num(r[1]); if (devOrig !== undefined) metrics.devWer207h = devOrig;
      rows.push({ model, score: testNew, metrics });
    }
    if (rows.length !== 5) throw new Error(`ted-lium: expected 5 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
