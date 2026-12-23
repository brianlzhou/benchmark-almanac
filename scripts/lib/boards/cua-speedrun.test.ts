import test from 'node:test';
import assert from 'node:assert/strict';
import { speedrunPage, speedrunResults, checkSpeedrunRows } from '../../leaderboards/cua-speedrun.ts';

const sets = [
  ['osworld-energy50-representative', 'OSWorld · 50 tasks'],
  ['osworld2-k52', 'OSWorld 2.0 · 52 tasks'],
  ['cua-world-long-k26', 'CUA-World · 26 tasks'],
  ['mypcbench-energy38', 'MyPCBench · 38 tasks'],
];
function run(i: number, model = 'A', variant = '', ablation = false) {
  return {
    model, variant, series: variant ? model + ' · ' + variant : model, ablation,
    model_type: 'closed', release_date: '2026-09-03', model_metadata: { model, model_type: 'closed', release_date: '2026-09-03' },
    effort: 'effort ' + i, entry_id: i, run_id: 'run-' + i, row_type: 'evaluation', provisional: false, reference: false,
    performance: 0.6723498, time_per_task_sec: 13.4, average_time_per_task_sec: 13.4, median_time_per_task_sec: 8,
    cost_usd: 0.026745 as number | null, cost_label: 'Logged estimate',
    cost_range_min_usd: null as number | null, cost_range_max_usd: null as number | null,
    steps_per_task: 3.4, turns_per_task: 8.6, tool_calls_per_task: 21.4, average_output_tokens: 155.7654,
  };
}

function page(rows = [run(1)], index = 0) {
  const tabs = sets.map(([id, label], i) => '<a class="dataset-tab" href="dataset-' + id + '.html" ' +
    (i === index ? 'aria-current="true"' : '') + '><span>' + label + '</span></a>');
  const tr = rows.map(r => '<tr data-entry-id="' + r.entry_id + '" data-model="' + r.model + '" data-effort="' + r.effort +
    '" data-model-type="' + r.model_type + '" data-performance="' + r.performance + '" data-time="13.4" data-cost="' + (r.cost_usd ?? '') + '">' +
    '<td><b>' + r.series + '</b></td><td><span class="effort-chip">' + r.effort + '</span></td>' +
    '<td class="num performance-cell">67.23%</td><td class="num time-cell">13.4s</td><td class="num cost-cell">' +
    (r.cost_usd === null ? '—' : '$0.0267') + '</td></tr>');
  return tabs.join('') + '<strong>Score</strong> is the mean verifier score over the task set, with partial credit.' +
    '<strong>Time</strong> is the mean time per task. <strong>Cost</strong> is the model API cost per task.' +
    'Every configuration ran on the same tasks within its benchmark.' +
    '<button aria-pressed="true" data-track="main">Main track</button><button data-track="all">Include ablations</button>' +
    '<span data-total-count>' + rows.length + '</span><script type="application/json" data-results-data>' +
    JSON.stringify(rows) + '</script>' + tr.join('');
}

test('cua-speedrun keeps the main track, action limits and three other task sets separate', () => {
  const baseline = Array.from({ length: 72 }, (_, i) => run(i + 1));
  baseline[0] = { ...run(1, 'Skydive', 'ChatGPT for Mac'), row_type: 'published_stitch', cost_label: 'Usage not logged', cost_usd: null };
  baseline[1] = run(2, 'B', 'Claude Code');
  baseline[2] = { ...run(3), cost_label: 'API estimate · no cache', cost_range_min_usd: 0.01, cost_range_max_usd: 0.026745 };
  baseline[3] = run(4, 'A', 'Fast I/O');
  const extra = [73, 74, 75, 76].map(i => run(i, 'Kimi K3', 'Single tool call', true));
  const pages = [page([...baseline, ...extra]), ...[28, 4, 4].map((n, i) =>
    page(Array.from({ length: n }, (_, j) => run(100 * (i + 1) + j, 'B', 'Codex')), i + 1))];
  const resolve = (s: string) => s === 'Skydive' ? undefined : s.toLowerCase();
  const { rows, tables } = speedrunResults(pages, resolve, '2026-12-21', { rows: [] });
  assert.equal(rows.length, 72);
  assert.equal(rows[0].cost, undefined);
  assert.equal(rows[0].open, undefined);
  assert.equal(rows[1].harness, 'Claude Code');
  assert.equal(rows[2].metrics?.minCost, 0.01);
  assert.equal(rows[2].metrics?.outputLength, 155.7654);
  assert.equal(rows[2].tokens, undefined);
  assert.equal(rows[3].setting, 'Fast I/O, effort 4');
  assert.equal(rows[3].score, 0.6723498 * 100);
  assert.equal(rows[3].cost, 0.026745);
  const t = tables['cua-speedrun'];
  assert.deepEqual(t.map(v => v.rows.length), [4, 28, 4, 4]);
  assert.equal(t[0].rows[0].label, 'Kimi K3 · Single tool call');
  assert.equal(t[1].rows[0].harnessId, 'codex');
  assert.equal(t[1].rows[0].model, 'b');
  assert.throws(() => speedrunResults(pages.slice(0, 3), resolve, '2026-12-21', { rows: [] }), /pages/);
  assert.throws(() => speedrunResults(pages, s => s, '2026-12-21', { rows: [] }), /Skydive/);
  const overlap = [...pages];
  overlap[3] = page([1, 301, 302, 303].map(i => run(i, 'B', 'Codex')), 3);
  assert.throws(() => speedrunResults(overlap, resolve, '2026-12-21', { rows: [] }), /repeated run/);
  pages[0] = page([...baseline.slice(1), ...extra]);
  assert.throws(() => speedrunResults(pages, resolve, '2026-12-21', { rows: [] }), /coverage/);
});

