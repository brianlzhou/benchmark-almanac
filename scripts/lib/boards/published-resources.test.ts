import { test } from 'node:test';
import assert from 'node:assert/strict';
import handson from '../../leaderboards/handson.ts';
import spatial from '../../leaderboards/spatial-intelligence-index-2.ts';
import tracking from '../../leaderboards/trackingai-iq.ts';

test('HandsOn keeps zero successes and rejects impossible suite counts', async t => {
  const model = { model: 'Example', ranked: true, overall_percent: 72.3, core_trials: 100, core_successes: 93,
    transfer_trials: 16, transfer_successes: 0 };
  let changes = {};
  t.mock.method(globalThis, 'fetch', async () => Response.json({ models: [{ ...model, ...changes }] }));
  const [row] = await handson.fetch();
  assert.equal(row.score, 72.3);
  assert.equal(row.trials, undefined);
  assert.deepEqual(row.metrics, { coreTrials: 100, coreSuccesses: 93, transferTrials: 16, transferSuccesses: 0 });
  for (changes of [{ core_trials: null }, { transfer_trials: 0 }, { core_trials: 1.5 }, { core_successes: -1 },
    { transfer_successes: 17 }, { transfer_successes: '5' }]) {
    await assert.rejects(handson.fetch(), /HandsOn: invalid/);
  }
});

test('TrackingAI joins license labels by name without inferring open weights', async t => {
  const logs = 'ai_name,test_source,date_time,test_score\nA,Mensa Norway,10/21/2026,23\nB,Mensa Norway,10/21/2026,25\n';
  let info = 'ai_name,license\nB,unknown\nA,Apache 2.0\n';
  t.mock.method(globalThis, 'fetch', async (url: string) => new Response(url === tracking.feed ? logs : info));
  const rows = await tracking.fetch();
  assert.deepEqual(rows.map(r => [r.license, r.open]), [['Apache 2.0', undefined], [undefined, undefined]]);
  info += ' A ,Closed Source\n';
  await assert.rejects(tracking.fetch(), /duplicate model metadata/);
});

function spatialPage() {
  const text = Array.from({ length: 40 }, (_, i) => i);
  const vision = text.slice(0, 14);
  const link = (i: number) => '<a href="/models/' + i + '-high">Example ' + i + ' (high)</a>';
  const tr = (cells: (string | number)[]) => '<tr>' + cells.map(c => '<td>' + c + '</td>').join('') + '</tr>';
  const table = (head: string[], ids: number[], row: (i: number) => (string | number)[]) =>
    '<table>' + tr(head) + ids.map(i => tr(row(i))).join('') + '</table>';
  const resource = (head: string[], row: (i: number) => (string | number)[]) =>
    table(['Model', ...head], text.slice().reverse(), i => [link(i), ...row(i)]);
  return '<h1>Spatial Intelligence Index v2</h1>' +
    [text, text.slice(0, 5), vision].map(ids =>
      table(['Rank', 'Model', 'Developer', 'Index', ids === vision ? 'Vision' : 'Maps'], ids,
        i => [i + 1, link(i), 'Lab', 80 - i, 75]) +
      table(['Model', 'Index', 'Cost per agent task (USD)'], ids, i => [link(i), 80 - i, 0.12])
    ).join('') +
    resource(['Developer', 'Output tokens per agent task'], i => ['Lab', i + 1 + 'k']) +
    resource(['Spatial Intelligence Index', 'Output tokens per agent task', 'Effort'], i => [80 - i, i + 1 + 'k', 'high']) +
    resource(['Developer', 'Time per task (min)'], i => ['Lab', i + 2 + ' min']);
}

test('Axis Spatial matches text resources by effort URL and leaves vision rows alone', async t => {
  const page = spatialPage();
  let html = page;
  t.mock.method(globalThis, 'fetch', async () => new Response(html));
  const rows = await spatial.fetch();
  assert.equal(rows.length, 54);
  assert.equal(rows[0].metrics?.outputTokensPerAgentTask, 1000);
  assert.equal(rows[0].metrics?.estimatedMinutes, 2);
  assert.equal(rows[40].metrics?.estimatedMinutes, undefined);
  const speed = page.lastIndexOf('Time per task (min)');
  for (const [from, to] of [['39-high', '39-medium'], ['39-high', '38-high'], ['41 min', '41 s'], ['Lab', 'Other']]) {
    html = page.slice(0, speed) + page.slice(speed).replace(from, to);
    assert.notEqual(html, page);
    await assert.rejects(spatial.fetch(), /Axis Spatial/);
  }
  html = page.replace('40k', '41k');
  await assert.rejects(spatial.fetch(), /Axis Spatial/);
});
