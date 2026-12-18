import type { Leaderboard } from './types.ts';
import { finSpreadRows } from '../lib/boards/taktile.ts';
import { fetchText } from '../lib/util.ts';

const feed = 'https://labs.taktile.com/benchmarks/finspread';

const board: Leaderboard = {
  benchmark: 'finspread-bench',
  url: feed,
  feed,
  terms: 'Taktile Labs publishes its FinSpread-Bench comparison in its public March 2026 report.',
  static: 'paper',
  headline: 'The overall match rate covers 1,312 fields in 84 documents. Each setting names the document extractor and the tools available to the reasoning model.',
  parts: {
    multiPeriod: { name: 'Multi-period', group: 'Reporting period', note: 'Field match rate across reporting periods.' },
    yearToDate: { name: 'Year-to-date', group: 'Reporting period', note: 'Field match rate from the start of the year to the reporting date.' },
  },
  async fetch() {
    return finSpreadRows(await fetchText(feed, { redirect: 'error' }));
  },
};

export default board;
