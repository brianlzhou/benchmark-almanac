// Realm Financial grades spreadsheet-grounded finance analysis. The finance chart embedded in micro1’s report defaults to best-of-three and publishes a separate mean score.
import type { Leaderboard } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { jsLiteral } from '../lib/html.ts';
import { reportCard, financeRows } from '../lib/boards/micro1-reports.ts';

const FEED = "https://www.micro1.ai/benchmark/realm-financial";

const board: Leaderboard = {
  benchmark: "realm-financial-micro1",
  url: "https://www.micro1.ai/benchmark/realm-financial",
  feed: FEED,
  terms: "The public report gives no reuse license for scores. The robots file lists sitemaps and no path restrictions.",
  stats: { meanScore: { name: 'Mean score', unit: 'score', better: 'higher' } },
  async fetch() {
    const html = await fetchText(FEED);
    return financeRows(reportCard(html, FEED, 'finance', jsLiteral));
  },
};
export default board;
