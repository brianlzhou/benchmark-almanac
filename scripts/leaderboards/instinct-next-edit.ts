// Continue's held-out comparison measures suggested edits with a Claude judge.
// The 221 TypeScript examples belong to a separate port with no reported result.
import type { Leaderboard } from './types.ts';
import { text } from '../lib/html.ts';
import { fetchText } from '../lib/util.ts';

const feed = 'https://blog.continue.dev/instinct/';
const board: Leaderboard = {
  benchmark: 'instinct-next-edit', url: feed, feed, static: 'paper',
  terms: 'Continue published the comparison in its public launch post. No separate license for scores is stated.',
  headline: 'Mean Claude judge score from 0 to 5 on Continue’s held-out next-edit evaluation.',
  stats: {
    speed: { name: 'Editing speedup', unit: 'speedup', better: 'higher', note: 'Against simulated optimal manual editing at 90 words per minute on Continue’s 8×H100 endpoint.' },
  },
  async fetch() {
    const page = text(await fetchText(feed)).replace(/[’]/g, "'");
    const section = page.slice(page.lastIndexOf("Performance Results:")).match(/Performance Results: Evals for Quality and Speed (.*?) Now what\?/i)?.[1] ?? '';
    const scores = section.match(/Instinct's average score of (\d+\.\d+) outperforms Zeta's score of (\d+\.\d+) on the held-out eval set/);
    const speed = section.match(/(\d+\.\d+)x faster/);
    if (!scores || !speed || !section.includes('Claude as an LLM judge') || !section.includes('A score of zero') ||
        !section.includes('A score of five') || !section.includes(speed[1] + ' times faster') || !section.startsWith(scores[1] + ' ')) {
      throw new Error('Continue held-out comparison changed');
    }
    return [
      { model: 'Instinct', score: Number(scores[1]), params: 7, metrics: { speed: Number(speed[1]) } },
      { model: 'Zeta', score: Number(scores[2]) },
    ];
  },
};
export default board;
