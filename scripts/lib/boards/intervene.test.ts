import assert from 'node:assert/strict';
import { test } from 'node:test';
import board, { parseIntervene } from '../../leaderboards/intervene.ts';

const table = (id: string, rows: string[]) =>
  '<figure id="' + id + '"><table>' + rows.map(row => '<tr><td>' + row.split('|').join('</td><td>') + '</td></tr>').join('') + '</table></figure>';
const models = Array.from({ length: 13 }, (_, i) => 'Model ' + i);
const groups = ['','','', ...Array(4).fill('U1 Recognition'), ...Array(3).fill('U2 Attribution'), ...Array(4).fill('U3 Planning'), 'Track 1', 'Track 1'];
const scores = '82.4|67.0|71.2|89.3|97.8|47.2|78.9|77.6|79.3|45.9|73.6|54.7|80.6';
const results = table('S4.T2', [
  groups.join('|'),
  'Model|Tokens|Cost ($)|None|Group|Exact|F1|Change|Exact|F1|Prec.|Rec.|Exact|F1|Exact|F1',
  'Random|–|–|' + scores,
  ...models.map((name, i) => name + ' [ 3 ]|4,387|' + (i < 9 ? '38.35' : '–') + '|' + scores),
]);
const settings = table('A7.T9', [
  'Model|Access|Reasoning|T / top- p / top- k|Max tokens',
  ...models.map((name, i) => name + (i < 9 ? '|API|high effort|default' : '|local|on|0.6 / 0.95 / 20') + '|32k'),
]);
const intervals = table('A11.T18', [
  'Model|Track 1 Exact|Track 1 F1',
  ...models.map(name => name + '|54.7 [52.5, 57.0]|80.6 [79.5, 81.7]'),
  'Editor|Track 2 Edit|Track 2 Success',
  ...Array.from({ length: 9 }, (_, i) => 'Editor ' + i + '|92.9 [92.2, 93.5]|67.7 [65.5, 69.9]'),
]);
const article = results + settings + intervals;

test('INTERVENE keeps Track 1 Exact, task scores, token means and full-run charges separate', () => {
  const rows = parseIntervene(article);
  assert.deepEqual(rows.map(r => r.model), models);
  assert.deepEqual(rows[0], {
    model: 'Model 0', score: 54.7, low: 52.5, high: 57, tokens: 4387, cost: 38.35,
    setting: 'API · high effort · default sampling · 32k output cap',
    metrics: { track1F1: 80.6, u1Exact: 71.2, u1F1: 89.3, u2Exact: 47.2, u2F1: 78.9, u3Exact: 45.9,
      u3F1: 73.6, u1None: 82.4, u1Group: 67, u2Change: 97.8, u3Precision: 77.6, u3Recall: 79.3, track1F1Low: 79.5, track1F1High: 81.7 },
  });
  assert.equal(board.costPer, 'run');
  assert.equal(rows.filter(r => r.cost !== undefined).length, 9);
  assert.equal(rows[9].setting, 'local vLLM · template reasoning on · T / top-p / top-k 0.6 / 0.95 / 20 · 32k output cap');
  assert.ok(rows.slice(9).every(r => !('cost' in r)));
});

test('INTERVENE rejects shifted tables, mixed tracks and mismatched confidence intervals', () => {
  assert.throws(() => parseIntervene(article + results), /repeated/);
  assert.throws(() => parseIntervene(article.replace(/<tr><td>Model 0 \[ 3 \].*?<\/tr>/, '')), /layout/);
  assert.throws(() => parseIntervene(results + settings.replace('Model 0', 'Model 1') + intervals), /mismatched/);
  assert.throws(() => parseIntervene(article.replaceAll('Model 0', 'Model 1')), /duplicate/);
  for (const [from, to] of [
    ['U1 Recognition', 'U2 Attribution'], ['Prec.', 'Rec.'], ['Random', 'Human'], ['Track 1 Exact', 'Track 1 F1'],
    ['Track 2 Edit', 'Track 1 Exact'], ['54.7 [', '54.8 ['], ['79.5, 81.7', '79.5, 80.0'], ['52.5, 57.0', '55.0, 57.0'],
  ]) assert.throws(() => parseIntervene(article.replace(from, to)), from);
});

test('INTERVENE rejects missing API charges, invented local costs and malformed settings or values', () => {
  for (const [from, to] of [
    ['38.35', '–'], ['4,387</td><td>–', '4,387</td><td>0.00'], ['4,387', '4,38'], ['4,387', '0'],
    ['API', 'unknown'], ['high effort', 'off'], ['default', 'missing'], ['32k', '16k'],
  ]) assert.throws(() => parseIntervene(article.replace(from, to)), from);
  for (const invalid of ['', '101.0', 'NaN']) assert.throws(() => parseIntervene(article.replaceAll('67.0', invalid)), /percentage/);
});