test('cua-speedrun preserves the FlashCUA harness, low effort and missing usage', () => {
  const flash = [
    [190, 'Qwen4-35B-A3B', 'flashcua-qwen4-35b-a3b-low'],
    [191, 'Meta Muse Glimmer 30B', 'flashcua-muse-glimmer-30b-low'],
    [192, 'DeepSeek-V4.1-Flash-1214', 'flashcua-deepseek-v4.1-flash-1214-low'],
  ] as const;
  const entries = flash.map(([id, name, run_id]) => {
    const r = run(id, name, 'FlashCUA');
    return { ...r, run_id, model_type: 'open', model_metadata: { ...r.model_metadata, model_type: 'open' },
      effort: 'low', cost_usd: null, cost_label: 'Usage not logged' };
  });
  const main = Array.from({ length: 72 }, (_, i) => run(i + 1));
  const extra = [73, 74, 75, 76].map(i => run(i, 'Kimi K3', 'Single tool call', true));
  const pages = [page([...main, ...entries, ...extra]), ...[28, 4, 4].map((n, i) =>
    page(Array.from({ length: n }, (_, j) => run(100 * (i + 1) + j, 'B', 'Codex')), i + 1))];
  const { rows } = speedrunResults(pages, s => s, '2026-12-23', { rows: [] });
  assert.deepEqual(rows.slice(-3).map(r => [r.model, r.harness, r.setting, r.cost, r.open]),
    flash.map(([, name]) => [name, 'FlashCUA', 'low', undefined, true]));
  for (const patch of [{ run_id: 'different' }, { entry_id: 193 }, { effort: 'high' }, { variant: 'Direct API' }]) {
    assert.throws(() => speedrunPage(page([{ ...entries[0], ...patch }]), 0), /FlashCUA/);
  }
  assert.throws(() => speedrunPage(page(entries, 1), 1), /FlashCUA/);
});

test('cua-speedrun rejects shifted task sets, duplicate entries and inconsistent chart or table values', () => {
  const html = page();
  assert.deepEqual(speedrunPage('<script>throw Error()</script>' + html, 0), [run(1)]);
  assert.throws(() => speedrunPage(html, 1), /task set/);
  assert.throws(() => speedrunPage(page([run(1), run(1)]), 0), /configuration/);
  for (const [from, to] of [
    ['50 tasks', '51 tasks'], ['data-total-count>1', 'data-total-count>0'], ['Main track', 'All results'],
    ['"performance":', '"performance":0,"performance":'], ['"performance":0.6723498', '"performance":67.23'],
    ['"steps_per_task":3.4', '"steps_per_task":"3.4"'], ['"turns_per_task":8.6', '"turns_per_task":-1'],
    ['"provisional":false', '"provisional":true'], ['"ablation":false', '"ablation":true'],
    ['"row_type":"evaluation"', '"row_type":"new"'], ['"cost_range_min_usd":null', '"cost_range_min_usd":1'],
    ['"average_time_per_task_sec":13.4', '"average_time_per_task_sec":14.4'],
    ['67.23%', '68.23%'], ['$0.0267', '$0.0268'], ['13.4s', '13.4m'], ['<b>A</b>', '<b>B</b>'],
  ]) assert.throws(() => speedrunPage(html.replace(from, to), 0), from);
});

test('cua-speedrun checks identities, costs, measurements and scores against stored results', () => {
  const resolve = (s: string) => s.toLowerCase();
  const row = { model: 'A', setting: 'high', score: 83.1, reportedRelease: '2026-08-01', open: true, cost: 0.03, metrics: { meanTime: 10 } };
  const prior: Parameters<typeof checkSpeedrunRows>[2] = {
    rows: [['cua-speedrun', 'a', 'high', null, 83.1, null, 0.03, null, { meanTime: 10 }, { reportedRelease: '2026-08-01', open: true }]],
  };
  checkSpeedrunRows([row], resolve, prior);
  for (const changed of [[], [row, row], [{ ...row, score: 83 }], [{ ...row, cost: undefined }],
    [{ ...row, metrics: {} }], [{ ...row, setting: 'low' }], [{ ...row, open: false }]]) {
    assert.throws(() => checkSpeedrunRows(changed, resolve, prior));
  }
});
