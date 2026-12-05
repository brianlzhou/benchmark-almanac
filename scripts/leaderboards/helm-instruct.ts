import type { Leaderboard } from './types.ts';
import { HELM_ALIASES, HELM_TERMS, helmFeed, helmRows, type HelmTable } from './helm-capabilities.ts';
const TABLE: HelmTable = { project: 'instruct', group: 'instruction_following', table: 'Instruction Following', column: 'Mean win rate', scale: 100, scenarioParts: 'scaled' };
const board: Leaderboard = { benchmark: 'helm-instruct', url: 'https://crfm.stanford.edu/helm/instruct/latest/', feed: helmFeed(TABLE), terms: HELM_TERMS, aliases: HELM_ALIASES, fetch: () => helmRows(TABLE) };
export default board;
