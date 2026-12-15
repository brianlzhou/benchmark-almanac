// Modality Maturity Index (MMI) evaluates multimodal omni models across 893 prompts spanning five input and output modalities.
// Table 4 reports the authors' main benchmark metric, Modality Presence Score (MPS, F1 on a 0 to 100 scale), along with recall, precision, pass rate and input failure rate for 5 frontier models.
// Note that Table 5 separately reports tool-scaffolded rubric MMI Values on a 0 to 1 scale and is not mixed into the MPS ranking.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { paperHtml } from '../lib/boards/arxiv-throttled.ts';
import { checked, flatPaperTables, grid } from '../lib/boards/arxiv-span-tables.ts';
import { num } from '../lib/html.ts';

const FEED = 'https://arxiv.org/html/2608.26317v1';

const board: Leaderboard = {
  benchmark: 'modality-maturity-index',
  static: 'paper',
  url: 'https://arxiv.org/abs/2608.26317',
  feed: FEED,
  terms: 'Published by the authors on arXiv at https://arxiv.org/abs/2608.26317 with robots.txt allowing HTML access.',
  stats: {
    recall: { name: 'Modality recall', unit: 'score', better: 'higher' },
    precision: { name: 'Modality precision', unit: 'score', better: 'higher' },
    passRate: { name: 'Pass rate', unit: '%', better: 'higher' },
    inputFailureRate: { name: 'Input failure rate', unit: '%', better: 'lower' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const ts = flatPaperTables(await paperHtml(FEED)).map(grid);
    const t = ts.find((g) => g[0]?.[0] === 'Model' && g[0]?.[1] === 'F1' && g[0]?.[5] === 'Input failure rate');
    if (!t) throw new Error('Modality Maturity Index Table 4 not found');

    const rows: LeaderboardRow[] = [];
    for (const r of t.slice(1)) {
      const model = (r[0] ?? '').trim();
      const score = num(r[1]);
      if (!model || score === undefined) continue;
      const metrics: Record<string, number> = {};
      const recall = num(r[2]);
      const precision = num(r[3]);
      const passRate = num(r[4]);
      const inputFailureRate = num(r[5]);
      if (recall !== undefined) metrics.recall = recall;
      if (precision !== undefined) metrics.precision = precision;
      if (passRate !== undefined) metrics.passRate = passRate;
      if (inputFailureRate !== undefined) metrics.inputFailureRate = inputFailureRate;
      rows.push({ model, score, metrics });
    }
    return checked(rows, 5);
  },
};

export default board;
