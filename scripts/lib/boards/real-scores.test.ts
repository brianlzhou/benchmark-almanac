import test from 'node:test';
import assert from 'node:assert/strict';
import { readOmnekyVideo } from '../../leaderboards/omneky-taste-bench-video.ts';
import { primeRounds, readPrimePCB } from '../../leaderboards/primepcb.ts';
import { rampWins, readRampPhysics } from '../../leaderboards/ramp-physics.ts';

test('Ramp counts one win per level at every subsequent limit, including a setting with no wins', () => {
  const totals = rampWins([
    { level: 'A', wins: [{ setting: 0, attempt: 1 }, { setting: 1, attempt: 10 }] },
    { level: 'B', wins: [] },
    { level: 'C', wins: [{ setting: 1, attempt: 2 }] },
  ], 3);
  assert.deepEqual(totals, [Array(10).fill(1), [0, 1, 1, 1, 1, 1, 1, 1, 1, 2], Array(10).fill(0)]);
});

test('Ramp rejects repeated levels, repeated winners and out-of-range indices', () => {
  const normal = { setting: 0, attempt: 1 };
  const level = { level: 'A', wins: [normal] };
  assert.throws(() => rampWins([level, level], 1), /level/);
  assert.throws(() => rampWins([{ ...level, wins: [normal, { ...normal, attempt: 2 }] }], 1), /win/);
  for (const setting of [-1, 1, 0.5]) assert.throws(() => rampWins([{ ...level, wins: [{ ...normal, setting }] }], 1), /win/);
  for (const attempt of [0, 11, 3.5]) assert.throws(() => rampWins([{ ...level, wins: [{ ...normal, attempt }] }], 1), /win/);
  assert.throws(() => readRampPhysics({ settings: [], levels: [level] }, '2026-12-23'), /coverage/);
});

const samples = [
  { round: 1, accepted: 2, passedTasks: ['0001', '0050'] },
  { round: 2, accepted: 0, passedTasks: [] },
  { round: 3, accepted: 1, passedTasks: ['0050'] },
];
const counts: number[] = [1, ...Array(48).fill(0), 2];
test('PrimePCB keeps all three rounds and does not infer missing first attempts from board totals', () => {
  const outcomes = primeRounds(samples, counts, [2, 0, 1]);
  assert.deepEqual(outcomes.map(row => [row[0], row[49]]), [[1, 1], [0, 0], [0, 1]]);
  assert.throws(() => primeRounds(samples.slice(1), counts, [2, 0, 1]), /round/);
  assert.throws(() => primeRounds(samples, counts.toReversed(), [2, 0, 1]), /disagree/);
  assert.throws(() => primeRounds(samples, counts, [2, 1, 0]), /round/);
  for (const task of ['0001', '0000', '0051', '2']) {
    const changed = [{ ...samples[0], passedTasks: ['0001', task] }, ...samples.slice(1)];
    assert.throws(() => primeRounds(changed, counts, [2, 0, 1]), /identifiers/);
  }
});

test('PrimePCB accepts only the expected data assignment and edition', () => {
  const partial = 'window.PRIMEPCB_LEADERBOARD = {"snapshot":"2026-12-15","entries":[]};';
  assert.throws(() => readPrimePCB(partial, '2026-12-23'), /coverage/);
  assert.throws(() => readPrimePCB(partial + 'throw 1;', '2026-12-23'), /assignment/);
  assert.throws(() => readPrimePCB('window.PRIMEPCB_LEADERBOARD = {x:1};', '2026-12-23'), SyntaxError);
});

const systems = ['Muse Video 2 Meta', 'Seedance 2.5 ByteDance', 'Kling 4.0 Kuaishou', 'MiniMax H3 MiniMax',
  'Wan 3.0 Alibaba', 'Grok Imagine Video 1.5 xAI', 'Gemini Omni 1.2 Flash Google', 'Seedance 2.0 ByteDance', 'Happy Horse 1.1 Alibaba'];
const page = [
  'Published December 21, 2026', '293 Videos generated', '856 Blind judge reviews',
  '34 briefs in this view', 'Three judges, two labs', 'One take per model per brief, with no retries',
  'passes every check and most judges would run it as-is', 'quality scores from 1 (broken) to 10 (agency-grade)',
  '<table><tr><th>#</th><th>Model</th><th>Ready to run</th><th>Ad score</th><th>Show details</th></tr>',
  ...systems.map((name, i) => '<tr><td>' + (i + 1) + '</td><td>' + name + '</td><td>' +
    (i === 0 ? '80.1%' : '40%') + '</td><td>6.25</td><td></td></tr>'), '</table>',
  '<aside>Muse Video 2 Meta 80.1% 6.25</aside>',
].join(' ');

test('Omneky reads one comparison, preserves ties and leaves rounded denominators unknown', () => {
  const rows = readOmnekyVideo(page);
  assert.equal(rows.length, 9);
  assert.deepEqual(rows[0], { model: 'Muse Video 2', score: 80.1, harness: 'Omneky', setting: 'All 34 briefs, one take',
    metrics: { adScore: 6.25 }, preserveSourceNumbers: true });
  assert.equal(rows.filter(row => row.score === 40).length, 8);
});

test('Omneky rejects a changed protocol, ranking, roster or metric scale', () => {
  for (const [from, to] of [['293 Videos', '294 Videos'], ['34 briefs', '31 briefs'], ['no retries', 'one retry'], ['Ad score', 'Votes'],
    ['6.25', '10.1'], ['80.1%', '101%'], ['40%', '41/100'], ['80.1%', '39%'], [systems[1], systems[0]],
    [systems[0], 'Muse Video 2 Alibaba'], ['<td>1</td>', '<td>2</td>']]) {
    assert.throws(() => readOmnekyVideo(page.replace(from, to)), /Omneky/);
  }
  assert.throws(() => readOmnekyVideo(page + page), /coverage/);
});
