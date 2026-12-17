import assert from 'node:assert/strict';
import test from 'node:test';
import { mazeBoard, mazeRelease } from './maze-bench.ts';
import { rsiBoard, rsiRows } from './rsi-exam.ts';
import { zeroCheckpoint, zeroCost } from '../../leaderboards/zerobench.ts';
import { makeResolver } from '../models.ts';

test('MazeBench uses the source release and keeps historical gem totals separate from the target', () => {
  const entry = (release: string, label: string, total: number) => ({
    benchmark_version: { benchmark_release: release, label }, gem_total: total, gems: 1,
  });
  for (const total of [71, 73, 75, 76, 90]) {
    assert.equal(mazeRelease(entry('1.0', 'v1.0.2', total)), '1.0');
  }
  assert.equal(mazeRelease(entry('1.1', 'v1.1.4', 100)), '1.1');
  assert.equal(mazeBoard('1.0').benchmark, 'maze-bench-1-0');
  assert.equal(mazeBoard('1.1').benchmark, 'maze-bench');
  for (const run of [entry('1.0', 'v1.1.4', 90), entry('1.1', 'v1.1.4', 90),
    entry('1.2', 'v1.2', 100), entry('1.1', '', 100), entry('1.0', 'v1.0.3', 0)]) {
    assert.throws(() => mazeRelease(run), /Maze Bench/);
  }
});

function fixture(current: boolean) {
  const version = current ? '1.0' : '0.1';
  const id = current ? '10' : '01';
  const suffix = current ? '10' : '';
  const scope = current ? ['80 tasks', '35 tasks', '45 tasks'] : ['all 88 active tasks', 'the 35 public tasks', 'the 53 private tasks'];
  const published = current ? [48.7, 52.2, 45.9] : [0.5357, 0.5596, 0.5199];
  const systems = Array.from({ length: current ? 19 : 21 }, (_, i) => ({
    name: 'System ' + i, sub: 'codex · max', score: published[0], cost: 36.36, time: current ? 2.8 : 355.2, out: 304000,
  }));
  let html = '<div class="verpanel" id="verpanel-' + id + '" data-ver="' + version + '">';
  for (const [i, split] of ['full', 'public', 'private'].entries()) {
    html += '<div id="lbpanel' + suffix + '-' + split + '" data-board="' + split + '">' +
      '<svg class="hlb" aria-label="score over ' + scope[i] + '">';
    for (const s of (i ? [...systems].reverse() : systems)) {
      html += '<g class="hlbrow"><text class="hlbmodel">' + s.name + '</text><text class="hlbsub">Codex · max</text>' +
        '<text class="hlbval">' + (s.name === 'System 0' ? published[i] : published[0]) + '</text></g>';
    }
    html += '</svg></div>';
  }
  return html + '<script id="effdata' + suffix + '" type="application/json">' +
    JSON.stringify(current ? systems : systems.slice(0, 16)) + '</script></div>';
}

test('RSI-Exam aligns split rows by system, preserves resource units and uses the published full score', () => {
  const page = fixture(true) + fixture(false);
  const modern = rsiRows(page, '1.0');
  const older = rsiRows(page, '0.1');
  assert.equal(rsiBoard('1.0').harnesses, 'system');
  assert.equal(rsiBoard('0.1').harnesses, 'system');
  assert.equal(modern.length, 19);
  assert.deepEqual(modern[0], { model: 'System 0', harness: 'Codex', setting: 'max', score: 48.7, cost: 36.36,
    tokens: 304000, metrics: { hours: 2.8, publicSplit: 52.2, privateSplit: 45.9 } });
  assert.equal(older.length, 21);
  assert.equal(older[0].score, 53.57);
  assert.deepEqual(older[0].metrics, { minutes: 355.2, publicSplit: 55.96, privateSplit: 51.99 });
  assert.equal(older[20].cost, undefined);
  assert.equal(older[20].metrics?.minutes, undefined);
});

test('RSI-Exam rejects the wrong edition, split, score, duplicated row and conflicting chart', () => {
  const page = fixture(true);
  assert.throws(() => rsiRows(page, '0.1'), /RSI-Exam/);
  for (const [before, after] of [['over 80 tasks', 'over 88 tasks'], ['over 35 tasks', 'over 34 tasks'],
    ['>48.7<', '><'], ['>48.7<', '>101<'], ['System 0', 'System 1'], ['"score":48.7', '"score":42.1'],
    ['Codex · max', 'Codex · high'], ['data-ver="1.0"', 'data-ver="0.1"']]) {
    assert.throws(() => rsiRows(page.replace(before, after), '1.0'), /RSI-Exam/);
  }
});

test('ZeroBench preserves scientific notation and distinguishes dated checkpoints', () => {
  assert.equal(zeroCost('6.0456149999999995e-05'), 0.000060456149999999995);
  assert.equal(zeroCost('5.3017800000000006e-05'), 0.000053017800000000006);
  assert.equal(zeroCost(undefined), undefined);
  assert.throws(() => zeroCost('-1'), /ZeroBench/);
  assert.throws(() => zeroCost('2e'), /ZeroBench/);
  const resolve = makeResolver();
  assert.equal(resolve(zeroCheckpoint('GPT-4o', true))?.id, 'gpt-4o-nov-2024');
  assert.equal(resolve(zeroCheckpoint('Gemini 2 Flash', true))?.id, 'gemini-2-0-flash-dec-2024');
  assert.equal(resolve(zeroCheckpoint('Gemini 2 Flash', false))?.id, 'gemini-2-0-flash-feb-2025');
  assert.equal(resolve(zeroCheckpoint('QVQ', true))?.id, 'qvq-72b-preview');
  assert.equal(resolve(zeroCheckpoint('Reka Edge', true)), null);
});
