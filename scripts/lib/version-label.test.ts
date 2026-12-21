import test from 'node:test';
import assert from 'node:assert/strict';
import { versionLabel } from '../../src/lib/version-label.ts';

test('the benchmark name already identifies the edition', () => {
  for (const [name, v] of [
    ['SWE-bench Verified Bash Only', 'verified-bash-only'],
    ['SWE-bench Verified', 'verified'],
    ['AIME 2026', '2026'],
    ['Terminal-Bench 4.1', '4.1'],
    ['LiveCodeBench v6', '6'],
    ['LiveBench 1.0 (2025-10-25)', '1.0 2025-10-25'],
    ['Bench V1.1', '1.1'],
    ['τ-bench 2.0', 'v2.0'],
    ['METR Time Horizon 1.1', 'v1.1'],
    ['SQuAD v2', '2.0'],
    ['VIALS 2', '2.0.0'],
    ['HoneyBench v0.2 (task average)', '0.2 (task average)'],
  ]) assert.equal(versionLabel(name, v), '');
});

test('retain information that the title does not contain', () => {
  assert.equal(versionLabel('Bench'), '');
  assert.equal(versionLabel('AlphaBench', '1.0'), 'v1.0');
  assert.equal(versionLabel('10 tasks', '1'), 'v1');
  assert.equal(versionLabel('Test 1.1', '1'), 'v1');
  assert.equal(versionLabel('Bench 1.01', '1.1'), 'v1.1');
  assert.equal(versionLabel('Test 12.0', 'v2.0'), 'v2.0');
  assert.equal(versionLabel('Bench 1.1', '1.10'), 'v1.10');
  assert.equal(versionLabel('Data Quality', '2026-03'), '2026-03');
  assert.equal(versionLabel('Example', 'geometry-only'), 'geometry only');
  assert.equal(versionLabel('Verified benchmark', 'verified-bash-only'), 'verified bash only');
});
