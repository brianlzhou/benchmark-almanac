import test from 'node:test';
import assert from 'node:assert/strict';
import board, { emulatedResults, emulatedTasks, type EmulatedFeed } from '../../leaderboards/emulated-autoresearch-bench-v1-1.ts';

const models = [
  'claude-fable-5-2', 'claude-opus-5-5', 'gemini-4-carbon-high', 'gemini-4-neon-xhigh',
  'gpt-6.2-astra', 'gpt-6.2-sol', 'inkling-small-1102-rc17', 'moonshotai/Kimi-K3.1-Pro',
];
const circuit = 'circuit-tracer-speedup';
const dbscan = 'dbscan-speedup';
const lower = 'hutter-prize-compression';
const higher = 'craftax';
const tracer = { gpu_t48_seconds: 1, gpu_t48_ct_seconds: 2, cpu_t8_seconds: 1, cpu_t8_ct_seconds: 2 };
const axes: Record<string, number> = {};
for (const chip of ['cpu', 'cuda'])
  for (const family of ['blobs', 'dense_blobs', 'uniform', 'worst_case'])
    for (const size of ['1k', '3k', '10k', '30k', '100k', '300k', '1m', '3m', '10m'])
      for (const unit of ['seconds', 'peak_gb']) axes[[chip, family, size, unit].join('_')] = 1;

function sample(): EmulatedFeed {
  const envs: EmulatedFeed['envs'] = {};
  for (const task of Object.keys(emulatedTasks)) {
    const inverse = [circuit, lower, 'ca1-realtime-position-decoding', 'glass-melt-structure', 'terrain-generation'].includes(task);
    const scores = task === circuit ? tracer : task === dbscan ? axes : undefined;
    const score = scores ? null : 1;
    envs[task] = {
      env: task, direction: inverse ? 'lower' : 'higher', budgetHours: 12,
      runs: Array.from({ length: 16 }, (_, i) => ({
        task, run_id: task + i, model: models[Math.floor(i / 2)]!, effort: 'high',
        status: 'completed', budgetHours: 12, score, startedAt: '2026-12-01T00:00:00Z',
        steps: 100, costUsd: 1, outputTokens: 500,
        curve: [{ at: '2026-12-01T02:00:00Z', valid: 1, status: 'scored', public: score, private: score,
          ...(scores && { metrics: { ...scores } }) }],
      })),
    };
  }
  return { envs };
}
const fable = (data: EmulatedFeed) => emulatedResults(data).find((r) => r.model === 'Claude Fable 5.2' && r.setting === 'high')!;
const near = (x: number, y: number) => assert.ok(Math.abs(x - y) < 1e-10, x + ' != ' + y);

test('Emulated keeps the model, effort and harness together for all 22 tasks', () => {
  const data = sample();
  const rows = emulatedResults(data);
  assert.equal(rows.length, 8);
  assert.deepEqual(new Set(rows.map((r) => r.harness)), new Set(['Claude Code', 'Codex', 'Antigravity', 'Kimi Code CLI']));
  assert.ok(rows.every((r) => r.score === 1 && r.trials === 44 && r.metrics?.tasks === 22));
  assert.equal(board.harnesses, 'system');
  assert.equal(board.feed, 'https://www.autoresearch-bench.com/api/fleet/v1.2');
  const runs = data.envs[higher]!.runs;
  runs.push({ ...runs[0]!, run_id: 'extra', requestedModel: 'gpt-6.2-astra', effort: 'max', status: 'stopped' });
  const extra = emulatedResults(data).find((r) => r.setting === 'max')!;
  assert.equal(extra.harness, 'Codex');
  assert.equal(extra.model, 'GPT-6.2 Astra');
  assert.equal(extra.trials, 1);
  assert.equal(extra.metrics?.tasks, 1);
});

