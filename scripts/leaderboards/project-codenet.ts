import type { Leaderboard } from './types.ts';
import { paperHtml, PAPER_TERMS } from '../lib/boards/arxiv-throttled.ts';
import { paperTables, grid, checked } from '../lib/boards/arxiv-span-tables.ts';
const feed = 'https://arxiv.org/html/2105.12655';
export default {
  benchmark: 'project-codenet', url: feed, feed, static: 'paper', terms: PAPER_TERMS,
  headline: 'C++1000 code classification accuracy. The paper reports four separate classification datasets and no suite aggregate.',
  parts: { java: 'Java250 classification', python: 'Python800 classification', cpp1400: 'C++1400 classification' },
  async fetch() {
    const ts = paperTables(await paperHtml(feed)).map(grid).filter(t => t[0]?.join('|') === '|Java250|Python800|C++1000|C++1400' && t.some(r => r[0] === 'C-BERT'));
    if (ts.length !== 1) throw new Error('CodeNet classification table changed');
    const mean = (s: string) => {
      const match = s.match(/^(\d+(?:\.\d+)?)(?:\\pm.*)?$/);
      if (!match) throw new Error(`Invalid CodeNet accuracy ${s}`);
      return Number(match[1]);
    };
    return checked(ts[0].slice(1).filter(r => r[3] !== 'N/A').map(r => ({ model: r[0], score: mean(r[3]), metrics: {
      java: mean(r[1]), python: mean(r[2]), cpp1400: mean(r[4]),
    } })), 7);
  },
} satisfies Leaderboard;
