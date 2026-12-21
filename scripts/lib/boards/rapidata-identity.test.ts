import assert from 'node:assert/strict';
import test from 'node:test';
import { identityFit, previousEditors } from './rapidata-identity.ts';

const identityRows = (input: unknown, page: string) => identityFit(input, page).rows;

function fixture() {
  const benchmarkId = 'bmk_1ZqZJsP7VXHeeH';
  const items = Array.from({ length: 27 }, (_, i) => ({
    id: String(previousEditors[i]?.[0] ?? 'p' + i), name: String(previousEditors[i]?.[1] ?? 'Editor ' + i),
    lab: 'Studio', benchmarkId, status: 'Idle',
    isPublic: true, isDeprecated: false, isCandidate: false, isEvaluating: false, isPartiallyEvaluated: false,
    score: 10.4 - i, wins: 2, totalMatches: 4, responseCount: 20,
    confidenceInterval: { lowerOffset: 1.8, upperOffset: 1.8 }, cost: { unit: 'UsdPerImage', amountUsd: 0.03 },
  }));
  const filters = { tags: [] as string[], participants: [], leaderboards: [], countries: [], languages: [],
    genders: [], ageBuckets: [], occupations: [], weighted: false, includeDeprecated: false };
  const state = { status: 'success', isInvalidated: false, error: null, data: {
    total: 27, page: 1, pageSize: 27, totalPages: 1, totalResponses: 270, items,
  } };
  const current = { queryKey: ['benchmark-standings-query', benchmarkId, filters], state };
  const dimension = { id: 'rlb_1Zqch9KooTHLgd', name: 'Identity drift at step 5', isInversed: false, minResponses: 5,
    weight: 1, scoreShift: 0, scoreScale: 1, isHidden: false, isExcludedFromOverall: false, includedTags: [], excludedTags: [] };
  const queries = [
    { queryKey: ['benchmark-standings-query', benchmarkId, { ...filters, includeDeprecated: true }], state: { status: 'error' } },
    current,
    { queryKey: ['leaderboards', 1, benchmarkId], state: { status: 'success', error: null, isInvalidated: false, data: { total: 1, items: [dimension] } } },
  ];
  const page = 'Results correspond to Multi-Step Image Editing (Identity Drift) v1. Data & export ' +
    '199 photographs of real people. 270 responses collected across 54 matches. All models ' +
    items.map((r, i) => r.name + ' #' + (i + 1)).join(' ') + ' Categories Organization Score 95% CI Interval Responses ' +
    items.slice(0, 12).map((r, i) => [i + 1, r.name, 'Studio', 10 - i, '±2 —'].join(' ')).join(' ') + ' Show all 27 models';
  return { queries, page, current, filters, items, state, dimension };
}

test('Rapidata returns the complete active fit including negative Elo, without combining vote units', () => {
  const { queries, page } = fixture();
  const rows = identityRows(queries, page);
  assert.equal(rows.length, 27);
  assert.deepEqual(rows.at(-1), { model: 'Seedream 5.0 Lite', submitter: 'Studio', score: -16, low: -18, high: -14,
    metrics: { responses: 4, winRate: 50, responseCount: 20, pricePerImage: 0.03 } });
});

test('Rapidata rejects wrong editions, mixed fits, incomplete results and display disagreement', () => {
  const edits: ((f: ReturnType<typeof fixture>) => void)[] = [
    f => { f.page = f.page.replace('v1.', 'v2.'); },
    f => { f.dimension.isInversed = true; },
    f => { Object.assign(f.queries[2].state, { isInvalidated: true }); },
    f => { f.state.isInvalidated = true; },
    f => { f.dimension.scoreShift = 100; },
    f => { f.items[0].id = 'new'; },
    f => { f.queries.push(f.current); },
    f => { f.filters.includeDeprecated = true; },
    f => { f.filters.weighted = true; },
    f => { f.filters.tags.push('subset'); },
    f => { f.state.data.totalPages++; },
    f => { f.state.data.totalResponses++; },
    f => { f.items.pop(); },
    f => { f.items[2].isCandidate = true; },
    f => { f.items[2].score = NaN; },
    f => { f.items[2].responseCount++; },
    f => { f.items[2].confidenceInterval.upperOffset++; },
    f => { f.items[2].id = f.items[0].id; },
    f => { f.page = f.page.replace('Studio 10', 'Studio 11'); },
  ];
  for (const edit of edits) {
    const f = fixture();
    edit(f);
    assert.throws(() => identityRows(f.queries, f.page), /Rapidata/);
  }
});

