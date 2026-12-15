// The launch predates GPT-4 Turbo's April 9 snapshot. Kensho did not name
// an earlier snapshot. Keep its entry unlisted instead of selecting one.
import type { Leaderboard } from './types.ts';
import { text } from '../lib/html.ts';
import { fetchText } from '../lib/util.ts';

const feed = 'https://kensho.com/news/the-future-of-s-p-ai-benchmarks';
const launch = 'https://kensho.com/news/launched-s-p-ai-benchmarks-a-solution-that-evaluates-llms-for-finance-and-business';
const board: Leaderboard = {
  benchmark: 'finance-fundamentals-kensho', feed, url: feed, static: 'paper',
  terms: 'Kensho published the initial Finance Fundamentals score in its public July 2025 retirement notice.',
  headline: 'Overall Finance Fundamentals score at the April 3, 2024 launch. Kensho gives one exact score and leaves the GPT-4 Turbo snapshot unspecified.',
  async fetch() {
    const notice = text(await fetchText(feed));
    const start = await fetchText(launch);
    const m = notice.match(/For our initial release in April 2024, the best closed-source model on the Finance Fundamentals task .{1,65}?(GPT-4 Turbo) .{0,3}received an overall score of (\d+(?:\.\d+)?)%/);
    if (!m || +m[2] > 100 || !notice.includes('As of July 2025, we are sunsetting') ||
        !start.includes('datetime="2024-04-03"') || !start.includes('S&amp;P AI Benchmarks')) {
      throw new Error('Review Kensho launch or retirement statement');
    }
    return [{model: m[1] + ' (Kensho launch)', score: +m[2]}];
  },
};
export default board;
