// Vals CUA-bench (computer-use agents climbing game ladders) on vals.ai. Read through the helper in
// vals-index.ts. Its "Cost / 6 games" column is each model's estimated API total over all its published runs
// (a floor, priced from the run ledgers), kept as cost with costPer 'run'.
import type { Leaderboard } from './types.ts';
import { VALS_ALIASES, VALS_LATENCY_CHART, VALS_STATS, VALS_TERMS, valsPage, valsRows } from './vals-index.ts';

const SLUG = 'cua_bench';

const board: Leaderboard = {
  benchmark: 'vals-cua-bench',
  url: valsPage(SLUG),
  feed: `${valsPage(SLUG)} (server-rendered leaderboard table)`,
  terms: VALS_TERMS,
  aliases: VALS_ALIASES,
  costPer: 'run',
  stats: {
    ...VALS_STATS,
    cost: { name: 'Estimated minimum API cost for six games', unit: 'usd', better: 'lower',
      note: 'The source excludes unpriced usage and flags atypical prompt caching for GPT-6 Astra.' },
  },
  chart: VALS_LATENCY_CHART,
  fetch: () => valsRows(SLUG, { cost: 'Cost / 6 games' }),
};
export default board;
