import type { Leaderboard } from './types.ts';
import { kaggleFeed, kaggleRows, KAGGLE_TERMS } from './kaggle-game-arena.ts';

const owner = 'rise-data-labs';
const slug = 'ai-slop-slides';
const board: Leaderboard = {
  benchmark: slug,
  url: 'https://www.kaggle.com/benchmarks/rise-data-labs/ai-slop-slides',
  feed: kaggleFeed(owner, slug),
  terms: KAGGLE_TERMS,
  headline: 'Arena rating from head-to-head pitch deck votes for each model and coding agent.',
  harnesses: 'system',
  stats: {
    votes: { name: 'Votes', unit: 'count' },
    ciLow: { name: 'Rating interval, lower bound', unit: 'rating' },
    ciHigh: { name: 'Rating interval, upper bound', unit: 'rating' },
  },
  async fetch() {
    const rows = await kaggleRows(owner, slug, 'Arena', 1, { votes: { task: 'Votes' } });
    if (!rows.length) throw new Error('No Arena ratings in the AI Slop Slides download');
    return rows.map(row => {
      if (!row.model || !row.harness || !row.setting || !row.date || !Number.isFinite(row.score) ||
          !Number.isInteger(row.metrics?.votes) || row.low == null || row.high == null ||
          row.low > row.score || row.high < row.score) throw new Error('Incomplete AI Slop Slides entry');
      // The agent label contains the full reasoning configuration. Keep that in setting.
      const end = ' (' + row.setting + '), ';
      const i = row.harness.indexOf(end);
      return { ...row, harness: i > 0 ? row.harness.slice(0, i) : row.harness };
    });
  },
};
export default board;
