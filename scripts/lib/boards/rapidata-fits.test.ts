import assert from 'node:assert/strict';
import { test } from 'node:test';
import { readFit, type FitSpec } from './rapidata-fits.ts';

function fixture(archive = false) {
  const benchmarkId = 'test';
  const spec: FitSpec = {
    benchmark: 'test', slug: 'test', benchmarkId, edition: 'Example v1', summary: 'Test.', unit: 'UsdPerSample',
    axes: [['axis', 'Preference', false, 1, [], []]],
    participantIdsSha256: 'fa1844c2988ad15ab7b49e0ece09684500fad94df916859fb9a43ff85f5bb477',
    previous: [['First', 'Lab'], ['Second', 'Lab', 'UsdPerMillionTokens'], ['Third', 'Lab', null]],
    ...(archive ? { refit: { id: 'ref', name: 'Footage' } } : {}),
  };
  const axis = { id: 'axis', name: 'Preference', isInversed: false, weight: 1, includedTags: [], excludedTags: [],
    minResponses: 5, scoreScale: 1, scoreShift: 0, isHidden: false, isExcludedFromOverall: false };
  const items = spec.previous.map(([name, lab, unit = 'UsdPerSample'], i) => ({
    id: ['a', 'b', 'c'][i], name, lab, benchmarkId, isPublic: true, status: 'Idle', isDeprecated: false, isCandidate: false,
    isEvaluating: i === 1, isPartiallyEvaluated: false, licenseType: null, proprietaryName: null,
    score: [1000.2179328523523, 1000.1, -9.2][i], responseCount: 20, wins: 2.125, totalMatches: 4.25,
    confidenceInterval: { lowerOffset: 0.91, upperOffset: 1.12 },
    cost: unit ? { unit, amountUsd: i ? 0.123456789 : 0 } : null,
  }));
  function wrap(queryKey: unknown[], data: unknown[], totalResponses = 30) {
    return { queryKey, queryHash: JSON.stringify(queryKey), state: {
      status: 'success', error: null, isInvalidated: false,
      data: { page: 1, totalPages: 1, total: data.length, pageSize: data.length, items: data, totalResponses },
    } };
  }
  const filter = { includeDeprecated: false, weighted: false, participants: archive ? ['c', 'a', 'b'] : [],
    tags: [] as string[], countries: [], leaderboards: [], languages: [], genders: [], ageBuckets: [], occupations: [] };
  const key = 'benchmark-standings-query';
  const dimension = wrap(['leaderboards', 1, benchmarkId], [axis]);
  const selected = wrap([key, benchmarkId, filter], items);
  const whole = wrap([key, benchmarkId, { ...filter, participants: [] }], [
    ...items.map(r => ({ ...r, score: r.score + 100, responseCount: 40 })),
    { ...items[0], id: 'ref', name: 'Footage', lab: 'Ground truth' },
  ], 70);
  const retired = wrap([key, benchmarkId, { ...filter, includeDeprecated: true }], []);
  const queries = [retired, dimension, selected, ...(archive ? [whole] : [])];
  const selector = archive ? 'Include real footage Second #1 First #2 Third #3' : 'First #1 Second #1 Third #3';
  const page = (archive ? 'You are viewing an archived release. ' : '') +
    'Results correspond to Example v1. Data & export Models ✓ All models ' + selector +
    ' Categories Organization Score 95% CI Interval Responses ' +
    '1 First Lab 1000 ±1 — 1 Second Lab 1000 ±1 — 3 Third Lab -9 ±1 — Show all 3 models';
  return { spec, queries, filter, items, retired, axis, selected, whole, page };
}
type Fixture = ReturnType<typeof fixture>;
const read = (f: Fixture) => readFit(f.spec, f.queries, f.page);

test('Rapidata preserves published ties, negative Elo, distinct bounds and separately billed prices', () => {
  const f = fixture();
  const { rows, headline } = read(f);
  assert.match(headline, /Evaluation continues for Second/);
  assert.deepEqual(rows.map(r => r.metrics?.publishedRank), [1, 1, 3]);
  const [a, b, c] = rows;
  assert.equal(a.score, 1000.2179328523523);
  assert.equal(a.low, a.score - 0.91);
  assert.equal(a.high, a.score + 1.12);
  assert.deepEqual(a.metrics, { lowerOffset: 0.91, upperOffset: 1.12, responses: 20, wins: 2.125,
    totalMatches: 4.25, pricePerSample: 0, publishedRank: 1 });
  assert.equal(b.metrics?.pricePerMtok, 0.123456789);
  assert.equal(b.metrics?.pricePerSample, undefined);
  assert.equal(c.score, -9.2);
  assert.equal(c.metrics?.pricePerSample, undefined);
  assert.equal(a.cost, undefined);
  f.queries.reverse();
  assert.deepEqual(read(f).rows, rows);
});

