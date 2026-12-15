import type { Leaderboard } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { text } from '../lib/html.ts';

const url = 'https://say-can.github.io/';
const board: Leaderboard = {
  benchmark: 'saycan-robot-instruction-evaluation', static: 'paper', url, feed: url,
  terms: 'The SayCan team publishes these rates on its public project page.',
  headline: 'PaLM-SayCan execution success across 101 instructions in the office and mock office kitchens.',
  stats: { plan: { name: 'Plan success', unit: '%', better: 'higher' } },
  async fetch() {
    const article = text(await fetchText(url));
    const whole = /overall plan success rate of (\d+)% and execution success rate of (\d+)% of 101 tasks/.exec(article);
    const named = /PaLM-SayCan chooses the correct sequence of skills (\d+)% of the time and executes them successfully (\d+)%/.exec(article);
    if (!whole || !named || whole[1] !== named[1] || whole[2] !== named[2] || +whole[2] > +whole[1] || +whole[1] > 100)
      throw new Error('Inconsistent SayCan results');
    return [{ model: 'PaLM-SayCan', score: +whole[2], metrics: { plan: +whole[1] } }];
  },
};
export default board;
