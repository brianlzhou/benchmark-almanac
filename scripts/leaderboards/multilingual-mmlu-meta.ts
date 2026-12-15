// Multilingual MMLU (Meta) evaluates 5-shot accuracy (%) on MMLU machine-translated into German, French, Italian, Portuguese, Hindi, Spanish and Thai.
// Table 20 of the benchmark-introducing Llama 3 Herd of Models report publishes Multilingual MMLU accuracies for 8 evaluated models (with Llama 3 rows corresponding to Llama 3.1 per Table 1).
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { paperHtml } from '../lib/boards/arxiv-throttled.ts';
import { checked, flatPaperTables, grid } from '../lib/boards/arxiv-span-tables.ts';
import { num } from '../lib/html.ts';

const FEED = 'https://arxiv.org/html/2407.21783';

const board: Leaderboard = {
  benchmark: 'multilingual-mmlu-meta',
  static: 'paper',
  url: 'https://arxiv.org/abs/2407.21783',
  feed: FEED,
  terms: 'Published by the authors on arXiv at https://arxiv.org/abs/2407.21783 with robots.txt allowing HTML access.',
  aliases: {
    'Llama 3.1 8B': 'llama-3-1-8b',
    'Llama 3.1 70B': 'llama-3-1-70b-instruct',
    'Llama 3.1 405B': 'llama-3-1-405b',
    'Mixtral 8x22B': 'mixtral-8x22b',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const ts = flatPaperTables(await paperHtml(FEED)).map(grid);
    const t = ts.find((g) => g[0]?.[0] === 'Model' && g[0]?.[2] === 'Multilingual MMLU');
    if (!t) throw new Error('Llama 3 Table 20 (Multilingual MMLU) not found');

    const rows: LeaderboardRow[] = [];
    for (const r of t.slice(1)) {
      let model = (r[0] ?? '').replace(/\\times/g, 'x').replace(/\s+/g, ' ').trim();
      const score = num(r[2]);
      if (!model || score === undefined) continue;
      // Table 1 states all results in the paper are for Llama 3.1 models
      model = model.replace(/^Llama 3 (\d+B)$/i, 'Llama 3.1 $1');
      if (/^GPT-3\.5 Turbo$/i.test(model)) model = 'GPT-3.5 Turbo (snapshot unspecified)';
      rows.push({ model, setting: '5-shot', score });
    }
    return checked(rows, 8);
  },
};

export default board;
