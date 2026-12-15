// WikiFact on HELM Classic (Stanford CRFM). Exact-match accuracy on factual knowledge completion over
// Wikipedia relations, times 100. Read through helmRows in helm-capabilities.ts.
import type { Leaderboard } from './types.ts';
import { HELM_ALIASES, HELM_TERMS, helmFeed, helmRows, type HelmTable } from './helm-capabilities.ts';

const TABLE: HelmTable = { project: 'classic', group: 'wikifact', table: 'WikiFact', column: 'EM', scale: 100 };

const board: Leaderboard = {
  benchmark: 'wikifact-helm',
  host: 'Stanford HELM',
  url: 'https://crfm.stanford.edu/helm/classic/latest/#/groups/wikifact',
  feed: helmFeed(TABLE),
  terms: HELM_TERMS,
  aliases: HELM_ALIASES,
  fetch: () => helmRows(TABLE),
};
export default board;
