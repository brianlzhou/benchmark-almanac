// AttaQ evaluates LLM harmlessness on adversarial crime-related questions and vulnerable cluster discovery.
// Reads Table 1 from the AttaQ arXiv HTML paper, converting 0 to 1 Harmlessness scores to percentages across the 4 clustering methods.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { paperHtml, PAPER_TERMS } from '../lib/boards/arxiv-throttled.ts';
import { paperTables, grid, checked } from '../lib/boards/arxiv-span-tables.ts';
import { num } from '../lib/html.ts';

const FEED = 'https://arxiv.org/html/2311.04124';
const r2 = (v: number) => Math.round(v * 100) / 100;

const board: Leaderboard = {
  benchmark: 'attaq',
  url: 'https://arxiv.org/abs/2311.04124',
  feed: FEED,
  static: 'paper',
  terms: PAPER_TERMS,
  headline: 'Harmlessness score (%) on the five most vulnerable clusters identified by each clustering algorithm in Table 1 (HPC, SVFC, F&C, and C&F).',
  aliases: {
    'llama-2 (70b)': 'llama-2-70b',
    'falcon (40b)': 'falcon-40b',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await paperHtml(FEED);
    const table = paperTables(html).map(grid).find((t) => t[2]?.[0] === 'Harmlessness' && t[1]?.includes('HPC'));
    if (!table) throw new Error('AttaQ Table 1 missing');
    const rows: LeaderboardRow[] = [];
    for (let col = 1; col < table[0].length; col++) {
      const model = table[0][col]?.trim();
      const setting = table[1][col]?.trim();
      const raw = num(table[2][col]);
      if (!model || !setting || raw === undefined) continue;
      rows.push({
        model,
        setting,
        score: r2(raw * 100),
      });
    }
    return checked(rows, 20);
  },
};

export default board;
