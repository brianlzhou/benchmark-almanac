import type { Leaderboard } from './types.ts';
import { text } from '../lib/html.ts';
import { fetchText } from '../lib/util.ts';

const url = 'https://deepmind.google/discover/blog/ai-solves-imo-problems-at-silver-medal-level/';
const board: Leaderboard = {
  benchmark: 'imo-2024', static: 'paper', url, feed: url, host: 'Google DeepMind',
  terms: 'Google DeepMind published this joint result on its public research blog.',
  headline: 'Combined points out of 42 on all six IMO 2024 problems, with manual formalization and up to three days of computation.',
  async fetch() {
    const article = text(await fetchText(url));
    const total = /total maximum of 42\. Our system achieved a final score of (\d+) points/.exec(article);
    if (!total || Number(total[1]) > 42 || !/AlphaProof solved two algebra problems/.test(article) ||
        !/AlphaGeometry 2 proved the geometry problem/.test(article) || !/up to three days/.test(article) ||
        !/manually translated into formal mathematical language/.test(article)) throw new Error('IMO 2024 joint result changed');
    // This is the score of the pair. Neither solver received it separately.
    return [{ model: 'AlphaProof + AlphaGeometry 2', models: ['AlphaProof', 'AlphaGeometry 2'],
      score: Number(total[1]), setting: 'Manual formalization, up to three days', submitter: 'Google DeepMind' }];
  },
};
export default board;