test('Rapidata requires review when a returning participant switches from token prices to sample prices', () => {
  const f = fixture();
  const earlier = read(f).rows[1];
  const quote = f.items[1].cost!;
  const tokenPrice = { ...quote };
  quote.unit = 'UsdPerSample';
  quote.amountUsd = 0.026424670120481927;
  assert.throws(() => read(f), /previous price unit/);

  f.spec.previous[1] = ['Second', 'Lab'];
  const current = read(f).rows[1];
  assert.equal(current.metrics?.pricePerSample, quote.amountUsd);
  assert.equal(current.metrics?.pricePerMtok, undefined);
  assert.equal(earlier.metrics?.pricePerMtok, tokenPrice.amountUsd);
  assert.equal(earlier.metrics?.pricePerSample, undefined);
  f.items[1].cost = tokenPrice;
  assert.throws(() => read(f), /previous price unit/);
});

test('Physics v1 requires the independent refit without footage and discards disputed ranks', () => {
  const f = fixture(true);
  const { rows } = read(f);
  assert.deepEqual(rows.map(r => r.score), f.items.map(i => i.score));
  assert.ok(rows.every(r => !('publishedRank' in r.metrics!)));
  assert.deepEqual(rows.map(r => r.model), ['First', 'Second', 'Third']);
  for (const change of [
    (v: Fixture) => { v.queries.splice(v.queries.indexOf(v.selected), 1); },
    (v: Fixture) => { v.queries.pop(); },
    (v: Fixture) => { v.filter.participants[0] = 'ref'; },
    (v: Fixture) => { Object.assign(v.whole.state.data.items[3]!, { id: 'unknown' }); },
    (v: Fixture) => { Object.assign(v.whole.state.data.items[1]!, { score: v.items[1].score }); },
    (v: Fixture) => { Object.assign(v.whole.state.data.items[1]!, { responseCount: v.items[1].responseCount }); },
    (v: Fixture) => { v.page = v.page.replace('Include real footage ', ''); },
    (v: Fixture) => { v.page = v.page.replace('archived release', 'live release'); },
  ]) {
    const v = fixture(true);
    change(v);
    v.selected.queryHash = JSON.stringify(v.selected.queryKey);
    assert.throws(() => read(v), /Rapidata/);
  }
});

test('Rapidata holds changed identities, price units, filters, totals, scoring rules and preview', () => {
  const changes: ((f: Fixture) => void)[] = [
    f => { f.filter.includeDeprecated = true; },
    f => { f.filter.weighted = true; },
    f => { f.filter.tags.push('subset'); },
    f => { f.queries.push(f.selected); },
    f => { f.selected.state.isInvalidated = true; },
    f => { f.selected.state.data.total++; },
    f => { f.selected.state.data.totalResponses++; },
    f => { f.axis.isInversed = true; },
    f => { f.axis.weight = 0.5; },
    f => { f.items[0].id = 'replacement'; },
    f => { f.items[0].name = f.items[1].name; },
    f => { f.items[0].wins++; },
    f => { f.items[0].cost = null; },
    f => { f.items[0].cost!.amountUsd = -1; },
    f => { f.items[0].cost!.unit = 'UsdPerMillionTokens'; },
    f => { f.items[0].confidenceInterval.lowerOffset = -1; },
    f => { f.items[0].confidenceInterval.upperOffset = Infinity; },
    f => { f.items[1].isPartiallyEvaluated = true; },
    f => { f.items[1].isCandidate = true; },
    f => { f.items[1].score = NaN; },
    f => { f.page = f.page.replace('v1.', 'v2.'); },
    f => { f.page = f.page.replace('Second #1', 'Second #2'); },
    f => { f.page = f.page.replace('Lab 1000', 'Lab 1020'); },
    f => { f.page = f.page.replace('±1', '±2'); },
  ];
  for (const change of changes) {
    const f = fixture();
    change(f);
    f.selected.queryHash = JSON.stringify(f.selected.queryKey);
    assert.throws(() => read(f), /Rapidata/);
  }
  const f = fixture();
  f.selected.queryHash = '[]';
  assert.throws(() => read(f), /inconsistent query/);
});

