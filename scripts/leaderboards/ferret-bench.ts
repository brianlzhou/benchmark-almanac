import type { Leaderboard } from './types.ts';
import { paperHtml, numberCell, PAPER_TERMS } from '../lib/boards/arxiv-throttled.ts';
import { paperTables, grid, checked } from '../lib/boards/arxiv-span-tables.ts';
const feed = 'https://arxiv.org/html/2310.07704';
export default {
  benchmark: 'ferret-bench', url: feed, feed, static: 'paper', terms: PAPER_TERMS,
  parts: { description: 'Referring description', reasoning: 'Referring reasoning', grounding: 'Grounding in conversation' },
  async fetch() {
    const ts = paperTables(await paperHtml(feed)).map(grid).filter(t => t[0]?.includes('Ferret-Bench') && t[1]?.includes('Avg.'));
    if (ts.length !== 1) throw new Error('Ferret-Bench results table changed');
    return checked(ts[0].slice(3).map(r => ({ model: r[0].startsWith('LLaVA ') ? 'LLaVA (checkpoint unspecified)' : r[0], score: numberCell(r[8]), metrics: {
      description: numberCell(r[5]), reasoning: numberCell(r[6]), grounding: numberCell(r[7]),
    } })), 5);
  },
} satisfies Leaderboard;
