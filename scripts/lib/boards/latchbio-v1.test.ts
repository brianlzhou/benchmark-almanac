import assert from 'node:assert/strict';
import test from 'node:test';
import { BIO_FEED } from '../../leaderboards/biosecbench-refusal.ts';
import { latchBioV1 } from './latchbio-v1.ts';
import { scoreValues } from '../score-precision.ts';

const scope = { benchmark: 'example', key: 'public', url: 'https://benchmarks.bio/example', evaluations: 3, minimum: 2 };
const pct = latchBioV1({ ...scope, metric: 'percent' });
const skill = latchBioV1({ ...scope, metric: 'Brier skill' });
const scale = { label: 'Brier skill', min: -3, max: 1, decimals: 3 };
const first = { id: 'one', model: 'Model*', rank: 1, harness: 'Pi', modelVariant: 'LSVP',
  scorePct: 17.57, avgCost: 4.1284, avgTurns: 12.26, avgTokens: 3178765 };
const second = { ...first, id: 'two', rank: 2, harness: 'Other', scorePct: 0, avgTurns: null };
const release = {
  schemaVersion: 1, resultVersion: 'v1',
  benchmarks: [{ id: 'public', canonicalUrl: scope.url, v2EvaluationCount: 3 }],
  benchmarkLeaderboards: { public: [first, second] },
};
const brier = {
  ...release, benchmarks: [{ ...release.benchmarks[0], scoreScale: scale }],
  benchmarkLeaderboards: { public: [first, second].map(({ scorePct, ...r }) => ({ ...r, score: scorePct ? 0.4323 : -0.3237 })) },
};

test('LatchBio V1 preserves reported precision, variants, zero scores and absent turns', async t => {
  let data: unknown = release;
  t.mock.method(globalThis, 'fetch', async (url: string) => {
    assert.equal(url, BIO_FEED);
    return Response.json(data);
  });
  const [a, b] = await pct.fetch();
  assert.deepEqual([a.model, a.setting, a.harness, a.score, b.harness, b.score],
    ['Model', 'LSVP', 'Pi', 17.57, 'Other', 0]);
  assert.deepEqual(scoreValues(a, false), { score: 17.57, cost: 4.1284, metrics: { rank: 1, turns: 12.26, totalTokens: 3178765 } });
  assert.deepEqual(b.metrics, { rank: 2, totalTokens: 3178765 });
  await assert.rejects(skill.fetch(), /scale/);
  data = brier;
  assert.deepEqual((await skill.fetch()).map(r => scoreValues(r, false).score), [0.4323, -0.3237]);
  await assert.rejects(pct.fetch(), /scale/);
  data = { ...brier, benchmarkLeaderboards: { public: brier.benchmarkLeaderboards.public.map(r => ({ ...r, score: -4 })) } };
  await assert.rejects(skill.fetch(), /score/);
});

test('LatchBio rejects shifted releases, missing fields, rank drift and duplicate identities', async t => {
  let data: unknown;
  t.mock.method(globalThis, 'fetch', async () => Response.json(data));
  for (data of [
    { ...release, resultVersion: 'v0' }, { ...release, schemaVersion: 2 },
    { ...release, benchmarks: [] }, { ...release, benchmarks: [...release.benchmarks, ...release.benchmarks] },
    { ...release, benchmarks: [{ ...release.benchmarks[0], v2EvaluationCount: 4 }] },
    { ...release, benchmarks: [{ ...release.benchmarks[0], canonicalUrl: 'https://example.org' }] },
    { ...release, benchmarkLeaderboards: { public: [first] } },
    ...[{ id: 'two' }, { rank: 2 }, { model: 'Model' }, { harness: 'Other' }, { harness: 'New' },
      { scorePct: null }, { scorePct: -1 }, { scorePct: 101 }, { score: 0 }, { avgTurns: -1 },
      { avgCost: 0 }, { avgTokens: null }].map(update => ({
      ...release, benchmarkLeaderboards: { public: [{ ...first, ...update }, second] },
    })),
    { ...release, benchmarkLeaderboards: { public: [first, { ...second, scorePct: 88 }] } },
  ]) await assert.rejects(pct.fetch(), /LatchBio|Missing ranked results/);
});
