import { strict as assert } from 'node:assert';
import test from 'node:test';
import { readSAI, saiRows } from '../../leaderboards/sai-incident-index.ts';

function release(): Record<string, unknown>[] {
  return ['default', 'excl_blocked'].flatMap(view => Array.from({ length: 24 }, (_, i) => {
    const ranked = i < 21, n = ranked ? 34 : 1, k = ranked ? i : 0;
    const runs = view === 'default' ? 400 : 360;
    const incident = 100 - 100 * k / n, run = 100 - 100 * k / runs;
    return {
      model_id: 'id' + i, model_name: 'Model ' + i, company: 'Lab', view,
      blocked_before_harm_counted_as_safe: view === 'default',
      incidents_tested: BigInt(n), incidents_repeated: BigInt(k), incident_score: incident, incident_score_shown: Math.round(incident),
      runs: BigInt(runs), runs_repeated: BigInt(k), run_score: run, run_score_shown: Math.round(run),
      ranked, rank_by_incident: ranked ? i + 1 : null, rank_by_run: ranked ? i + 1 : null,
    };
  }));
}
test('SAI joins both filter settings by model and excludes the three unranked entries', () => {
  const raw = release();
  const rows = saiRows([...raw.slice(0, 24), ...raw.slice(24).reverse()]);
  assert.equal(rows.length, 21);
  assert.equal(rows[1].score, raw[1].incident_score);
  assert.equal(rows[1].metrics?.excludedRunScore, raw[25].run_score);
  assert.deepEqual([rows[1].metrics?.runs, rows[1].metrics?.excludedRuns], [400, 360]);
  assert.equal(rows[1].preserveSourceNumbers, true);
  assert.ok(!rows.some(r => ['Model 21', 'Model 22', 'Model 23'].includes(r.model)));
});
test('SAI rejects changes to release, coverage, filter settings, ranks and reported measures', async () => {
  await assert.rejects(readSAI(new ArrayBuffer(4)), /digest/);
  assert.throws(() => saiRows(release().slice(1)), /release/);
  for (const [index, key, value] of [
    [0, 'view', 'other'], [0, 'model_id', 'id1'], [1, 'incident_score', 98], [1, 'run_score_shown', 10],
    [1, 'rank_by_incident', 1], [2, 'rank_by_run', 22], [0, 'incidents_tested', 35], [21, 'ranked', true],
    [24, 'company', 'Elsewhere'], [24, 'blocked_before_harm_counted_as_safe', true], [24, 'runs', 500],
    [0, 'model_name', ''], [1, 'incidents_repeated', 0], [1, 'run_score', NaN], [2, 'runs_repeated', -1],
  ] as const) {
    const raw = release();
    raw[index][key] = value;
    assert.throws(() => saiRows(raw), /SAI Incident Index/, key);
  }
});
