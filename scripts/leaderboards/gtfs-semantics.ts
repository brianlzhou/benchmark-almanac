// The authors distinguish GTFS Semantics multiple-choice accuracy from GTFS Retrieval query accuracy.
// The abstract gives percentages for the original questions and no figures for the modified options.
import type { Leaderboard } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { text } from '../lib/html.ts';
import { checked } from '../lib/boards/arxiv-span-tables.ts';

const feed = 'https://link.springer.com/article/10.1007/s12469-024-00354-x';
const board: Leaderboard = {
  benchmark: 'gtfs-semantics', static: 'paper', url: feed, feed,
  terms: 'Springer Nature publishes the abstract in Public Transport. https://link.springer.com/termsandconditions',
  headline: 'The abstract reports accuracy on the original GTFS Semantics multiple-choice questions.',
  async fetch() {
    const abstract = text(await fetchText(feed));
    const scores = /For our multiple questions, GPT-3\.5 Turbo answers (\d+\.\d+)% correctly and GPT-4 answers (\d+\.\d+)% correctly, but they do worse/.exec(abstract);
    if (!scores || !abstract.includes('GTFS Semantics') || scores.slice(1).some(pct => Number(pct) > 100)) throw new Error('GTFS Semantics abstract changed');
    return checked(['GPT-3.5 Turbo', 'GPT-4'].map((model, i) => ({
      model, setting: 'Original multiple-choice options', score: Number(scores[i + 1]),
    })), 2);
  },
};
export default board;
