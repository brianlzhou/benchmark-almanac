// Table 3 reports final solves across 80 worlds. Table 26 reports costs for the full run.
import type { Leaderboard } from './types.ts';
import { paperHtml, PAPER_TERMS } from '../lib/boards/arxiv-throttled.ts';
import { checked } from '../lib/boards/arxiv-span-tables.ts';
import { publishedTables } from '../lib/boards/published-arxiv.ts';

const url = 'https://arxiv.org/html/2611.03713v2';
const share = (n: string, worlds: number) => Number((100 * Number(n) / worlds).toFixed(2));

const board: Leaderboard = {
  benchmark: 'unsatz', static: 'paper', url, feed: url, terms: PAPER_TERMS, costPer: 'run',
  parts: { dynamic: 'Dynamic systems', spatial: 'Spatial systems', static: 'Static systems', stochastic: 'Stochastic systems' },
  stats: {
    solved: { name: 'Solved worlds', unit: 'count', better: 'higher' },
    median: { name: 'Median worst-group error', unit: 'score', better: 'lower', note: 'Median worst-group error over the 64 deterministic worlds.' },
    invalid: { name: 'Invalid episodes', unit: 'count', better: 'lower', note: 'Divergent, missing, or incomplete predictions.' },
    truncated: { name: 'Truncated episodes', unit: 'count', better: 'lower' },
    budgetUsed: { name: 'Budget used', unit: '%', better: 'lower' },
    noSubmission: { name: 'No submission episodes', unit: 'count', better: 'lower' },
    finalWorse: { name: 'Final worse than best', unit: 'count', better: 'lower' },
    solveLost: { name: 'Solved then lost', unit: 'count', better: 'lower' },
  },
  async fetch() {
    // Layout tables change the offsets. Check each caption, model list and parsed grid.
    const tables = publishedTables(await paperHtml(url));
    function reviewed(anchor: string, figureDigest: string, digest: string) {
      const matches = tables.filter(t => t.anchor === anchor);
      if (matches.length !== 1 || matches[0].figureDigest !== figureDigest || matches[0].digest !== digest)
        throw new Error('Review the changed Unsatz table ' + anchor);
      return matches[0].rows;
    }
    const main = reviewed('S4.T3', '4931bd94a9a927822d3e', '8e91ee22ab7046b01a07').slice(2);
    const budget = reviewed('A13.T26', '8f42e17212ed6af7b088', '775a57bf44b8a43bebf7').slice(1);
    const runs = new Map(budget.map(r => [r[0], r]));
    if (main.length !== 9 || budget.length !== 9 || runs.size !== 9) throw new Error('Unexpected Unsatz roster');

    return checked(main.map(r => {
      const model = r[0], b = runs.get(model);
      const solved = /^(\d+)\/80$/.exec(r[1]);
      const ci = /^(\d+)[–-](\d+)%$/.exec(r[2]);
      if (!b || r[9] !== b[2] || !solved || !ci) throw new Error('Incomplete Unsatz run for ' + model);
      return {
        model, score: 100 * Number(solved[1]) / 80, low: Number(ci[1]), high: Number(ci[2]), cost: Number(b[6]),
        metrics: {
          dynamic: share(r[3], 36), spatial: share(r[4], 12), static: share(r[5], 16), stochastic: share(r[6], 16),
          solved: Number(solved[1]), median: Number(r[7]), invalid: Number(r[8]), truncated: Number(r[9]),
          budgetUsed: Number(b[1]), noSubmission: Number(b[3]), finalWorse: Number(b[4]), solveLost: Number(b[5]),
        },
      };
    }), 9);
  },
};
export default board;