test('Rapidata omits the reviewed zero-response registration only while it is unranked', () => {
  function read(change = {}, changePage = false) {
    const f = fixture();
    const pending = {
      ...f.items[0], id: 'par_1dwVigBQM28jYr', name: 'Muse Image 2', lab: 'Meta',
      score: null, wins: 0, totalMatches: 0, responseCount: 0, confidenceInterval: '$undefined',
      cost: { unit: 'UsdPerImage', amountUsd: 0.01 }, ...change,
    };
    Object.assign(f.state.data, { total: 28, pageSize: 28, items: [...f.items, pending] });
    return identityRows(f.queries, changePage ? f.page.replace('Show all 27', 'Show all 28') : f.page);
  }
  assert.deepEqual(read(), identityRows(fixture().queries, fixture().page));
  for (const change of [{ id: 'other' }, { name: 'Muse Image' }, { lab: 'Other' }, { score: 0 }, { wins: 1 },
    { totalMatches: 1 }, { responseCount: 5 }, { confidenceInterval: null }, { isCandidate: true },
    { status: 'Training' }, { cost: { unit: 'UsdPerImage', amountUsd: 0.02 } }]) {
    assert.throws(() => read(change), /Rapidata/);
  }
  assert.throws(() => read({}, true), /visible standings/);
  const f = fixture();
  f.items[26].id = 'replacement';
  assert.throws(() => identityRows(f.queries, f.page), /missing historical/);
});

test('only the published, scored Muse Image 2 can still be gathering votes', () => {
  const f = fixture();
  const item = { ...f.items[0], name: 'Muse Image 2', id: 'par_1dwVigBQM28jYr', lab: 'Meta', isEvaluating: true,
    score: -20, cost: { unit: 'UsdPerImage', amountUsd: 0.01 } };
  const header = '# Rank Logo Model Organization Score ↓ 95% CI ↑ Interval 500 1000 1500 Responses ↓ ';
  f.state.data.total = f.state.data.pageSize = 28;
  f.state.data.totalResponses = 280;
  f.items.push(item);
  const page = f.page.replace('270 responses', '280 responses').replace('54 matches', '56 matches')
    .replace('Categories Organization Score 95% CI Interval Responses ', 'Muse Image 2 #28 Categories ' + header)
    .replace('Show all 27', 'Show all 28');
  const sortable = page.split(header)[0] + header +
    f.items.slice(0, 12).map((r, i) => [i + 1, r.name, r.name, 'Studio', 10 - i, '±2 —'].join(' ')).join(' ') + ' Show all 28 models';
  const fit = identityFit(f.queries, sortable);
  assert.equal(fit.evaluating, true);
  assert.equal(fit.rows.at(-1)?.score, -20);
  assert.throws(() => identityFit(f.queries, page), /visible standings/);
  for (const change of [{ lab: 'Other' }, { id: 'changed' }, { name: 'Other' }, { score: null }, { isCandidate: true },
    { isPartiallyEvaluated: true }, { responseCount: 0 }]) {
    f.items[27] = Object.assign({ ...item }, change);
    assert.throws(() => identityFit(f.queries, sortable), /Rapidata/);
  }
  f.items[27] = { ...item, isEvaluating: false };
  assert.equal(identityFit(f.queries, sortable).evaluating, false);
  f.items[0].isEvaluating = true;
  assert.throws(() => identityFit(f.queries, sortable), /invalid participant/);
});
