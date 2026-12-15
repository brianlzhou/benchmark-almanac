// TPBench evaluates theoretical physics reasoning from undergraduate coursework to research-level derivations.
// Table 3 of arXiv:2502.15815 reports avg@5 and best@5 accuracy across five difficulty levels for 10 frontier models.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { paperHtml } from '../lib/boards/arxiv-throttled.ts';
import { paperTables, grid, checked } from '../lib/boards/arxiv-span-tables.ts';

const feed = 'https://arxiv.org/html/2502.15815';
const round2 = (v: number) => Math.round(v * 100) / 100;

const firstFloat = (s: string) => {
  const m = s.match(/-?\d+(?:\.\d+)?/);
  return m ? Number(m[0]) : Number.NaN;
};

const board: Leaderboard = {
  benchmark: 'tpbench',
  static: 'paper',
  url: 'https://tpbench.org/',
  feed,
  terms: 'The authors publish Table 3 on arXiv. https://arxiv.org/abs/2502.15815',
  aliases: {
    'o1 (high)': 'o1',
    'o3-mini (high)': 'o3-mini',
    'Llama-3.1-8B': 'llama-3-1-8b',
    'Llama-3.1-70B': 'llama-3-1-70b',
    'Qwen2.5-7B': 'qwen2-5-7b',
    'Qwen2.5-72B': 'qwen2-5-72b',
    'QwQ-32B': 'qwq-32b-preview',
  },
  parts: {
    level1Best: { name: 'Level 1 best@5', group: 'Best of five', unit: '%', better: 'higher' },
    level2Best: { name: 'Level 2 best@5', group: 'Best of five', unit: '%', better: 'higher' },
    level3Best: { name: 'Level 3 best@5', group: 'Best of five', unit: '%', better: 'higher' },
    level4Best: { name: 'Level 4 best@5', group: 'Best of five', unit: '%', better: 'higher' },
    level5Best: { name: 'Level 5 best@5', group: 'Best of five', unit: '%', better: 'higher' },
    level1: { name: 'Level 1 (Easy Undergrad)', group: 'Difficulty' },
    level2: { name: 'Level 2 (Undergrad)', group: 'Difficulty' },
    level3: { name: 'Level 3 (Easy Grad)', group: 'Difficulty' },
    level4: { name: 'Level 4 (Grad)', group: 'Difficulty' },
    level5: { name: 'Level 5 (Research)', group: 'Difficulty' },
  },
  stats: {
    bestAt5: { name: 'Mean best@5', unit: '%', better: 'higher', note: 'Unweighted mean of best@5 accuracy across the five difficulty levels.' },
  },
  async fetch() {
    const html = await paperHtml(feed);
    const tables = paperTables(html).map(grid);
    const t2 = tables.find((t) =>
      t[0]?.some((c) => /1-Easy Undergrad/i.test(c)) &&
      t[0]?.some((c) => /5-Research/i.test(c)) &&
      t[1]?.includes('avg@5'),
    );
    if (!t2) throw new Error('Missing TPBench Table 3');

    const rows: LeaderboardRow[] = [];
    for (const cells of t2.slice(2)) {
      const model = (cells[0] ?? '').replace(/\s+/g, ' ').trim();
      if (!model || cells.length < 11) continue;
      const avgs = [1, 3, 5, 7, 9].map((i) => firstFloat(cells[i] ?? ''));
      const bests = [2, 4, 6, 8, 10].map((i) => firstFloat(cells[i] ?? ''));
      if (avgs.some((v) => !Number.isFinite(v))) continue;
      const pcts = avgs.map((v) => round2(v * 100));
      const score = round2(pcts.reduce((a, b) => a + b, 0) / pcts.length);
      const metrics: Record<string, number> = {
        level1: pcts[0],
        level2: pcts[1],
        level3: pcts[2],
        level4: pcts[3],
        level5: pcts[4],
      };
      if (bests.every(Number.isFinite)) {
        metrics.bestAt5 = round2((bests.reduce((a, b) => a + b, 0) / bests.length) * 100);
      }
      // Spreads stay beside the avg@5 metrics in percentage points, never as headline bounds.
      for (let i = 0; i < 5; i++) {
        const pair = cells[2 * i + 1].match(/^(\d+(?:\.\d+)?)\s*\((\d+(?:\.\d+)?)\)$/);
        if (!pair || !Number.isFinite(bests[i])) throw new Error('Invalid TPBench level for ' + model);
        metrics['level' + (i + 1) + 'Std'] = round2(Number(pair[2]) * 100);
        metrics['level' + (i + 1) + 'Best'] = round2(bests[i] * 100);
      }
      rows.push({ model, score, metrics, trials: 5 });
    }
    return checked(rows, 10);
  },
};

export default board;
