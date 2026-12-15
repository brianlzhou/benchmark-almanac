import type { LeaderboardRow } from '../../leaderboards/types.ts';
import type { RapidataParticipant } from './rapidata-rsc.ts';

const benchmark = 'bmk_1ZqZJsP7VXHeeH';
const filters = ['tags', 'participants', 'leaderboards', 'countries', 'languages', 'genders', 'ageBuckets', 'occupations'];
// The old desktop table contained twelve entries. A different entrant cannot
// make up for a missing one, even if the new page still reports 27 models.
export const previousEditors = [
  ['par_1bA6ryHQy1Uk3b', 'Ideogram 4.6 (Precise Edit, High Quality)'],
  ['par_1ZqcliNedxU86d', 'Ideogram 4.5 (High Quality, High Precision)'],
  ['par_1ahY9Yj9J1ccpS', 'Seedream 5.5'],
  ['par_1ZqclEHD4AV5Lx', 'FLUX 3 Image'],
  ['par_1dAgDRFu4qxGMY', 'Nano Banana 3 (High Thinking)'],
  ['par_1chOuSHjiPi6Wd', 'FLUX 3.1 Image'],
  ['par_1ZqckkPfwoUxSz', 'Muse Image'],
  ['par_1a8RdM91CgGlmo', 'MAI-Image-2.6'],
  ['par_1ZqcoB8cEAbf76', 'Qwen-Image-2.1-Pro (Thinking)'],
  ['par_1ZqcjmwxM2fP66', 'Seedream 5.0 Pro'],
  ['par_1cOy89NP0c7UcY', 'MAI-Image-2.7'],
  ['par_1ZqcmCtOtXcinz', 'MAI-Image-2.5-Pro'],
] as const;
type Query = {
  queryKey: [string, unknown, unknown];
  state: { status: string; error: unknown; isInvalidated: boolean; data: {
    total: number; page: number; pageSize: number; totalPages: number; totalResponses: number; items: unknown[];
  } };
};
function check(ok: unknown, message: string): asserts ok {
  if (!ok) throw new Error('Rapidata Multi-Step Image Edit: ' + message);
}
const numeric = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v);
const label = (v: unknown): v is string => typeof v === 'string' && v.length > 0 && v.trim() === v;

