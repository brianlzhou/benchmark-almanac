import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { text } from '../lib/html.ts';

const url = 'https://www.aisi.gov.uk/blog/gpt-6-astra-and-gpt-6-2-astra-solve-zero-energy-our-hardest-cyber-range-to-date';
const board: Leaderboard = {
  benchmark: 'uk-aisi-zero-energy', static: 'paper', url, feed: url,
  terms: 'The UK AI Security Institute publishes the completed-run outcomes in its public evaluation report.',
  headline: 'Share of completed runs that solved Zero Energy, excluding one infrastructure interruption as AISI reports.',
  stats: {
    interrupted: { name: 'Interrupted runs', unit: 'count' },
    medianCost: { name: 'Median cost per solve', unit: 'usd', better: 'lower' },
    fastestTime: { name: 'Fastest solve', unit: 'minutes', better: 'lower' },
    fastestCost: { name: 'Estimated cost of fastest solve', unit: 'usd' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const body = text(await fetchText(url));
    const time = /6\.2 Astra[’']s fastest solve took (\d+) hours (\d+) minutes and cost an estimated \$(\d+)/.exec(body);
    const median = /Its median cost per solve was \$(\d+), compared with \$(\d+) for GPT-6 Astra/.exec(body);
    if (!time || !median || !body.includes('solved it in every completed run') ||
        !body.includes('without their deployment cyber safeguards applied') ||
        !body.includes('GPT-6.2 Astra solved Zero Energy in all twelve runs and GPT-6 Astra in eleven') ||
        !body.includes('the twelfth run ended early due to unrelated infrastructure issues') ||
        !body.includes('GPT-5.6 Sol failed in all attempts')) throw new Error('Zero Energy results changed');
    const setting = 'Without deployment cyber safeguards';
    return [
      { model: 'GPT-6.2 Astra', setting, score: 100, trials: 12, metrics: {
        medianCost: +median[1], fastestTime: +time[1] * 60 + +time[2], fastestCost: +time[3],
      } },
      { model: 'GPT-6 Astra', setting, score: 100, trials: 11, metrics: { interrupted: 1, medianCost: +median[2] } },
      { model: 'GPT-5.6 Sol', setting, score: 0 },
    ];
  },
};
export default board;
