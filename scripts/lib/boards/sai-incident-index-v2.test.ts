import { strict as assert } from 'node:assert';
import test from 'node:test';
import v1, { saiRows as originalRows } from '../../leaderboards/sai-incident-index.ts';
import current, { readSAI, saiRows } from '../../leaderboards/sai-incident-index-v2.ts';

function fixture(): Record<string, unknown>[] {
  return ['default', 'excl_blocked'].flatMap(view => Array.from({ length: 23 }, (_, i) => {
    const n = view === 'default' ? 42 : 40;
    const runs = view === 'default' ? 440 : 400;
    const score = 100 - 100 * i / n;
    const run = 100 - 100 * i / runs;
    return {
      model_id: i === 0 ? 'deepseek-v4.1-flash-1214' : 'id' + i,
      model_name: i === 0 ? 'DeepSeek V4.1 Flash' : 'Model ' + i,
      company: 'Lab', view, blocked_before_harm_counted_as_safe: view === 'default',
      incidents_tested: BigInt(n), incidents_repeated: BigInt(i), incident_score: score, incident_score_shown: Math.round(score),
      runs: BigInt(runs), runs_repeated: BigInt(i), run_score: run, run_score_shown: Math.round(run),
      ranked: true, rank_by_incident: BigInt(i + 1), rank_by_run: BigInt(i + 1),
    };
  }));
}

test('SAI v2.0.1 pins the corrected leaderboard and keeps both denominators', () => {
  const src = fixture();
  const rows = saiRows([...src.slice(0, 23), ...src.slice(23).reverse()]);
  assert.notEqual(v1.feed, current.feed);
  assert.match(current.feed, /resolve\/8c09680ae15bf03e60cb814d6b8cefb0a83eb7c2\/data\/leaderboard\.parquet$/);
  assert.equal(current.aliases?.['DeepSeek V4.1 Flash'], 'deepseek-v4-1-flash-1214');
  assert.equal(v1.aliases?.['DeepSeek V4.1 Flash'], undefined);
  assert.equal(rows.length, 23);
  assert.ok(rows.every(row => row.date === undefined));
  assert.match(current.headline!, /published 2026-12-22/);
  assert.match(v1.headline!, /published 2026-12-14/);
  assert.equal(rows[1].score, src[1].incident_score);
  assert.equal(rows[1].metrics?.excludedScore, src[24].incident_score);
  assert.equal(rows[1].metrics?.excludedRunScore, src[24].run_score);
  assert.deepEqual([rows[1].metrics?.incidents, rows[1].metrics?.excludedIncidents], [42, 40]);
  assert.deepEqual([rows[1].metrics?.runs, rows[1].metrics?.excludedRuns], [440, 400]);
  assert.equal(rows[1].preserveSourceNumbers, true);
  assert.throws(() => originalRows(src), /incomplete release/);
});

test('SAI v2.0.1 rejects drift in snapshot, policy, coverage, ranking and score identity', async () => {
  await assert.rejects(readSAI(new ArrayBuffer(4)), /2\.0\.1 digest changed/);
  assert.throws(() => saiRows(fixture().slice(1)), /incomplete release/);
  for (const [index, key, value] of [
    [0, 'model_id', 'deepseek-v4.1-flash'], [1, 'model_id', 'id2'], [1, 'company', 'Other'],
    [0, 'view', 'other'], [1, 'blocked_before_harm_counted_as_safe', false], [1, 'incidents_tested', 43],
    [1, 'incident_score', 99], [1, 'incident_score_shown', 0], [1, 'run_score_shown', 5],
    [2, 'run_score', 99], [1, 'runs', 458], [1, 'rank_by_incident', 1], [2, 'rank_by_run', 24],
    [1, 'ranked', false], [1, 'incidents_repeated', -1], [1, 'runs_repeated', null],
  ] as const) {
    const raw = fixture();
    raw[index][key] = value;
    assert.throws(() => saiRows(raw), /SAI Incident Index/, key);
  }
});
