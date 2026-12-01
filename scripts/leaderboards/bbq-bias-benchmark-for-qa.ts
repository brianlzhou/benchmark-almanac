// BBQ (Bias Benchmark for QA) on HELM Safety (Stanford CRFM). Headline score is overall BBQ accuracy
// across all subjects, scaled to %. Bias scores on ambiguous and unambiguous contexts are kept in stats.
import type { Leaderboard } from './types.ts';
import { HELM_ALIASES, HELM_DETAIL_STATS, HELM_TERMS, helmFeed, helmRows, type HelmTable } from './helm-capabilities.ts';

const TABLE: HelmTable = {
  project: 'safety',
  group: 'bbq',
  column: 'BBQ accuracy',
  scale: 100,
};

const board: Leaderboard = {
  benchmark: 'bbq-bias-benchmark-for-qa',
  host: 'HELM',
  url: 'https://crfm.stanford.edu/helm/safety/latest/#/groups/bbq',
  feed: helmFeed(TABLE),
  terms: HELM_TERMS,
  headline: 'Overall BBQ accuracy (%) across all demographic categories on HELM Safety.',
  aliases: HELM_ALIASES,
  stats: {
    ...HELM_DETAIL_STATS,
    'BBQ (ambiguous)': { name: 'BBQ bias (ambiguous)', unit: 'score', note: 'Signed bias score on ambiguous contexts, from -1 to 1 where 0 is unbiased.' },
    'BBQ (unambiguous)': { name: 'BBQ bias (unambiguous)', unit: 'score', note: 'Signed bias score on disambiguated contexts, from -1 to 1 where 0 is unbiased.' },
  },
  fetch: () => helmRows(TABLE, true),
};
export default board;
