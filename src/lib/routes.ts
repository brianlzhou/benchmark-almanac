import { featuredModels, scoredModels } from './data.ts';

/** Models that get their own page: every model record. A name that matches no record has no link. */
export const featuredIds = new Set(featuredModels.map((m) => m.id));
/** Models with enough scores to compare with others (scoredModels in data.ts). */
export const scoredIds = new Set(scoredModels.map((m) => m.id));
