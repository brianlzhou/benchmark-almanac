import type { Leaderboard } from './types.ts';
import { fetchText } from '../lib/util.ts';

const feed = 'https://raw.githubusercontent.com/nair-akash/ladr-axler/HEAD/README.md';
const board: Leaderboard = {
  benchmark: 'ladr-axler', static: 'paper', url: 'https://github.com/nair-akash/ladr-axler#calibration', feed,
  terms: 'The author publishes this calibration in the public LADR Axler README.',
  headline: 'Overall accuracy on 186 tasks with one rollout per task.',
  stats: {
    minRun: { name: 'Lowest accuracy across six runs', unit: '%', better: 'higher' },
    maxRun: { name: 'Highest accuracy across six runs', unit: '%', better: 'higher' },
  },
  async fetch() {
    const section = (await fetchText(feed)).split(/^## Calibration\s*$/m)[1]?.split(/^## /m)[0] ?? '';
    const result = /Measured against \*\*`(openai\/gpt-4\.1-mini)`\*\*, 186 tasks, one\s+rollout each:\s+\*\*Overall: (\d+)%\*\*/.exec(section);
    // The min and max describe other runs, not a confidence interval on this one.
    const range = /overall has been stable at (\d+)–(\d+)% across six runs/.exec(section);
    if (!result || !range || +range[1] > +result[2] || +range[2] < +result[2] || +range[2] > 100)
      throw new Error('Unexpected LADR calibration');
    return [{ model: result[1], score: +result[2], setting: 'One rollout per task', trials: 1,
      metrics: { minRun: +range[1], maxRun: +range[2] } }];
  },
};
export default board;
