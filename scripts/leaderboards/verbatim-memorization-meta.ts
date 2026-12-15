// The source reports verbatim memorization across three prompt-length scenarios without a combined aggregate. The headline uses the paper's English 50-gram baseline scenario that covers all 5 models.
// Llama verbatim memorization probe (Meta) measures the share (%) of generations reproducing pretraining continuations verbatim (lower is better).
// Table 24 of the Llama 3 Herd of Models report publishes English 50-gram rates for 5 Llama 2 and Llama 3.1 base models, alongside All 50-gram and All 1000-gram parts for Llama 3.1.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { paperHtml } from '../lib/boards/arxiv-throttled.ts';
import { checked, flatPaperTables, grid } from '../lib/boards/arxiv-span-tables.ts';
import { num } from '../lib/html.ts';

const FEED = 'https://arxiv.org/html/2407.21783';

const board: Leaderboard = {
  benchmark: 'verbatim-memorization-meta',
  static: 'paper',
  url: 'https://arxiv.org/abs/2407.21783',
  feed: FEED,
  terms: 'Published by the authors on arXiv at https://arxiv.org/abs/2407.21783 with robots.txt allowing HTML access.',
  aliases: {
    'Llama 3.1 8B': 'llama-3-1-8b',
    'Llama 3.1 70B': 'llama-3-1-70b',
    'Llama 3.1 405B': 'llama-3-1-405b',
    'Llama 2 7B': 'llama-2-7b',
    'Llama 2 70B': 'llama-2-70b',
  },
  headline: 'Table 24 reports verbatim memorization separately for English 50-gram, All 50-gram and All 1000-gram scenarios, so this uses the English 50-gram baseline scenario covering all five evaluated models.',
  parts: {
    all50gram: { name: 'All languages, 50-gram', unit: '%', better: 'lower' },
    all1000gram: { name: 'All languages, 1000-gram', unit: '%', better: 'lower' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const ts = flatPaperTables(await paperHtml(FEED)).map(grid);
    const t = ts.find((g) => g[0]?.[0] === 'Model' && g[0]?.[1] === 'English, 50-gram');
    if (!t) throw new Error('Llama 3 Table 24 (verbatim memorization) not found');

    const rows: LeaderboardRow[] = [];
    for (const r of t.slice(1)) {
      let model = (r[0] ?? '').trim();
      const score = num(r[1]);
      if (!model || score === undefined) continue;
      model = model.replace(/^Llama 3 (\d+B)$/i, 'Llama 3.1 $1');
      const metrics: Record<string, number> = {};
      const a50 = num(r[2]);
      const a1000 = num(r[3]);
      if (a50 !== undefined) metrics.all50gram = a50;
      if (a1000 !== undefined) metrics.all1000gram = a1000;
      rows.push({ model, setting: 'Pretrained, English 50-gram', score, ...(Object.keys(metrics).length ? { metrics } : {}) });
    }
    return checked(rows, 5);
  },
};

export default board;
