import type { Leaderboard } from './types.ts';
import { paperHtml, PAPER_TERMS } from '../lib/boards/arxiv-throttled.ts';
import { paperTables, grid, checked } from '../lib/boards/arxiv-span-tables.ts';
const feed = 'https://arxiv.org/html/2407.00215';
export default {
  benchmark: 'criticgpt', url: feed, feed, static: 'paper', terms: PAPER_TERMS,
  headline: 'Human preference win rate against human critiques on code with detected bugs. The paper gives 69% confidence intervals.',
  harnesses: 'system',
  async fetch() {
    const ts = paperTables(await paperHtml(feed)).map(grid).filter(t => t[0]?.[1] === 'matchup' && t[0]?.[2] === 'winrate (69% CI)');
    if (ts.length !== 1) throw new Error('CriticGPT preference table changed');
    return checked(ts[0].slice(1).filter(r => r[1].endsWith(' vs Human')).map(r => {
      const match = r[2].match(/^(\d+(?:\.\d+)?)% \((\d+(?:\.\d+)?), (\d+(?:\.\d+)?)\)$/);
      if (!match) throw new Error('Invalid CriticGPT confidence interval');
      return { model: 'CriticGPT', ...(r[1].startsWith('Human +') ? { harness: 'Human + CriticGPT' } : {}), score: Number(match[1]), low: Number(match[2]), high: Number(match[3]) };
    }), 2);
  },
} satisfies Leaderboard;