// Keep the filters and the response total attached to their own query. The page
// also includes an independent fit with deprecated models and a mobile preview.
export function identityRows(input: unknown, page: string): LeaderboardRow[] {
  check(Array.isArray(input) && /Results correspond to Multi-Step Image Editing \(Identity Drift\) v1(?:, last updated on \d{4}-\d\d-\d\d)?\. Data & export/.test(page) &&
    page.includes('199 photographs of real people'), 'unrecognized edition');
  const queries = input as Query[];
  const [dimension, extra] = queries.filter(q => q.queryKey[0] === 'leaderboards' && q.queryKey[2] === benchmark);
  const axis = dimension?.state.data.items[0] as {
    id: string; name: string; isInversed: boolean; minResponses: number; weight: number; scoreShift: number;
    scoreScale: number; isHidden: boolean; isExcludedFromOverall: boolean; includedTags: unknown[]; excludedTags: unknown[];
  } | undefined;
  check(dimension && !extra && dimension.state.status === 'success' && dimension.state.error === null &&
    dimension.state.isInvalidated === false && dimension.state.data.total === 1 &&
    dimension.state.data.items.length === 1 && axis?.id === 'rlb_1Zqch9KooTHLgd' &&
    axis.name === 'Identity drift at step 5' && axis.isInversed === false && axis.minResponses === 5 &&
    axis.weight === 1 && axis.scoreShift === 0 && axis.scoreScale === 1 && axis.isHidden === false &&
    axis.isExcludedFromOverall === false && Array.isArray(axis.includedTags) && !axis.includedTags.length &&
    Array.isArray(axis.excludedTags) && !axis.excludedTags.length, 'changed dimension');
  const standings = queries.filter(q => q.queryKey[0] === 'benchmark-standings-query' && q.queryKey[1] === benchmark) as
    (Query & { queryKey: [string, string, Record<string, unknown>] })[];
  check(standings.every(q => q.queryKey.length === 3 && typeof q.queryKey[2]?.includeDeprecated === 'boolean'), 'ambiguous filters');
  const active = standings.filter(q => q.queryKey[2].includeDeprecated === false);
  check(active.length === 1, 'expected one active fit');
  const { state, queryKey: [, , params] } = active[0];
  check(params.weighted === false && Object.keys(params).length === filters.length + 2 &&
    filters.every(k => Array.isArray(params[k]) && params[k].length === 0), 'filtered standings');
  const { items, total, pageSize, totalPages, totalResponses } = state.data;
  check(state.status === 'success' && state.error === null && state.isInvalidated === false &&
    state.data.page === 1 && totalPages === 1 && pageSize === total && Number.isSafeInteger(total) && total >= 27 &&
    Array.isArray(items) && items.length === total && Number.isSafeInteger(totalResponses) && totalResponses > 0,
    'incomplete standings');
  const ids = new Map<string, string>(), names = new Set<string>();
  let responses = 0, credit = 0, prior = Infinity;
  const rows = (items as (RapidataParticipant & { status: string })[]).map(r => {
    const { id, name, lab, score, wins, totalMatches, responseCount, confidenceInterval: ci, cost } = r;
    check(label(id) && !ids.has(id) && label(name) && !names.has(name) && label(lab) &&
      r.benchmarkId === benchmark && r.status === 'Idle' && r.isPublic === true && r.isDeprecated === false &&
      r.isCandidate === false && r.isEvaluating === false && r.isPartiallyEvaluated === false, 'invalid participant');
    ids.set(id, name);
    names.add(name);
    check(numeric(score) && score <= prior && ci && numeric(ci.lowerOffset) && numeric(ci.upperOffset) &&
      ci.lowerOffset >= 0.5 && Math.abs(ci.upperOffset - ci.lowerOffset) < 1e-6 &&
      Math.round(ci.lowerOffset) === Math.round(ci.upperOffset), 'changed rating or interval');
    prior = score;
    check(numeric(totalMatches) && totalMatches > 0 && numeric(wins) && wins >= 0 && wins <= totalMatches &&
      numeric(responseCount) && Number.isSafeInteger(responseCount) && responseCount > 0 &&
      Math.abs(responseCount - totalMatches * 5) < 1e-6, 'inconsistent votes or matches');
    check(cost?.unit === 'UsdPerImage' && numeric(cost.amountUsd) && cost.amountUsd >= 0, 'unrecognized price');
    responses += responseCount;
    credit += wins;
    // Reproduce the published whole Elo and margin independently. The historical
    // "Responses" column rounded totalMatches. Keep raw human votes distinct.
    const rating = Math.round(score), margin = Math.round(ci.lowerOffset);
    return {
      model: name, submitter: lab, score: rating, low: rating - margin, high: rating + margin,
      metrics: { responses: Math.round(totalMatches), winRate: Number((100 * wins / totalMatches).toFixed(1)),
        responseCount, pricePerImage: cost.amountUsd },
    };
  });
  check(previousEditors.every(([id, name]) => ids.get(id) === name), 'missing historical participant');
  check(responses === 2 * totalResponses && Math.abs(5 * credit - totalResponses) < 1e-5, 'vote totals do not balance');
  const ranks = rows.map((r, i) => r.model + ' #' + (i + 1)).join(' ');
  const preview = rows.slice(0, 12).map((r, i) => [i + 1, r.model, r.submitter, r.score, '±' + (r.high - r.score), '—'].join(' ')).join(' ');
  check(page.includes('All models ' + ranks + ' Categories') &&
    page.includes('Organization Score 95% CI Interval Responses ' + preview + ' Show all ' + total + ' models') &&
    page.includes(totalResponses.toLocaleString('en-US') + ' responses collected across '), 'visible standings disagree');
  return rows;
}
