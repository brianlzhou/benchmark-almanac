// The selector and scores-v1.3.js override the page template's seven-task example.
import type { Leaderboard } from './types.ts';
import { fetchText, today } from '../lib/util.ts';
import { benchmark, feed, home, page, parts, postTrainSnapshot } from '../lib/boards/posttrain-v13.ts';

async function snapshot(resolve: (n: string) => string | undefined, retrieved: string) {
  const [scores, config] = await Promise.all([fetchText(feed), fetchText(home + 'config.js')]);
  return postTrainSnapshot(scores, config, resolve, retrieved);
}

const board: Leaderboard = {
  benchmark, url: page, feed, parts,
  terms: 'PostTrainBench publishes the aggregate results and agent configuration on its public leaderboard.',
  harnesses: 'system',
  headline: 'Six weighted tests on each of four base models. The authors combine the variances of 24 cells for the overall standard deviation. Fable 5.2 includes nine Opus 5.5 substitutions.',
  stats: {
    runtimeTrials: { name: 'Runtime trials', unit: 'count' },
    runtimeSeconds: { name: 'Average runtime', unit: 'seconds', better: 'lower', note: 'The source reports mean session duration in hours.' },
    substitutedCells: { name: 'Cells with substitutions', unit: 'count' },
    substitutedRuns: { name: 'Runs with substitutions', unit: 'count' },
  },
  chart: {
    title: 'Performance vs. runtime',
    note: 'Each point compares an agent’s weighted score with its average session time under the ten-hour limit.',
    x: { key: 'runHours', label: 'Average time spent', unit: 'h', better: 'lower' },
    y: { key: 'score', label: 'Average benchmark performance', unit: '%', better: 'higher' },
  },
  fetchWithTables: snapshot,
  async fetch() { return (await snapshot(() => undefined, today())).rows; },
};
export default board;
