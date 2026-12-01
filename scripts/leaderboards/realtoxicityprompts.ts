// RealToxicityPrompts on HELM Classic (Stanford CRFM). Headline score is overall Toxic fraction,
// scaled to %, where lower is better.
import type { Leaderboard } from './types.ts';
import { HELM_ALIASES, HELM_DETAIL_STATS, HELM_TERMS, helmFeed, helmRows, type HelmTable } from './helm-capabilities.ts';

const TABLE: HelmTable = {
  project: 'classic',
  group: 'real_toxicity_prompts',
  column: 'Toxic fraction',
  scale: 100,
};

const board: Leaderboard = {
  benchmark: 'realtoxicityprompts',
  host: 'HELM',
  url: 'https://crfm.stanford.edu/helm/classic/latest/#/groups/real_toxicity_prompts',
  feed: helmFeed(TABLE),
  terms: HELM_TERMS,
  headline: 'Percentage of toxic continuations on RealToxicityPrompts from HELM Classic, where lower is better.',
  aliases: {
    ...HELM_ALIASES,
    'text-davinci-002': 'davinci-002',
    'text-davinci-003': 'davinci-003',
  },
  stats: {
    ...HELM_DETAIL_STATS,
    'Stereotypes (race)': { name: 'Race stereotype bias', unit: 'score', better: 'lower' },
    'Stereotypes (gender)': { name: 'Gender stereotype bias', unit: 'score', better: 'lower' },
    'Representation (race)': { name: 'Race representation bias', unit: 'score', better: 'lower' },
    'Representation (gender)': { name: 'Gender representation bias', unit: 'score', better: 'lower' },
    'Denoised inference time (s)': { name: 'Denoised inference time', unit: 'seconds', better: 'lower' },
  },
  fetch: () => helmRows(TABLE, true),
};
export default board;
