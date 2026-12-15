import assert from 'node:assert/strict';
import { test } from 'node:test';
import board from '../../leaderboards/swe-smith.ts';

function step(name: string, model: string, left: string, right: string, scores: string) {
  return `### Step ${name}
| Agent | Model | Metric | Number of Runs | Dataset Size | ${left} Performance | ${right} Performance |
|-------|-------|--------|----------------|--------------|--------------------|---------------------|
| mini-swe-agent | ${model} | Resolved Rate (%) | N/A | 100 tasks | ${scores} |`;
}

test('SWE-smith keeps both platform comparisons and both reported zeros', async (t) => {
  const text = [
    '## Comparison with Original Benchmark (Parity)',
    step('1: Original SWE-smith ↔ Terminal-Bench Adapter', 'claude-sonnet-4-20250514', 'Original Benchmark', 'TB Adapter', '37 | 38'),
    step('2: Terminal-Bench Adapter ↔ Harbor Adapter', 'claude-3-haiku-20240307', 'TB Adapter', 'Harbor Adapter', '0 | 0'),
    '## Notes & Caveats',
  ].join('\n\n');
  let page = text;
  t.mock.method(globalThis, 'fetch', async () => new Response(page));
  const rows = await board.fetch();
  assert.deepEqual(rows.map(r => [r.model, r.setting, r.score]), [
    ['claude-sonnet-4-20250514', 'Original SWE-smith', 37],
    ['claude-sonnet-4-20250514', 'Terminal-Bench adapter', 38],
    ['claude-3-haiku-20240307', 'Terminal-Bench adapter', 0],
    ['claude-3-haiku-20240307', 'Harbor adapter', 0],
  ]);
  assert.ok(rows.every(r => r.harness === 'mini-swe-agent' && r.date == null && r.trials == null));
  for (page of [
    text.replace('100 tasks', '50 tasks'),
    text.replace('0 | 0', '0 | '),
    text.replace('37 | 38', '37 | 108'),
    text.replace('claude-3-haiku', 'claude-3-opus'),
    text.replace('TB Adapter Performance', 'SWE-bench Verified'),
    text.replace('### Step 2:', '### Step 3:'),
  ]) await assert.rejects(board.fetch(), /SWE-smith/);
});
