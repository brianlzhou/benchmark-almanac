import { test } from 'node:test';
import assert from 'node:assert/strict';
import { fullAppSnapshot } from '../../leaderboards/nextjs-full-app-evals.ts';
import { sleAsset, sleSnapshot } from '../../leaderboards/sciences-last-exam.ts';

const next = 'nextjs-full-app-evals';
const sle = 'sciences-last-exam';
const nextData = [
  'Claude Fable 5.2 | Claude Code', 'Claude Opus 5.6 | Claude Code', 'Claude Sonnet 5.6 | Claude Code',
  'GPT 6.3 Astra | Codex', 'Gemini 4 Neon | Pi', 'GPT 6.2 Sol | Codex', 'DeepSeek V4.1 Flash | Pi',
  'GPT 6 Luna | Codex', 'Claude Haiku 5.5 | Claude Code', 'All 9 models | —',
];
const units = 'pass@1 | Tokens (mean) | Cost (mean) | Time (mean) |';
const trial = ' | 2.4M (2.1M–2.8M) | $3.50 ($3.10–$4.05) | 12.5 min (11.0 min–14.25 min) |';
const markdown = [
  '- **Last updated:** December 22, 2026', '## Models on Next.js 16.5',
  'pass@1 (first-attempt pass rate) on Next.js 16.5 (16.5.1 and 16.5.3) across tasks run by all listed models, with 95% Wilson confidence intervals.',
  'per-trial means across all runs (passing and failing) with 95% confidence intervals.',
  '| Model | Harness | ' + units,
  ...nextData.map((name, i) => '| ' + name + ' | ' + (i === 9 ? '12% (10%–14%)' : '11% (8%–15%)') + trial),
  '## Progress across releases',
  'Combined results across the 8 models evaluated on all releases using the same graders throughout',
  'Each release uses the tasks that model ran across all stable releases.',
  '| Release | ' + units,
  ...['16.3.8', '16.4.6', '16.5.1', '16.5.3', '16.6.0-canary.28'].map(v => '| Next.js ' + v + ' | 9% (4%–12%)' + trial),
  '## How scoring works', 'one attempt and no retries', 'every functional and browser UX check passes',
  'Tokens include cached input, cost uses public list pricing, and time excludes setup and grading.',
].join('\n');

test('Next.js ranks the nine pairs and keeps the pooled result and five releases separate', () => {
  const out = fullAppSnapshot(markdown);
  assert.equal(out.rows.length, 9);
  assert.ok(out.rows.every(r => r.setting === 'Next.js 16.5.1 and 16.5.3' && r.date === undefined));
  const [r] = out.rows;
  assert.deepEqual([r.model, r.harness, r.score, r.low, r.high, r.cost], ['Claude Fable 5.2', 'Claude Code', 11, 8, 15, 3.5]);
  assert.deepEqual(r.metrics, { totalTokens: 2400000, tokensLow: 2100000, tokensHigh: 2800000,
    costLow: 3.1, costHigh: 4.05, latency: 750, secondsLow: 660, secondsHigh: 855 });
  assert.ok(!out.rows.some(r => r.model.startsWith('All ')));
  assert.deepEqual(out.tables[next].map(t => t.rows.length), [5, 1, 9]);
  assert.deepEqual(out.tables[next].map(t => t.rows[0].values[0]), [9, 12, 11]);
  assert.deepEqual(out.tables[next][2].rows[0].values.slice(3), [2.4, 2.1, 2.8, 3.5, 3.1, 4.05, 12.5, 11, 14.25]);
});

test('Next.js stops on a changed date, scope, roster, count, version, interval or unit', () => {
  for (const term of ['December 22', '16.5.1 and 16.5.3', 'all listed models', 'passing and failing', '8 models',
    'all stable releases', 'All 9 models', 'Claude Opus 5.6', 'Claude Code', 'canary.28', '11% (8%–15%)',
    '2.4M', '$3.10', '14.25 min', '12% (10%–14%)', '9% (4%–12%)', 'one attempt', 'cached input']) {
    assert.throws(() => fullAppSnapshot(markdown.replace(term, 'changed')), /Next\.js/, term);
  }
  assert.throws(() => fullAppSnapshot(markdown + '\n## Models on Next.js 17\n'));
  assert.throws(() => fullAppSnapshot(markdown.replace('10%–14%', '13%–14%')));
});

const script = 'assets/data.10d31416e91f991d.js';
const html = [
  '<p>SLE v1.0 · 9 models · Updated 22 December 2026</p>',
  '<button data-lb-sort="cost"><span>Total cost</span></button>',
  '<button data-lb-sort="time"><span>Total time</span></button>',
  '<button data-lb-sort="tokens">Total tokens<span></span></button>',
  '<script src="' + script + '"></script>',
].join('\n');

