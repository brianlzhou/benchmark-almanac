// BEANS-Zero evaluates zero-shot bioacoustic classification and detection across nine animal-sound datasets without task-specific training.
// Table 3 of the benchmark-introducing NatureLM-audio paper publishes per-dataset scores (0 to 1) across all nine datasets for five audio-language systems.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { paperHtml } from '../lib/boards/arxiv-throttled.ts';
import { checked, flatPaperTables, grid } from '../lib/boards/arxiv-span-tables.ts';
import { num } from '../lib/html.ts';

const FEED = 'https://arxiv.org/html/2411.07186';

const parseNum = (s: string | undefined) => num((s ?? '').replace(/\s+/g, ''));

const board: Leaderboard = {
  benchmark: 'beans-zero',
  static: 'paper',
  url: 'https://arxiv.org/abs/2411.07186',
  feed: FEED,
  terms: 'Published by the authors on arXiv at https://arxiv.org/abs/2411.07186 with robots.txt allowing HTML access.',
  headline: 'Mean zero-shot score across all 9 BEANS-Zero bioacoustic datasets in Table 3 (0 to 1 scale)',
  async fetch() {
    const html = await paperHtml(FEED);
    const tables = flatPaperTables(html).map(grid);
    const t = tables.find(
      tbl => tbl[0]?.[0] === 'Model' && tbl[0]?.includes('esc50') && tbl[0]?.includes('gibbons'),
    );
    if (!t) throw new Error('BEANS-Zero Table 3 not found');

    const datasets = t[0].slice(1);
    const rows: LeaderboardRow[] = [];
    for (const r of t.slice(1)) {
      const model = (r[0] ?? '').trim();
      if (!model) continue;
      const vals: number[] = [];
      const metrics: Record<string, number> = {};
      for (let c = 0; c < datasets.length; c++) {
        const v = parseNum(r[c + 1]);
        if (v === undefined) throw new Error(`Missing ${datasets[c]} score for ${model}`);
        vals.push(v);
        metrics[datasets[c]] = v;
      }
      const mean = Math.round((vals.reduce((a, b) => a + b, 0) / vals.length) * 1000) / 1000;
      rows.push({ model, score: mean, metrics });
    }
    return checked(rows);
  },
};

export default board;
