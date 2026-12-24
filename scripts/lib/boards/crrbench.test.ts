import test from 'node:test';
import assert from 'node:assert/strict';
import board, { crrBenchRows } from '../../leaderboards/crrbench.ts';
import { scoreValues } from '../score-precision.ts';

// Li et al., Table VIII. Risk P/R/F1, no-risk P/R/F1, accuracy.
const grid = [
  ['', 'Risk', 'No risk', ''],
  ['Model', 'P', 'R', 'F1', 'P', 'R', 'F1', 'Acc.'],
  ['Kimi-K3', '43.49', '91.71', '59.00', '99.23', '89.92', '94.34', '90.06'],
  ['Qwen3.8-Flash', '41.65', '91.20', '57.18', '99.17', '89.19', '93.92', '89.35'],
  ['Qwen3.8-Max', '40.16', '88.45', '55.24', '98.91', '88.85', '93.61', '88.82'],
  ['Qwen3.7-Max', '40.22', '87.49', '55.10', '98.82', '88.99', '93.65', '88.88'],
  ['Qwen3.8-27B', '42.45', '77.16', '54.77', '97.92', '91.15', '94.41', '90.06'],
  ['GLM-5.2', '36.71', '83.72', '51.04', '98.46', '87.79', '92.81', '87.47'],
  ['DeepSeek-V4-Pro', '26.13', '89.47', '40.45', '98.88', '78.60', '87.58', '79.44'],
  ['MiniMax-M2.5', '28.62', '66.58', '40.03', '96.81', '85.95', '91.06', '84.44'],
];

function fixture(rows: string[][]) {
  const table = rows.map(row => '<tr>' + row.map(x => '<td>' + x + '</td>').join('') + '</tr>').join('');
  return '<figure id="S4.T8"><figcaption>Overall performance of the eight models (%).</figcaption><table>' +
    table + '</table></figure>';
}

test('CRRBench reads all eight pooled risk F1 values, keeping the rule wording comparison separate', () => {
  const rows = crrBenchRows(fixture(grid) + fixture(grid).replace('S4.T8', 'S4.T9').replace('59.00', '49.62'));
  assert.equal(board.static, 'paper');
  assert.equal(board.feed, 'https://arxiv.org/html/2612.38322v1');
  assert.equal(board.aliasesOnly, true);
  assert.equal(rows.length, 8);
  assert.deepEqual(rows.map(r => board.aliases![r.model]),
    ['kimi-k3', 'qwen3-8-flash', 'qwen-3-8-max', 'qwen3-7-max', 'qwen-3-8-27b', 'glm-5-2', 'deepseek-v4-pro', 'minimax-m2-5']);
  for (const [i, r] of rows.entries()) {
    const [name, ...fields] = grid[i + 2];
    assert.equal(r.model, name);
    assert.equal(r.link, board.feed + '#S4.T8');
    assert.equal(r.date, undefined);
    assert.equal(r.trials, undefined);
    const { score, metrics } = scoreValues(r, true);
    assert.deepEqual([metrics.precision, metrics.recall, score, metrics.noRiskPrecision,
      metrics.noRiskRecall, metrics.noRiskF1, metrics.accuracy], fields.map(Number));
    assert.deepEqual(Object.keys(metrics), Object.keys(board.stats!));
  }
  assert.equal(rows[0].score, 59);
  assert.equal(rows[0].setting, 'Refined rules · low reasoning effort, temperature 1');
  assert.equal(rows[7].setting, 'Refined rules · thinking enabled');
  assert.equal(rows.filter(r => r.setting === 'Refined rules · default settings').length, 6);
});

test('CRRBench rejects a changed scope, units, labels, columns or invalid percentages', () => {
  const html = fixture(grid);
  const bad = [html + html, html.replace('S4.T8', 'S4.T9'), html.replace('Overall', 'Subset'),
    html.replace('(%)', '(points)'), html.replace('No risk', 'Risk'), html.replace('Acc.', 'F1'),
    html.replace('Kimi-K3', 'Qwen3.8-Flash'), fixture(grid.slice(0, -1)), html.replace('<td>59.00</td>', ''),
    ...['', 'NaN', '59%', '100.01', '-1.00', '1e3', '59.0'].map(v => html.replace('59.00', v))];
  for (const source of bad) assert.throws(() => crrBenchRows(source), /Review CRRBench/);
});

test('CRRBench rejects article changes even when the table still parses', async t => {
  const changed = fixture(grid).replace('59.00', '59.01');
  assert.equal(crrBenchRows(changed)[0].score, 59.01);
  const calls: string[] = [];
  t.mock.method(globalThis, 'fetch', async (url: string) => {
    calls.push(url);
    return new Response('<article>' + changed + '</article>');
  });
  await assert.rejects(board.fetch(), /changed arXiv article/);
  assert.deepEqual(calls, [board.feed]);
});
