import assert from 'node:assert/strict';
import { test } from 'node:test';
import { checkRetainedRuns } from '../board-identities.ts';
import { begin, review } from '../feed-fields.ts';
import { scoreValues } from '../score-precision.ts';
import { liveBoard, parseReports, submission, trackRows } from './swe-bench-live.ts';

const lite = {
  name: 'agentsvc + Qwen3.8-Flash-Next IQ3_S', set: 'lite', total: 267, resolved: 108, date: '2026-12-03',
  url: 'https://github.com/SWE-bench-Live/submission/tree/main/submissions/lite/agentsvc/qwen3.8-flash-next-iq3_s',
  verified: true,
};
const python = { set: 'verified', total: 500, date: '2025-12-31' };
const pair = [
  { ...python, name: 'SWE-agent + GPT5-Thinking (Medium)', resolved: 152 },
  { ...python, name: 'SWE-agent + Claude-4.5-Sonnet', resolved: 200 },
];

test('SWE-bench-Live reports use the submission total and preserve precision until display', () => {
  const row = submission(lite, 'lite');
  assert.equal(row.link, lite.url);
  assert.equal(row.verified, true);
  assert.equal(row.model, 'Qwen3.8-Flash-Next IQ3_S');
  assert.equal(row.harness, 'agentsvc');
  assert.deepEqual(row.metrics, { resolved: 108, total: 267 });
  assert.equal(scoreValues(row, false).score.toFixed(1), '40.4');
  const other = submission({ ...lite, resolved: [], applied: ['a', 'b'], located: ['b'], verified: false }, 'lite');
  assert.equal(other.score, 0);
  assert.deepEqual(other.metrics, { resolved: 0, total: 267, applied: 2, located: 1 });
  assert.equal(other.verified, false);
});

test('SWE-bench-Live keeps the Verified tab independent from verification marks and other tabs', () => {
  const reports = parseReports([lite, ...pair].map(r => JSON.stringify(r)).join('\r\n') + '\n');
  begin();
  const rows = trackRows(reports.get('verified')!, 'verified');
  assert.equal(rows.length, 2);
  assert.equal(rows[0].setting, 'medium');
  assert(rows.every(r => r.verified === undefined));
  assert.deepEqual(review(rows, undefined, new Set()).fields, ['date', 'name', 'resolved', 'set', 'total']);
  assert.throws(() => trackRows(pair.slice(1), 'verified'), /incomplete/);
  assert.throws(() => trackRows([pair[0], pair[0]], 'verified'), /duplicate/);
  assert.throws(() => parseReports('{"set":"another"}'), /unknown tab/);
  assert.throws(() => parseReports('{'), /malformed/);
});

test('SWE-bench-Live rejects count, identity, date, link and schema drift without inventing zero scores', () => {
  for (const resolved of [null, '8', -1, 1.2, 268, [null], [''], ['id', 'id'], {}, undefined])
    assert.throws(() => submission({ ...lite, resolved }, 'lite'));
  for (const replacement of [
    { total: 0 }, { total: '267' }, { total: 123.5 }, { set: 'full' }, { name: '' }, { name: 'Solo' },
    { name: 'Agent + One + Two' }, { name: 'Brokk + Only' }, { date: '2026-02-29' }, { date: '' },
    { applied: 222 }, { located: [], applied: 500 }, { verified: 'yes' }, { score: 42 },
    { url: 'https://other.example/' }, { url: lite.url.replace('lite/', 'windows/') },
    { url: lite.url + '/..' }, { url: lite.url + '?token=example' },
  ]) assert.throws(() => submission({ ...lite, ...replacement }, 'lite'));
});

test('SWE-bench-Live keeps both Brokk model settings and treats the BOAD pair as a harness', () => {
  const team = submission({ ...python, set: 'java', resolved: 16,
    name: 'Brokk + Sonnet4.5 (Standard) + Gemini-flash3 (Minimal)' }, 'java');
  assert.equal(team.harness, 'Brokk');
  assert.deepEqual(team.models, ['Sonnet4.5 (Standard)', 'Gemini-flash3 (Minimal)']);
  assert.equal(team.setting, undefined);
  assert.equal(liveBoard('java').aliases?.[team.model], undefined);
  const compound = submission({ ...lite, name: 'MIT-IBM Agent (BOAD) + SWE-Agent + Seed-OSS-36B' }, 'lite');
  assert.equal(compound.harness, 'MIT-IBM Agent (BOAD) + SWE-Agent');
  assert.equal(compound.model, 'Seed-OSS-36B');
  assert.equal(compound.models, undefined);
  const windows = submission({ ...python, set: 'windows', resolved: 10, name: 'Win-agent + GPT-5.2-Thinking-Medium' }, 'windows');
  assert.equal(windows.setting, 'medium');
  assert.equal(liveBoard('windows').aliases?.[windows.model], 'gpt-5-2');
});

test('SWE-bench-Live uses explicit aliases only within the reviewed tab', () => {
  for (const track of ['lite', 'verified', 'full', 'ccpp', 'csharp', 'go', 'java', 'tsjs', 'rust', 'windows'] as const) {
    const b = liveBoard(track);
    assert.equal(b.harnesses, 'system');
    assert.equal(b.aliasesOnly, true);
    assert.equal(b.retainDatedRuns, 'submissions');
    assert.equal(b.url, 'https://swe-bench-live.github.io/#leaderboard-' + track);
    assert.equal(b.benchmark, 'swe-bench-live' + (track === 'lite' ? '' : '-' + track));
  }
  assert.equal(liveBoard('lite').aliases?.['GPT 4o'], 'gpt-4o-mar-2025');
  assert.equal(liveBoard('full').aliases?.['GPT 4o'], undefined);
  assert.equal(liveBoard('csharp').aliases?.['DeepSeek 4.1 Flash'], undefined);
  assert.equal(liveBoard('rust').aliases?.['Deepseek-v4.1-Flash'], undefined);
});

test('a submission archive can add fields but cannot lose a run, change its denominator or erase evidence', () => {
  const day = '2026-12-23';
  const row = (metrics: object, info: object) =>
    ['board', 'id', null, 'agent', 42, '2025-04-01', null, null, metrics, info] as const;
  const metrics = { resolved: 42, total: 100 }, info = { run: '2026-04-01', link: lite.url, verified: true };
  const before = { rows: [row(metrics, info)] };
  const check = (rows: ReturnType<typeof row>[]) => checkRetainedRuns(before, { rows }, day, 'submissions');
  check([row({ ...metrics, applied: 94 }, info)]);
  assert.throws(() => check([]), /lost/);
  assert.throws(() => check([row({ ...metrics, total: 110 }, info)]), /published field/);
  assert.throws(() => check([row(metrics, { run: info.run })]), /published field/);
  assert.throws(() => check([row(metrics, { ...info, verified: false })]), /published field/);
  assert.throws(() => check([row(metrics, { ...info, run: '2027-01-01' })]), /future/);
  const later = [row(metrics, { ...info, run: '2026-04-02' })];
  assert.throws(() => check(later), /date changed/);
  checkRetainedRuns(before, { rows: later }, day);
});
