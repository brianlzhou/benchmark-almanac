// Tests for Rapidata benchmark.ai RSC extraction: run with `npm test`.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { decodeRsc, extractParticipants } from './boards/rapidata-rsc.ts';

const BID = 'bmk_foo';
const baseModel = { id: 'par_b', name: 'A', score: 1234, benchmarkId: BID };

const flatQuery = (flag: boolean | undefined, score: number, benchmarkId = BID) =>
  JSON.stringify({
    data: [
      { ...baseModel, benchmarkId, score },
      ...(flag ? [{ ...baseModel, benchmarkId, id: 'par_x', name: 'X', score: 12, isDeprecated: true }] : []),
    ],
    queryKey: [
      'benchmark-standings-query',
      benchmarkId,
      flag === undefined ? {} : { includeDeprecated: flag },
    ],
  });

const dehydratedQuery = (
  opts: Record<string, unknown>,
  score: number,
  extra: { benchmarkId?: string; status?: string; total?: number; keyFirst?: boolean } = {},
) => {
  const benchmarkId = extra.benchmarkId ?? BID;
  const items = [
    { ...baseModel, benchmarkId, score },
    ...(opts.includeDeprecated === true
      ? [{ ...baseModel, benchmarkId, id: 'par_x', name: 'X', score: 12, isDeprecated: true }]
      : []),
  ];
  const state = {
    data: { total: extra.total ?? items.length, page: 1, pageSize: items.length, items },
    status: extra.status ?? 'success',
  };
  const queryKey = [
    'benchmark-standings-query',
    benchmarkId,
    {
      tags: [],
      participants: [],
      leaderboards: [],
      countries: [],
      languages: [],
      genders: [],
      ageBuckets: [],
      occupations: [],
      weighted: false,
      ...opts,
    },
  ];
  const queryHash = JSON.stringify(queryKey);
  return extra.keyFirst
    ? { queryKey, queryHash, dehydratedAt: 1, state }
    : { dehydratedAt: 1, state, queryKey, queryHash };
};

const wrapRscLine = (queries: unknown[]) =>
  `1f:${JSON.stringify(['$', '$L40', null, { state: { mutations: [], queries } }])}\n`;

const wrapFlightHtml = (rscLine: string) =>
  `<script>self.__next_f.push([1,${JSON.stringify(rscLine)}])</script>`;

test('selects includeDeprecated=false when false precedes true', () => {
  const flat = [flatQuery(false, 99), flatQuery(true, 55)].join(' ');
  assert.deepEqual(extractParticipants(flat, BID).map((x) => x.score), [99]);

  const rsc = wrapRscLine([
    dehydratedQuery({ includeDeprecated: false }, 99),
    dehydratedQuery({ includeDeprecated: true }, 55),
  ]);
  assert.deepEqual(extractParticipants(rsc, BID).map((x) => x.score), [99]);
});

test('selects includeDeprecated=false when order is reversed (true before false)', () => {
  const flat = [flatQuery(true, 55), flatQuery(false, 99)].join(' ');
  assert.deepEqual(extractParticipants(flat, BID).map((x) => x.score), [99]);

  const rsc = wrapRscLine([
    dehydratedQuery({ includeDeprecated: true }, 55),
    dehydratedQuery({ includeDeprecated: false }, 99),
  ]);
  assert.deepEqual(extractParticipants(rsc, BID).map((x) => x.score), [99]);

  // Also works end-to-end through Next.js flight decoding and when queryKey precedes state.
  const html = wrapFlightHtml(
    wrapRscLine([
      dehydratedQuery({ includeDeprecated: true }, 55, { keyFirst: true }),
      dehydratedQuery({ includeDeprecated: false }, 99, { keyFirst: true }),
    ]),
  );
  assert.deepEqual(extractParticipants(decodeRsc(html), BID).map((x) => x.score), [99]);
});

test('fails closed on includeDeprecated=true-only payload', () => {
  assert.throws(() => extractParticipants(flatQuery(true, 55), BID), /includeDeprecated=true/);
  const rsc = wrapRscLine([dehydratedQuery({ includeDeprecated: true }, 55)]);
  assert.throws(() => extractParticipants(rsc, BID), /includeDeprecated=true/);
});

test('adjacent includeDeprecated=false query for another benchmark does not leak onto true-only query', () => {
  const flat = [flatQuery(true, 55, BID), flatQuery(false, 99, 'bmk_other')].join(' ');
  assert.throws(() => extractParticipants(flat, BID), /includeDeprecated=true/);
});

test('fails closed on missing fit, unrelated benchmarkId, or bare participant objects', () => {
  assert.throws(() => extractParticipants('', BID), /no matching benchmark-standings-query/);
  assert.throws(
    () => extractParticipants(flatQuery(false, 99, 'bmk_other'), BID),
    /no matching benchmark-standings-query/,
  );
  assert.throws(
    () => extractParticipants(JSON.stringify([baseModel]), BID),
    /no matching benchmark-standings-query/,
  );
});

test('fails closed when includeDeprecated flag is omitted', () => {
  assert.throws(() => extractParticipants(flatQuery(undefined, 99), BID), /missing explicit includeDeprecated=false/);
});

test('fails closed on ambiguous conflicting includeDeprecated=false queries', () => {
  const flat = [flatQuery(false, 99), flatQuery(false, 88)].join(' ');
  assert.throws(() => extractParticipants(flat, BID), /ambiguous standings/);

  const rsc = wrapRscLine([
    dehydratedQuery({ includeDeprecated: false }, 99),
    dehydratedQuery({ includeDeprecated: false }, 88),
  ]);
  assert.throws(() => extractParticipants(rsc, BID), /ambiguous standings/);
});

test('allows identical duplicate includeDeprecated=false queries', () => {
  const rsc = wrapRscLine([
    dehydratedQuery({ includeDeprecated: false }, 99),
    dehydratedQuery({ includeDeprecated: false }, 99),
  ]);
  assert.deepEqual(extractParticipants(rsc, BID).map((x) => x.score), [99]);
});

test('ignores weighted, filtered, and non-success queries', () => {
  const rsc = wrapRscLine([
    dehydratedQuery({ includeDeprecated: false, weighted: true }, 77),
    dehydratedQuery({ includeDeprecated: false, tags: ['hard'] }, 66),
    dehydratedQuery({ includeDeprecated: false }, 44, { status: 'error' }),
    dehydratedQuery({ includeDeprecated: true }, 55),
    dehydratedQuery({ includeDeprecated: false }, 99),
  ]);
  assert.deepEqual(extractParticipants(rsc, BID).map((x) => x.score), [99]);
});

test('fails closed when standings payload is truncated relative to total', () => {
  const rsc = wrapRscLine([dehydratedQuery({ includeDeprecated: false }, 99, { total: 5 })]);
  assert.throws(() => extractParticipants(rsc, BID), /truncated standings query/);
});
