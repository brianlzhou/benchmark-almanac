import type { Leaderboard } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { euroTestRows } from '../lib/boards/euroeval-pair.ts';

const feed = 'https://euroeval.com/leaderboards-csv/estonian_generative.csv';
const board: Leaderboard = {
  benchmark: 'euroeval-err-news', host: 'EuroEval',
  url: 'https://euroeval.com/leaderboards/estonian', feed,
  aliases: { 'google/gemma-3-270m': 'gemma-3-270m-base' },
  terms: 'EuroEval publishes the results and explains the scoring rules and intervals at https://euroeval.com/faq/.',
  headline: 'EuroEval reports the CHRF3++ on the test split. CHRF4++ is a second measure on that split. Validation runs appear separately.',
  exactMetrics: ['scored', 'failures', 'vocabulary', 'contextWindow'],
  stats: {
    chrf4: { name: 'CHRF4++', unit: '%', better: 'higher' },
    scored: { name: 'Scored examples across iterations', unit: 'count' },
    failures: { name: 'Failed examples', unit: 'count', better: 'lower' },
    vocabulary: { name: 'Vocabulary size', unit: 'tokens' },
    contextWindow: { name: 'Context window', unit: 'tokens' },
  },
  async fetch() { return euroTestRows(await fetchText(feed), 'err_news'); },
};
export default board;
