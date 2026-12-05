import type { Leaderboard } from './types.ts';
import { HELM_ALIASES, HELM_TERMS, helmFeed, helmRows, type HelmTable } from './helm-capabilities.ts';
const TABLE: HelmTable = { project: 'mmlu-winogrande-afr', group: 'benchmarks', table: 'Accuracy', column: 'Mean score', scale: 100, scenarioParts: 'scaled' };
const board: Leaderboard = { benchmark: 'helm-mmlu-winogrande-afr', url: 'https://crfm.stanford.edu/helm/mmlu-winogrande-afr/latest/', feed: helmFeed(TABLE), terms: HELM_TERMS, aliases: HELM_ALIASES, fetch: () => helmRows(TABLE) };
export default board;
