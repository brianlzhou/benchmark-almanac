import assert from 'node:assert/strict';
import test from 'node:test';
import { publicResults } from './blobfish-clb.ts';

function run(model: string, harness: string, passes: number, effort = 'xhigh') {
  return {
    model, harness, reasoning_effort: effort, counted_runs: 50, total_attempts: 50, excluded_errors: 0,
    tasks_covered: 50, passes, leaf_passes: passes, pass_rate: passes / 50, leaf_pass_rate: passes / 50,
    replay_mismatches: 0, replay_measured: 50,
  };
}

const manifest = {
  edition_id: 'blobfish-clb-harbor-v3.1.2', distribution: 'PUBLIC_50', world_version: '5.0.0',
  schema_version: '2.0.0', harbor_format: '1.0', tasks_count: 50, private_vault_tasks_count: 950,
  total_estate_tasks_count: 1000, total_rollouts_exported: 200, replay_verified: true, replay_mismatches: 0,
  harnesses: [
    run('grok-4.7', 'grok-4.7-xhigh', 42),
    run('gemini-4-neon-xhigh', 'gemini-4-neon-xhigh', 50),
    run('gpt-6.3-astra', 'gpt-6.3-astra-xhigh', 48),
    run('claude-opus-5-5', 'claude-opus-5.5-high', 45, 'high'),
  ],
};

const report = [
  '## 4. Results & failure audit (50 Public Tasks · World v5.0.0 · Grader v3.1.2)',
  'Harbor DatedWorld v5.0.0 (200 / 200 judged)',
  '| Model | Stage-1 Pass@1 | Strict Pass@1 | Mean Field | Pinpoint Grounding | Stage-2 Mean Rubric | Stage-2 Rubric Pass (>=80%) | Composite Score | Replay Mismatches |',
  '|---|---:|---:|---:|---:|---:|---:|---:|---:|',
  '| **GPT-6.3 Astra (XHigh)** | 96.0% | 90% | 99.3% | 100% | 78.6% | 66% | **91.0%** | 0 / 50 |',
  '| Gemini 4 Neon (XHigh) | 100% | 100% | 100% | 100% | 65.4% | 20% | 85.8% | 0 / 50 |',
  '| Claude Opus 5.5 (High) | 90% | 90% | 98.3% | 100% | 63.8% | 22% | 84.4% | 0 / 50 |',
  '| Grok 4.7 (XHigh) | 84% | 82% | 97.1% | 96% | 59.9% | 20% | 82% | 0 / 50 |',
  '185 Stage-1 passes. Composite = 0.45 × Field + 0.15 × Grounding + 0.40 × Rubric',
  '### Earlier results',
  '| Other table |',
].join('\n');

test('Public 50 joins the manifest by identity, separates the grades and keeps the reported composite', () => {
  const rows = publicResults(manifest, report.replaceAll('\n', '\r\n'));
  assert.deepEqual(rows.map(r => [r.model, r.setting, r.harness, r.score, r.trials]), [
    ['GPT-6.3 Astra', 'xhigh', 'Harbor', 96, 50], ['Gemini 4 Neon', 'xhigh', 'Harbor', 100, 50],
    ['Claude Opus 5.5', 'high', 'Harbor', 90, 50], ['Grok 4.7', 'xhigh', 'Harbor', 84, 50],
  ]);
  assert.deepEqual(rows[0].metrics, {
    strict: 90, fields: 99.3, grounding: 100, rubric: 78.6, threshold: 66, publishedComposite: 91,
    passes: 48, tasks: 50, replays: 50, mismatches: 0,
  });
  assert.equal(rows[1].metrics?.publishedComposite, 85.8);
});

test('the earlier release, missing participants and incomplete replays require review', () => {
  for (const change of [
    { distribution: 'PRIVATE' }, { world_version: '4.0.0' }, { edition_id: 'v2.8.2' }, { tasks_count: 100 },
    { replay_verified: false }, { total_rollouts_exported: 400 }, { harnesses: manifest.harnesses.slice(1) },
  ]) assert.throws(() => publicResults({ ...manifest, ...change }, report), /review/);
  for (const change of [
    { passes: 41 }, { pass_rate: 0.8 }, { leaf_passes: 41 }, { excluded_errors: 1 }, { reasoning_effort: 'low' },
    { replay_mismatches: 1 }, { replay_measured: 49 }, { tasks_covered: 49 }, { counted_runs: 49 },
    { total_attempts: 51 }, { model: 'gpt-6.3-astra' }, { harness: 'other' },
  ]) {
    const copy = structuredClone(manifest);
    Object.assign(copy.harnesses[0], change);
    assert.throws(() => publicResults(copy, report), /review/);
  }
});

test('edition, score, effort, column and denominator drift cannot change a published result', () => {
  for (const [before, after] of [
    ['v3.1.2', 'v3.2.0'], ['200 / 200', '199 / 200'], ['0.45 × Field', '0.5 × Field'],
    ['Stage-1 Pass@1', 'Strict Pass@1'], ['96.0%', '98.0%'], ['185 Stage-1', '186 Stage-1'], ['0 / 50', '0 / 48'],
    ['78.6%', '78.6'], ['78.6%', '100.1%'], ['66%', '65%'], ['66%', ''], ['(High)', '(Max)'],
    ['Grok 4.7', 'Gemini 4 Neon'], ['66%', '66% | 44%'], ['85.8%', 'NaN%'],
  ]) assert.throws(() => publicResults(manifest, report.replace(before, after)), /review/, before);
  assert.throws(() => publicResults(manifest, report + '\n' + report), /review/);
});
