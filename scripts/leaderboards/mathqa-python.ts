// MathQA-Python evaluates program synthesis models on converting math word problems into executable Python programs.
// Reads Table 6 from the Google Program Synthesis with LLMs arXiv HTML paper, reporting MathQA-Python solve rate (%) per model scale and setting with MathQA-DSL in stats.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { paperHtml, PAPER_TERMS } from '../lib/boards/arxiv-throttled.ts';
import { paperTables, grid, checked } from '../lib/boards/arxiv-span-tables.ts';
import { num } from '../lib/html.ts';

const FEED = 'https://arxiv.org/html/2108.07732';

const board: Leaderboard = {
  benchmark: 'mathqa-python',
  url: 'https://arxiv.org/abs/2108.07732',
  feed: FEED,
  static: 'paper',
  terms: PAPER_TERMS,
  headline: 'Test-set task solve rate (%) on MathQA-Python from Table 6 across few-shot and fine-tuned settings, with MathQA-DSL in stats.',
  stats: {
    mathqaDsl: { name: 'MathQA-DSL', unit: '%', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await paperHtml(FEED);
    const table = paperTables(html).map(grid).find(
      (t) => t[0]?.includes('MathQA-DSL') && t[0]?.includes('MathQA-Python'),
    );
    if (!table) throw new Error('MathQA-Python Table 6 missing');
    const rows: LeaderboardRow[] = [];
    for (const r of table.slice(2)) {
      const size = (r[0] ?? '').trim();
      if (!/^\d+B$/i.test(size)) continue;
      const model = `LaMDA-PT ${size}`;
      const params = Number(size.slice(0, -1));
      const fsPy = num(r[4]);
      const fsDsl = num(r[1]);
      if (fsPy !== undefined) {
        rows.push({
          model,
          params,
          setting: 'few-shot',
          score: fsPy,
          ...(fsDsl !== undefined ? { metrics: { mathqaDsl: fsDsl } } : {}),
        });
      }
      const ftPy = num(r[5]);
      const ftDsl = num(r[2]);
      if (ftPy !== undefined) {
        rows.push({
          model,
          params,
          setting: 'fine-tuned',
          score: ftPy,
          ...(ftDsl !== undefined ? { metrics: { mathqaDsl: ftDsl } } : {}),
        });
      }
    }
    return checked(rows, 6);
  },
};

export default board;