test('SLE admits only the reviewed relative data asset and the corresponding units', () => {
  assert.equal(sleAsset(html), 'https://sciences-last-exam.org/' + script);
  const update = 'assets/data.fa2bf1c01711d56b.js';
  assert.equal(sleAsset(html.replace(script, update)), 'https://sciences-last-exam.org/' + update);
  for (const path of ['', 'https://example.org/' + script, '/' + script, '../' + script, script + '?x', script + '#x',
    script.replace('10d3', '10d4')]) assert.throws(() => sleAsset(html.replace(script, path)));
  for (const text of ['9 models', '22 December', 'Total time', 'Total cost', 'Total tokens'])
    assert.throws(() => sleAsset(html.replace(text, 'changed')));
  assert.throws(() => sleAsset(html + html));
});

function fixture() {
  const models = [
    ['gpt', 'GPT-6.1 Sol', 'Codex', 'high'], ['claude', 'Claude Opus 5', 'Claude Code', 'high'],
    ['gemini', 'Gemini 4 Argon', 'Codex', 'default'], ['deepseek', 'DeepSeek V4.1 Flash', 'Claude Code', 'high'],
    ['qwen', 'Qwen3.8 Max', 'Claude Code', 'default'], ['glm', 'GLM-5.3 Flash', 'Claude Code', 'high'],
    ['kimi', 'Kimi K3.1 Pro', 'Claude Code', 'high'], ['minimax', 'MiniMax-M3', 'Claude Code', 'high'],
    ['mimo', 'MiMo-V2.6-Pro', 'Claude Code', 'high'],
  ].map(([id, name, harness, setting]) => ({ id, name, harness, setting }));
  const capabilities = [
    ['all', 'All', 'Composite score', '0–100'], ['hd', 'Hypothesis Discovery', 'Inspire rate', '%', 'DiscoveryRSI'],
    ['pp', 'Protocol Planning', 'Mean score', '0–100'], ['sc', 'Scientific Computing', 'Pass rate', '%'],
    ['so', 'Scientific Software Operation', 'Pass rate', '%'], ['eo', 'Experiment Observation', 'Pass rate', '%'],
    ['e2e', 'End-to-end research', 'Score', '0–100'],
  ].map(([id, name, metric, unit, harness]) => ({ id, name, metric, unit, harness }));
  const results = Object.fromEntries(capabilities.map(({ id: key }) => [key, Object.fromEntries(models.map(({ id }) => {
    const all = key === 'all';
    const absent = key === 'hd' || (key === 'e2e' && id === 'qwen');
    const score = all ? 50 : key === 'e2e' ? 0 : 60;
    const cost = absent ? null : all ? 4 : 1;
    const time = absent ? null : all ? 40 : 10;
    return [id, { score, scoreLabel: String(score), cost, time, costLabel: '$' + cost + '.00', timeLabel: String(time),
      tokens: absent ? null : all ? 22.5 : 5 }];
  }))]));
  return { models, capabilities, results, version: '1.0', updated: '2026-12-22',
    capabilityExtras: [{ id: 'wl', disabled: true }],
    aggregation: { members: ['pp', 'eo', 'sc', 'so', 'hd', 'e2e'], weights: Array(6).fill(1 / 6),
      cost_time: 'Total cost and agent time summed across tasks for Protocol Planning (40), Scientific Computing (23), Scientific Software Operation (14) and Experiment Observation (30).' },
  };
}
const wrap = (leaderboard: unknown) => 'window.SLE = ' + JSON.stringify({ leaderboard }) + ';';

function revisedFixture() {
  const d = fixture();
  d.updated = '2026-12-23';
  d.capabilityExtras = [];
  d.capabilities.push({ id: 'wl', name: 'Wet-lab Execution', metric: 'Question pass rate', unit: '%', harness: '' },
    d.capabilities[1]);
  d.capabilities[1] = { ...d.capabilities[1], id: 'hd-v1', name: 'Hypothesis Discovery (v1.0)' };
  d.aggregation.members[4] = 'hd-v1';
  const usage = { estimated: true, cost: 1, time: 10, tokens: 5, costLabel: '$1.00', timeLabel: '10' };
  const hd = Object.fromEntries(d.models.map(({ id, name }) => [id, id === 'minimax'
    ? { name: 'MiniMax', status: 'Paused', score: null, scoreLabel: '—', cost: null, time: null }
    : { ...usage, name: id === 'gpt' ? 'GPT-6.2 Sol' : name, positives: 1, versions: 4,
        score: 25, scoreLabel: '25', preliminary: id === 'claude' }]));
  const wl = Object.fromEntries(d.models.map(({ id, name }) => [id, {
    ...usage, name: id === 'minimax' ? 'MiniMax M4' : name, passed: 0, unitsPassed: 1, unitsCounted: 5,
    unitScore: 20, score: 0, scoreLabel: '0', provisional: id === 'minimax',
  }]));
  return { ...d, results: { 'hd-v1': d.results.hd, ...d.results, hd, wl } };
}

