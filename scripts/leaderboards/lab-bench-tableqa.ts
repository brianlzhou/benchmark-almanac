// LAB-Bench TableQA: Appendix Tables 2, 3 and 4 report accuracy, precision and coverage across 7 models (skipping Human).
// Fractions are converted to percentages. GPT-4o and GPT-4-Turbo lack snapshot dates and receive the standard unspecified marker via checked().
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { paperHtml } from '../lib/boards/arxiv-throttled.ts';
import { checked, flatPaperTables, grid } from '../lib/boards/arxiv-span-tables.ts';
import { num } from '../lib/html.ts';

const FEED = 'https://arxiv.org/html/2407.10362';
const r2 = (v: number) => Math.round(v * 100) / 100;

const board: Leaderboard = {
  benchmark: 'lab-bench-tableqa',
  static: 'paper',
  url: 'https://arxiv.org/abs/2407.10362',
  feed: FEED,
  terms: 'Published by the authors on arXiv at https://arxiv.org/abs/2407.10362 with robots.txt allowing HTML access.',
  aliases: {
    'Meta-Llama-3-70B-Instruct': 'llama-3-70b',
  },
  stats: {
    precision: { name: 'Precision', unit: '%', better: 'higher' },
    coverage: { name: 'Coverage', unit: '%', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const ts = flatPaperTables(await paperHtml(FEED)).map(grid);
    const matching = ts.filter((g) => g[0]?.[2] === 'claude-3-5-sonnet-20240620' && g.length === 32);
    if (matching.length !== 3) throw new Error('LAB-Bench accuracy, precision and coverage tables missing');
    const selected = matching.map((g) => g.find((r) => r[0] === 'TableQA'));
    if (selected.some((r) => !r)) throw new Error('LAB-Bench TableQA row missing');

    const rows: LeaderboardRow[] = [];
    for (let col = 2; col < matching[0][0].length; col++) {
      const model = (matching[0][0][col] ?? '').trim();
      if (!model || /^Human$/i.test(model)) continue;
      const vals = selected.map((r) => num(r![col]));
      if (vals.some((v) => v === undefined)) throw new Error('LAB-Bench TableQA value missing');
      rows.push({
        model,
        score: r2(vals[0]! * 100),
        metrics: {
          precision: r2(vals[1]! * 100),
          coverage: r2(vals[2]! * 100),
        },
      });
    }
    return checked(rows, 7);
  },
};

export default board;
