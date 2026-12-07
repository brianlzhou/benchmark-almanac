// The open and closed page's math (src/lib/gap-view.ts): the sparse ability fit, the two frontier lines, the gap,
// the ECI scale and the URL.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Matrix, compute, fitSparse, needFor, readState, writeState, verdict, type GapExtra, type Payload, type State } from '../../src/lib/gap-view.ts';

const logistic = (z: number) => 100 / (1 + Math.exp(-z));

test('the sparse fit recovers the order of abilities from scores on tests of different difficulty', () => {
  const ability = [-1, 0, 0.5, 2];
  const difficulty = [-0.5, 0, 1];
  // model 3 skips the hardest test, which must not lift it above where it belongs
  const cols = difficulty.map((d, j) => new Map(ability.flatMap((a, m) => (m === 3 && j === 2 ? [] : [[m, logistic(a - d)] as [number, number]]))));
  const fit = fitSparse(cols);
  const th = ability.map((_, m) => fit.get(m)!.th);
  for (let m = 1; m < th.length; m++) assert.ok(th[m] > th[m - 1], `model ${m} should rank above model ${m - 1}`);
  // differences in ability come back on the logit scale
  assert.ok(Math.abs(th[3] - th[2] - 1.5) < 0.05);
  assert.equal(fit.get(3)!.has, 2);
});

test('a model needs more scores as the pick grows', () => {
  assert.equal(needFor(1), 1);
  assert.equal(needFor(5), 2);
  assert.equal(needFor(20), 3);
  assert.equal(needFor(500), 5);
});

// four closed and three open models on three tests, released a quarter apart
function payload(): { p: Payload; extra: GapExtra } {
  const models: Payload['models'] = [
    ['c1', 'Closed One', 'lab-a', '2025-03-01', 1],
    ['o1', 'Open One', 'lab-b', '2025-06-01', 1],
    ['c2', 'Closed Two', 'lab-a', '2025-09-01', 1],
    ['o2', 'Open Two', 'lab-b', '2025-12-01', 1],
    ['c3', 'Closed Three', 'lab-a', '2026-03-01', 1],
    ['o3', 'Open Three', 'lab-b', '2026-06-01', 1],
    ['c4', 'Closed Four', 'lab-a', '2026-09-01', 1],
  ];
  const ability = [0, -0.5, 1, 0.6, 2, 1.2, 3];
  const difficulty = [-1, 0, 1];
  const benches: Payload['benches'] = difficulty.map((_, j) => [`t${j}`, `Test ${j}`, 'reasoning', '%', 1]);
  const ind = difficulty.map((d) => ability.flatMap((a, m) => [m, Math.round(logistic(a - d) * 10) / 10]));
  const p: Payload = { v: 1, asOf: '2026-12-01', minModels: 3, labs: {}, models, benches, ind, lab: difficulty.map(() => []), presets: [] };
  // ECI rises with ability, so the scale fits exactly
  const extra: GapExtra = { v: 1, open: 'cocococ', eci: ability.map((a) => 140 + 10 * a), presets: [{ id: 'all', name: 'Every benchmark', how: '', b: ['t0', 't1', 't2'] }] };
  return { p, extra };
}

test('the closed and open lines step up at each new best and the gap is measured today and a year ago', () => {
  const { p, extra } = payload();
  const mx = new Matrix(p);
  const st: State = { b: ['t0', 't1', 't2'], preset: 'all', src: 'all', range: 'all' };
  const r = compute(mx, extra, st, p.asOf);
  assert.equal(r.scale, 'eci');
  assert.ok((r.r2 ?? 0) > 0.95);
  assert.deepEqual(
    r.closed.steps.map((s) => p.models[s.m][0]),
    ['c1', 'c2', 'c3', 'c4'],
  );
  assert.deepEqual(
    r.open.steps.map((s) => p.models[s.m][0]),
    ['o1', 'o2', 'o3'],
  );
  assert.equal(p.models[r.closed.now!.m][0], 'c4');
  assert.equal(p.models[r.open.now!.m][0], 'o3');
  // on the ECI scale the gap is close to 10 points per unit of ability: 3 - 1.2 today, and 1 - 0.6 a year ago, when
  // Closed Two and Open Two were the newest of each kind
  assert.ok(Math.abs(r.gapNow! - 18) < 1.5, `gap now ${r.gapNow}`);
  assert.ok(Math.abs(r.gapYearAgo! - 4) < 1, `gap a year ago ${r.gapYearAgo}`);
  assert.equal(verdict(r), 'Open models are falling behind');
  // closed models first reached Open Three's level with Closed Three
  assert.equal(r.caughtUp, '2026-03-01');
  // the table puts the widest gap first
  assert.ok(r.benches[0].gap! >= r.benches[1].gap!);
});

test('a model of unknown weights stays out of both lines', () => {
  const { p, extra } = payload();
  const mx = new Matrix(p);
  const r = compute(mx, { ...extra, open: 'cococo-' }, { b: ['t0', 't1', 't2'], preset: null, src: 'all', range: 'all' }, p.asOf);
  assert.equal(p.models[r.closed.now!.m][0], 'c3');
});

test('the address keeps a preset by name and the reader’s own picks as a list', () => {
  const { extra } = payload();
  const fallback: State = { b: ['t0', 't1', 't2'], preset: 'all', src: 'all', range: '2y' };
  const known = (id: string) => /^t\d$/.test(id);
  assert.equal(writeState(fallback, fallback), '');
  const own: State = { ...fallback, b: ['t2', 't0'], preset: null, src: 'ind', range: 'all' };
  const q = writeState(own, fallback);
  assert.equal(q, '?t=t2,t0&src=ind&range=all');
  assert.deepEqual(readState(q, fallback, extra.presets, known), own);
  // an unknown or malformed id is dropped
  assert.deepEqual(readState('?t=t1,nope,Bad!', fallback, extra.presets, known).b, ['t1']);
});