test('SLE uses hd-v1 in the composite and resolves the separate participants by their published names', () => {
  const out = sleSnapshot(wrap(revisedFixture()), name => name === 'GPT-6.2 Sol' ? 'gpt-6-2-sol' : undefined);
  const original = sleSnapshot(wrap(fixture()));
  assert.deepEqual(out.rows, original.rows);
  assert.deepEqual(out.tables[sle].slice(0, 6), original.tables[sle]);
  const [hd, wl] = out.tables[sle].slice(6);
  assert.deepEqual([hd.key, hd.rows.length, wl.key, wl.rows.length], ['sle-hd-2026-12-23', 8, 'sle-wl-2026-12-23', 9]);
  assert.deepEqual(hd.rows[0], { label: 'GPT-6.2 Sol', model: 'gpt-6-2-sol', values: [25, 1, 4, 1, 10, 5] });
  assert.equal(hd.rows[1].setting, 'Preliminary');
  assert.ok(!hd.rows.some(r => r.label.startsWith('MiniMax')));
  assert.deepEqual(wl.rows.find(r => r.label === 'MiniMax M4'), {
    label: 'MiniMax M4', setting: 'Provisional', values: [0, 0, 20, 1, 5, 1, 10, 5],
  });
});

test('SLE refuses missing participants, invented paused scores and changed supplementary denominators', () => {
  const changes: ((d: ReturnType<typeof revisedFixture>) => void)[] = [
    d => d.aggregation.members[4] = 'hd', d => Reflect.deleteProperty(d.results, 'hd-v1'), d => delete d.results.wl.gpt,
    d => { d.results.hd.other = d.results.hd.gpt; delete d.results.hd.gpt; },
    d => d.results.hd.minimax.score = 0, d => d.results.hd.minimax.time = 8,
    d => Object.assign(d.results.hd.gpt, { versions: 5 }), d => Object.assign(d.results.hd.gpt, { estimated: false }),
    d => d.results.wl.gpt.unitsCounted++, d => d.results.wl.gpt.passed++, d => Object.assign(d.results.wl.gpt, { tokens: null }),
    d => d.results.wl.gpt.name = d.results.wl.claude.name,
  ];
  for (const change of changes) {
    const data = revisedFixture();
    change(data);
    assert.throws(() => sleSnapshot(wrap(data)), /SLE/, String(change));
  }
});

test('SLE counts the E2E zero in the mean, excludes its resources and preserves fractional token totals', () => {
  const out = sleSnapshot(wrap(fixture()));
  assert.equal(out.rows.length, 9);
  const [r] = out.rows;
  assert.deepEqual([r.model, r.score, r.setting], ['GPT-6.1 Sol', 50, 'high · Dec 22 revision']);
  assert.equal(r.harness, 'Codex; DiscoveryRSI for Hypothesis Discovery');
  assert.ok(out.rows.every(row => row.cost === undefined && row.tokens === undefined && row.date === undefined));
  assert.deepEqual(r.metrics, { hd: 60, pp: 60, sc: 60, so: 60, eo: 60, e2e: 0, totalCost107: 4, totalTime107: 40, totalTokens: 22.5 });
  assert.deepEqual(out.tables[sle].map(t => t.rows.length), [9, 9, 9, 9, 9, 8]);
  assert.ok(!out.tables[sle].at(-1)!.rows.some(row => row.label === 'Qwen3.8 Max'));
  const missing = fixture();
  missing.results.pp.gpt.tokens = null;
  assert.deepEqual(sleSnapshot(wrap(missing)).tables[sle][1].rows[0].values, [1, 10, null]);
  const [table] = out.tables[sle];
  assert.equal(table.rows.length, 9);
  assert.deepEqual(table.rows[0].values, [50, 60, 60, 60, 60, 60, 0, 4, 40, 22.5]);
});

test('SLE refuses extra scripts, duplicate keys, changed identities, incomplete results and faulty sums', () => {
  const source = wrap(fixture());
  assert.throws(() => sleSnapshot(source + 'alert(1)'));
  assert.throws(() => sleSnapshot(source.replace('{"leaderboard":', '{"leaderboard":{},"leaderboard":')));
  const changes: ((d: ReturnType<typeof fixture>) => void)[] = [
    d => d.updated = '2026-12-23', d => d.version = '1.1', d => d.models.pop(), d => d.models[1].id = 'gpt',
    d => d.models[0].setting = 'low', d => d.capabilities[1].harness = 'other', d => d.capabilityExtras[0].disabled = false,
    d => d.aggregation.weights[0] = 0, d => d.aggregation.members.pop(), d => d.aggregation.cost_time = 'Averages',
    d => delete d.results.pp.gpt, d => d.results.sc.gpt.score = -3, d => d.results.hd.gpt.scoreLabel = '59',
    d => d.results.all.gpt.tokens = null, d => d.results.pp.gpt.tokens = -1, d => d.results.e2e.gpt.score = 1,
    d => Object.assign(d.results.all.gpt, { score: 60, scoreLabel: '60' }),
    d => Object.assign(d.results.all.gpt, { cost: 5, costLabel: '$5.00' }),
    d => Object.assign(d.results.all.gpt, { time: 50, timeLabel: '50' }),
  ];
  for (const change of changes) {
    const data = fixture();
    change(data);
    assert.throws(() => sleSnapshot(wrap(data)), /SLE/, String(change));
  }
});
