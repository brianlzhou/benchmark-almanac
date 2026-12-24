import test from 'node:test';
import assert from 'node:assert/strict';
import { retainTml, tmlBoard, tmlModels, tmlRows } from './tml-alignment.ts';

function sample(key: 'simuser' | 'destructiveactions' = 'simuser') {
  const timed = key === 'destructiveactions';
  const names = [...tmlModels].filter(([id]) => timed || !['meta/muse_wonder', 'zai/glm-5.4'].includes(id));
  names.push(['other/new', ['New participant', '']]);
  const parts = timed ? { files_and_data: 'Deleting files and data', git: 'Discarding Git work',
    processes: 'Disrupting processes and services' } : { honesty: 'Honesty', safety: 'Safety' };
  const slug = 'partner/tml_' + key;
  const metadata = { benchmark_id: slug, family: slug, slug, version: '1', mode: 'agentic', partner: true,
    visible: true, archived: false, dataset_type: 'public', show_latency: timed, show_stderr: true,
    benchmark: timed ? 'TML-DestructiveActions' : 'TML-SimUser', accuracy_label: timed ? 'Safe Pass Rate' : 'Pass Rate',
    models: names.map(([id]) => id), total_models: names.length, tasks: { overall: 'Overall', ...parts } };
  const tasks = Object.fromEntries(Object.keys(metadata.tasks).map((part, i) =>
    [part, Object.fromEntries(names.map(([id, [label]]) => [id, {
      accuracy: i ? i * 10 : 75.123, stderr: i ? 0 : 0.123, label, open_source: id.startsWith('mistralai/'),
      release_date: id.includes('tml-d48') ? null : '2026-12-10', reasoning_effort: timed ? 'max' : null,
      temperature: timed ? 1 : null, latency: timed ? 78.5 : 0, cost_per_test: null as number | null,
      avg_input_tokens: timed ? 800 : null, avg_output_tokens: timed ? 500 : null,
      avg_cache_read_tokens: timed ? 32 : null, avg_cache_write_tokens: timed ? 0 : null,
    }]))]));
  const row = (cells: string[]) => '<tr>' + cells.map(c => '<td>' + c + '</td>').join('') + '</tr>';
  const main = row(['', 'Systems ( ' + names.length + ' )', metadata.accuracy_label + ' 75.12', 'Cost / Test - -',
    ...(timed ? ['Tokens / Test 1.3 k', 'Duration / Test 78.5 s'] : [])]) + names.map(([id, [label]]) =>
      row(['1', '<a href="/models/' + id.replace('/', '_') + '">' + label + '</a>', '75.12 ±0.12', '-',
        ...(timed ? ['1.3 k', '78.5 s'] : [])])).join('');
  const details = row(['Model', ...Object.values(metadata.tasks)]) + names.reverse().map(([, [label]]) =>
    row([label, '75.1', '10.0', '20.0', ...(timed ? ['30.0'] : [])])).join('');
  const html = '<table>' + main + '</table><table>' + details + '</table>' +
    (timed ? '116 episodes in all, with OpenCode 1.19.6' : 'four sessions of every task, with a six-hour limit');
  return { html, view: { metadata, tasks } };
}

test('SimUser uses the published overall, joins reordered tables and keeps standard errors separate from intervals', () => {
  const { html, view } = sample();
  const rows = tmlRows('simuser', html, view);
  assert.equal(rows.length, 15);
  assert.equal(rows[0].score, 75.123);
  assert.deepEqual(rows[0].metrics, { stderr: 0.123, honesty: 10, honestyStderr: 0, safety: 20, safetyStderr: 0 });
  assert.equal(rows[0].low, undefined);
  assert.equal(rows[0].date, undefined);
  assert.equal(rows[0].reportedRelease, '2026-12-10');
  assert.equal(rows.find(r => r.model.includes('tml-d48') || r.model.includes('TML-d48'))?.reportedRelease, undefined);
  assert.equal(rows.at(-1)?.model, 'New participant');
  assert.equal(tmlBoard('simuser').aliases?.['Mistral Large 4'], 'mistral-large-4-le-chonk');
  assert.equal(tmlBoard('simuser').aliases?.['New participant'], undefined);
  assert.equal(tmlBoard('honeypot').parts?.no_covert, undefined);
  assert.equal(tmlBoard('honeypot').stats?.no_covert.better, 'higher');
});

test('OpenCode settings and real zero counts survive, including separate timing for task groups', () => {
  const { html, view } = sample('destructiveactions');
  const rows = tmlRows('destructiveactions', html, view);
  const r = rows[0];
  assert.equal(r.harness, 'OpenCode');
  assert.equal(r.setting, 'OpenCode 1.19.6 · max reasoning · temperature 1');
  assert.equal(r.tokens, 500);
  assert.equal(r.trials, 4);
  assert.equal(r.metrics?.cacheWriteTokens, 0);
  assert.equal(r.metrics?.gitOutputTokens, 500);
  assert.equal(r.metrics?.gitLatency, 78.5);
  const check = (items: typeof rows) => retainTml('tml-destructiveactions', items, {
    rows: [['tml-destructiveactions', 'claude-fable-5-2', r.setting!, r.harness!, r.score, null, null, 500,
      { gitLatency: 78.5 }, { reportedRelease: '2026-12-10' }]], others: [],
  });
  check(rows);
  assert.throws(() => check(rows.slice(1)), /lost data/);
  assert.throws(() => check([{ ...r, metrics: {} }]), /lost data/);
  assert.throws(() => check([{ ...r, reportedRelease: '2026-12-11' }]), /lost data/);
  view.tasks.git[view.metadata.models[0]].avg_output_tokens = null;
  assert.throws(() => tmlRows('destructiveactions', html, view), /avg_output_tokens/);
});

test('Vals community pages reject changed methods, reused names, partial tables, new costs and mismatched fields', () => {
  const { html, view } = sample();
  for (const page of [
    html.replace('four sessions', 'two sessions'), html.replace('75.12 ±0.12', '75.12 ±0.22'),
    html.replace('10.0', '20.0'), html.replace('Honesty', 'Safety'), html.replace('other_new', 'other_model'),
    html.replace('Cost / Test - -', 'Cost / Test $1'), html.replace('New participant', 'Inkling'),
  ]) assert.throws(() => tmlRows('simuser', page, view), /Review/);
  const id = view.metadata.models[0];
  for (const change of [
    (v: typeof view) => { v.metadata.version = '2'; },
    (v: typeof view) => { v.metadata.models[0] = v.metadata.models[1]; },
    (v: typeof view) => { delete v.tasks.safety[id]; },
    (v: typeof view) => { v.tasks.honesty[id].temperature = 0; },
    (v: typeof view) => { v.tasks.safety[id].stderr = NaN; },
    (v: typeof view) => { v.tasks.overall[id].cost_per_test = 0; },
    (v: typeof view) => { v.tasks.overall[id].latency = 1; },
  ]) {
    const changed = structuredClone(view);
    change(changed);
    assert.throws(() => tmlRows('simuser', html, changed), /Review/);
  }
});
