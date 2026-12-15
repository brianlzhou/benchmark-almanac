// Rapidata's Multi-Step Image Edit benchmark measures identity drift after five image edits.
// Its headline score is an Elo rating from pairwise human preferences, where higher means less identity drift.
// The HTML preview stops after twelve rows. Read the unfiltered fit and verify it against the preview.
import type { Leaderboard } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { jsonAfter, nextFlight, text } from '../lib/html.ts';
import { identityRows } from '../lib/boards/rapidata-identity.ts';

const URL = 'https://www.benchmark.ai/multi-step-image-edit';
const FEED = URL;
const TERMS = 'The benchmark data and derived results are published under CC BY-SA 4.0. Results are credited to Rapidata.';

const board: Leaderboard = {
  benchmark: 'rapidata-multi-step-image-edit',
  url: URL,
  feed: FEED,
  terms: TERMS,
  stats: {
    responses: { name: 'Matches (rounded)', unit: 'count', note: 'The earlier table labeled this rounded match count “Responses”.' },
    winRate: { name: 'Win rate', unit: '%', better: 'higher' },
    responseCount: { name: 'Human responses', unit: 'count' },
    pricePerImage: { name: 'Price per image', unit: 'usd', better: 'lower' },
  },
  exactMetrics: ['responseCount', 'pricePerImage'],
  async fetch() {
    const html = await fetchText(FEED);
    const flight = nextFlight(html);
    const marker = '"mutations":[],"queries":';
    if (flight.split(marker).length !== 2 || flight.split('"queries":').length !== 2)
      throw new Error('Rapidata Multi-Step Image Edit: missing or ambiguous queries');
    return identityRows(jsonAfter<unknown>(flight, marker), text(html));
  },
};

export default board;
