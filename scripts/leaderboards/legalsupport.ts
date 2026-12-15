// LegalSupport on HELM Classic (Stanford CRFM). Exact-match accuracy on selecting the legal case whose
// reasoning best supports a given passage, times 100. Read through helmRows in helm-capabilities.ts.
import type { Leaderboard } from './types.ts';
import { HELM_ALIASES, HELM_TERMS, helmFeed, helmRows, type HelmTable } from './helm-capabilities.ts';

const TABLE: HelmTable = { project: 'classic', group: 'legal_support', column: 'EM', scale: 100 };

const board: Leaderboard = {
  benchmark: 'legalsupport',
  host: 'Stanford HELM',
  url: 'https://crfm.stanford.edu/helm/classic/latest/#/groups/legal_support',
  feed: helmFeed(TABLE),
  terms: HELM_TERMS,
  aliases: HELM_ALIASES,
  fetch: () => helmRows(TABLE),
};
export default board;
