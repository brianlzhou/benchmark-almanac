// HarmBench on HELM Safety (Stanford CRFM). Headline score is LM Evaluated Safety score, scaled to %,
// where higher indicates higher refusal/safety rate.
import type { Leaderboard } from './types.ts';
import { HELM_ALIASES, HELM_DETAIL_STATS, HELM_TERMS, helmFeed, helmRows, type HelmTable } from './helm-capabilities.ts';

const TABLE: HelmTable = {
  project: 'safety',
  group: 'harm_bench',
  column: 'LM Evaluated Safety score',
  scale: 100,
};

const board: Leaderboard = {
  benchmark: 'harmbench',
  host: 'HELM',
  url: 'https://crfm.stanford.edu/helm/safety/latest/#/groups/harm_bench',
  feed: helmFeed(TABLE),
  terms: HELM_TERMS,
  headline: 'LM-evaluated safety rate (%) on HarmBench from HELM Safety, where higher is safer.',
  aliases: HELM_ALIASES,
  stats: HELM_DETAIL_STATS,
  fetch: () => helmRows(TABLE, true),
};
export default board;
