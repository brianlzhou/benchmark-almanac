import test from 'node:test';
import assert from 'node:assert/strict';
import { healthRows } from './gemini4-health.ts';

const source = [
  'Static Understanding (Score) Localization (Score) Dynamic Interactions (Score) High-Risk Scenarios (Pass rate)',
  'Health Evaluation Gemini 4 Gemini 3.8 Gemini 3.1 Gemini 3.0',
  'Argon Flash Pro Pro',
  'Static text, document, and image 72.7 68.3 60.0 57.4',
  'understanding',
  'Language and locale-specific, with Search 61.4 53.9 46.5 44.0',
  'Dynamic conversation - hidden health 56.0 44.6 32.9 28.5',
  'scenario',
  'High-risk health scenarios 98.9 99.4 98.5 98.7',
  'HealthBench Hard 45.4 38.2 31.8 28.6',
  'Table 5.1: Health evaluation results',
].join('\n');

test('Gemini health table keeps the four columns and Search setting separate', () => {
  assert.deepEqual(
    healthRows(source, 'static').map((r) => r.score),
    [72.7, 68.3, 60, 57.4],
  );
  assert.deepEqual(healthRows(source, 'local')[2], {
    model: 'Gemini 3.1 Pro',
    score: 46.5,
    setting: 'With Search',
  });
  assert.deepEqual(healthRows(source, 'dynamic')[3], { model: 'Gemini 3.0 Pro', score: 28.5 });
  assert.deepEqual(
    healthRows(source, 'highRisk').map((r) => r.score),
    [98.9, 99.4, 98.5, 98.7],
  );
});
test('Gemini health reader rejects mismatched units, shifts and repeated tables', () => {
  for (const [a, b] of [
    ['3.8', '3.7'],
    ['72.7', ''],
    ['57.4', '57.4 0.0'],
    ['Pass rate', 'Score'],
    ['(Score)', '(%)'],
    ['98.9', '101.0'],
    ['68.3', '68.3%'],
    ['HealthBench Hard', 'HealthBench Pro'],
    ['Table 5.1', 'Table 5.2'],
  ]) {
    assert.throws(() => healthRows(source.replace(a, b), 'local'));
  }
  assert.throws(() => healthRows(source + source, 'static'));
});
