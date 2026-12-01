// OpenAI MRCR on HELM Long Context (Stanford CRFM). Headline score is MRCR Accuracy on the 8-needle
// 128K-word setting, scaled to %.
import type { Leaderboard } from './types.ts';
import { HELM_ALIASES, HELM_DETAIL_STATS, HELM_TERMS, helmFeed, helmRows, type HelmTable } from './helm-capabilities.ts';

const TABLE: HelmTable = {
  project: 'long-context',
  group: 'openai_mrcr',
  column: 'MRCR Accuracy',
  scale: 100,
};

const board: Leaderboard = {
  benchmark: 'openai-mrcr',
  host: 'HELM',
  url: 'https://crfm.stanford.edu/helm/long-context/latest/#/groups/openai_mrcr',
  feed: helmFeed(TABLE),
  terms: HELM_TERMS,
  headline: 'OpenAI MRCR accuracy (%) on 8-needle prompts up to 131,072 words from HELM Long Context.',
  aliases: HELM_ALIASES,
  stats: HELM_DETAIL_STATS,
  fetch: () => helmRows(TABLE, true),
};
export default board;