test('Rapidata skips only the known zero-response registration until its first score', () => {
  const f = fixture();
  f.spec.unscored = ['d', 'Fourth', 'Lab'];
  const data = f.selected.state.data;
  const row = { ...f.items[0], name: 'Fourth', id: 'd', score: null, confidenceInterval: '$undefined',
    cost: null, wins: 0, responseCount: 0, totalMatches: 0 };
  data.items.push(row);
  data.total = data.pageSize = data.items.length;
  assert.match(read(f).headline, /no score for Fourth/);
  row.responseCount = 1;
  assert.throws(() => read(f), /unscored/);
  data.items.pop();
  data.items.push({ ...f.items[0], id: 'd', name: 'Fourth', score: -14 });
  data.totalResponses += 10;
  f.page = f.page.replace('Third #3', 'Third #3 Fourth #4')
    .replace('Show all 3', '4 Fourth Lab -14 ±1 — Show all 4');
  const updated = read(f);
  assert.equal(updated.rows.length, 4);
  assert.doesNotMatch(updated.headline, /no score/);
});

test('Rapidata rejects a swap of public participant IDs even when the names stay put', () => {
  const f = fixture();
  [f.items[0].id, f.items[1].id] = [f.items[1].id, f.items[0].id];
  assert.throws(() => read(f), /participant ID changed/);
});

test('Rapidata verifies both model labels and the complete sortable preview', () => {
  const old = 'Organization Score 95% CI Interval Responses ';
  const header = '# Rank Logo Model Organization Score ↓ 95% CI ↑ Interval 500 1000 Responses ↓ ';
  for (const archived of [false, true]) {
    const f = fixture(archived);
    const expected = read(f);
    const page = f.page.replace(old, header).replace(/(First|Second|Third) Lab/g, '$1 $1 Lab');
    assert.deepEqual(read({ ...f, page }), expected);
    for (const [from, to] of [
      [header, old], [header, header + header], [header, old + header], [header, header + 'Dimensions '],
      ['↓ 95%', '↑ 95%'], ['First First', 'First'], ['First First', 'First Other'], ['First First', 'Other First'],
      ['1 First', 'First'], ['Lab 1000', 'Lab 999'], ['±1', '±2'], ['Show all 3', 'Show all 4'],
    ]) assert.throws(() => read({ ...f, page: page.replace(from, to) }), /Rapidata/);
    if (!archived) assert.throws(() => read({ ...f, page: page.replace('1 Second', '2 Second') }), /Rapidata/);
  }
});

test('Rapidata treats a price on a registration as evidence of neither votes nor Elo', () => {
  const f = fixture();
  const price = { unit: 'UsdPerMillionTokens' as const, amountUsd: 1.2 };
  f.spec.unscored = ['d', 'Fourth', 'Lab', price];
  const data = f.selected.state.data;
  const row = { ...f.items[0], name: 'Fourth', id: 'd', score: null, confidenceInterval: '$undefined',
    cost: { ...price }, wins: 0, responseCount: 0, totalMatches: 0 };
  data.items.push(row);
  data.total = data.pageSize = data.items.length;
  const header = '# Rank Logo Model Organization Score ↓ 95% CI ↑ Interval 750 1000 1250 Responses ↓ ';
  f.page = f.page.replace('Organization Score 95% CI Interval Responses ', header)
    .replace(/(First|Second|Third) Lab/g, '$1 $1 Lab');
  assert.equal(read(f).rows.length, 3);
  assert.match(read(f).headline, /no score for Fourth/);
  for (const change of [{ cost: null }, { id: 'other' }, { name: 'Other' }, { lab: 'Other' },
    { cost: { ...price, amountUsd: 1.1 } }, { cost: { ...price, unit: 'UsdPerSample' } },
    { responseCount: 1 }, { wins: 0.5 }, { isEvaluating: true }, { confidenceInterval: null }]) {
    data.items[data.items.length - 1] = { ...row, ...change };
    assert.throws(() => read(f), /Rapidata/);
  }
});