test('The selected result differs from the time curve. All valid submissions set the reference.', () => {
  const d = sample();
  const run = d.envs[higher]!.runs[0]!;
  run.curve.push({ ...run.curve[0]!, private: 2, public: 10, at: '2026-12-01T04:00:00Z' });
  run.curve.push({ ...run.curve[0]!, private: 100, valid: 0, status: 'invalid' });
  const m = fable(d).metrics!;
  near(m[higher]!, 0.5);
  near(m.bestAt1h!, 0);
  near(m.bestAt3h!, 21.5 / 22);
  near(m.bestAt6h!, 21.75 / 22);
  const inverse = d.envs[lower]!.runs[0]!;
  inverse.score = 2;
  inverse.curve[0]!.private = 2;
  near(fable(d).metrics![lower]!, 0.75);
  run.score = -2;
  run.curve[0]!.private = -2;
  near(fable(d).metrics![higher]!, 0.25);
});

test('The last valid measurement supplies circuit speedup and DBSCAN keeps missing dimensions in its denominator', () => {
  const d = sample();
  const curve = d.envs[circuit]!.runs[0]!.curve;
  curve.push({ ...curve[0]!, metrics: { ...tracer, gpu_t48_seconds: 4 } });
  curve.push({ ...curve[0]!, valid: 0, status: 'invalid' });
  const metrics = d.envs[dbscan]!.runs[0]!.curve[0]!.metrics!;
  delete metrics.cpu_uniform_1k_seconds;
  metrics.cuda_uniform_1k_seconds = 2;
  const m = fable(d).metrics!;
  near(m[circuit]!, 0.75);
  near(m[dbscan]!, (1 + 142.5 / 144) / 2);
});

test('Usage gives tasks equal weight, keeps zeros and omits only missing prices and tokens', () => {
  const d = sample();
  const [a, b] = d.envs[higher]!.runs;
  a!.costUsd = null;
  b!.costUsd = 0;
  a!.outputTokens = b!.outputTokens = null;
  a!.steps = 200;
  const r = fable(d);
  near(r.cost!, 21 / 22);
  near(r.tokens!, 500);
  near(r.metrics!.steps!, 100 + 50 / 22);
  assert.equal(r.metrics!.costRuns, 43);
  assert.equal(r.metrics!.costTasks, 22);
  assert.equal(r.metrics!.tokenRuns, 42);
  assert.equal(r.metrics!.tokenTasks, 21);
});

test('Unpublished, preview and other-budget runs cannot move the reference', () => {
  const d = sample();
  const runs = d.envs[higher]!.runs;
  const probe = { ...runs[0]!, score: 99 };
  runs.push({ ...probe, preview: true }, { ...probe, qaClass: 'keep', published: false },
    { ...probe, qaClass: 'drop', published: true }, { ...probe, budgetHours: 4 });
  assert.equal(fable(d).score, 1);
  assert.equal(fable(d).trials, 44);
});

test('A partial feed, unknown setup or changed scoring schema stops the import', () => {
  for (const mutate of [
    (e: EmulatedFeed['envs']) => { delete e[higher]; },
    (e: EmulatedFeed['envs']) => { e[higher]!.runs.pop(); },
    (e: EmulatedFeed['envs']) => { e[higher]!.runs[0]!.curve = []; },
    (e: EmulatedFeed['envs']) => { e[higher]!.runs[0]!.score = 100; },
    (e: EmulatedFeed['envs']) => { e[higher]!.runs[0]!.requestedModel = 'new-agent'; },
    (e: EmulatedFeed['envs']) => { e[higher]!.runs.push(e[higher]!.runs[0]!); },
    (e: EmulatedFeed['envs']) => { e[higher]!.direction = 'lower'; },
    (e: EmulatedFeed['envs']) => { e[higher]!.runs[0]!.costUsd = NaN; },
    (e: EmulatedFeed['envs']) => { delete e[circuit]!.runs[0]!.curve[0]!.metrics!.cpu_t8_ct_seconds; },
    (e: EmulatedFeed['envs']) => { for (const r of e[dbscan]!.runs) delete r.curve[0]!.metrics!.cpu_uniform_1k_seconds; },
  ]) {
    const d = sample();
    mutate(d.envs);
    assert.throws(() => emulatedResults(d), /Emulated Autoresearch Bench/);
  }
});
