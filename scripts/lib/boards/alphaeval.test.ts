import { test } from 'node:test';
import assert from 'node:assert/strict';
import board, { alphaEvalRows } from '../../leaderboards/alphaeval.ts';
import { fixedSource } from '../../../src/lib/fixed-sources.ts';

// AlphaEval v1, Tables 3 and 4, https://arxiv.org/html/2604.12162v1#S5.T3.
// Compact paper cells, with the four row spans preserved.
const groups = [
  ['Claude Code', [
    'Claude Opus 4.6|35.91|70.35|83.35|70.95|50.06|75.82|64.41|110–165',
    'Gemini 3 Pro|26.73|54.68|65.39|59.47|39.88|58.55|50.78|89–133',
    'GPT-5.2|26.55|38.64|40.22|55.08|27.94|48.36|39.47|70–106',
    'Kimi K2.5|20.18|47.80|35.04|56.77|44.44|59.18|43.90|78–116',
    'GLM-5|31.91|51.18|66.43|52.46|38.88|51.36|48.70|82–122',
    'MiniMax M2.5|26.00|52.55|39.39|42.03|34.62|50.73|40.89|70–105',
  ]],
  ['Codex', [
    'GPT-5.2|27.36|62.80|52.35|50.56|32.19|60.27|47.59|84–126',
    'GLM-5|24.36|57.85|56.74|53.58|46.69|59.91|49.85|85–128',
    'Claude Opus 4.6|32.18|45.99|79.00|54.74|36.81|72.00|53.45|86–129',
    'Kimi K2.5|35.36|47.27|30.91|52.52|38.75|53.73|43.09|73–109',
  ]],
  ['GitHub Copilot', [
    'GPT-5.2|32.00|63.39|74.04|61.07|30.69|68.27|54.91|97–145',
    'Gemini 3 Pro|28.27|59.31|65.35|50.46|30.69|65.45|49.92|86–128',
    'Claude Opus 4.6|34.18|62.12|88.09|63.07|44.06|76.36|61.31|102–153',
  ]],
  ['Cursor', ['Claude Opus 4.6|38.91|67.10|88.09|64.77|44.06|68.18|61.85|104–156']],
] as const;
const row = (values: string, first = '') =>
  '<tr>' + first + values.split('|').map(v => '<td>' + v + '</td>').join('') + '</tr>';
const page = '<figure id="S5.T3"><figcaption>Average scores (0–100) on AlphaEval across six O*NET domains.</figcaption><table>' +
  row('Agent Product|Model|HR|F&I|P&O|SE|H&LS|TR|Avg.|Value (USD K)') + row('||(11)|(22)|(23)|(11)|(16)|(11)||') +
  groups.map(([agent, list]) => list.map((r, i) => row(r, i ? '' : '<td rowspan="' + list.length + '">' + agent + '</td>')).join('')).join('') +
  '</table></figure><figure id="S5.T4"><figcaption>Repeated evaluation results for Claude Code + Opus 4.6 (3 runs).</figcaption><table>' +
  row('Domain|Mean|Std|95% CI') + row('Human Resources|35.91|2.14|[33.77, 38.05]') +
  row('Finance & Investment|70.35|1.87|[68.48, 72.22]') + row('Procurement & Ops.|83.35|4.72|[78.63, 88.07]') +
  row('Software Engineering|70.95|3.21|[67.74, 74.16]') + row('Healthcare & Life Sci.|50.06|2.93|[47.13, 52.99]') +
  row('Technology Research|75.82|3.56|[72.26, 79.38]') + row('Overall|64.41|1.83|[62.58, 66.24]') + '</table></figure>';

test('AlphaEval keeps the paper configurations, value bounds and repeated estimates separate', () => {
  assert.equal(board.feed, 'https://arxiv.org/html/2604.12162v1');
  assert.equal(fixedSource(board.benchmark, board), 'paper');
  const rows = alphaEvalRows(page);
  assert.equal(rows.length, 14);
  assert.equal(rows.reduce((n, r) => n + Object.keys(r.metrics!).length, 0), 131);
  assert.equal(rows.filter(r => r.harness === 'Codex CLI').length, 4);
  assert.equal(rows.filter(r => r.model === 'Gemini 3 Pro [snapshot unspecified]').length, 2);
  const repeated = rows.filter(r => r.trials || r.low || r.high);
  assert.equal(repeated.length, 1);
  const [r] = repeated;
  assert.deepEqual([r.model, r.harness, r.trials, r.low, r.score, r.high, r.metrics!.overallStd],
    ['Claude Opus 4.6', 'Claude Code', 3, 62.58, 64.41, 66.24, 1.83]);
  assert.deepEqual([r.metrics!.replacementValueLow, r.metrics!.replacementValueHigh], [110, 165]);
  assert.equal(Object.keys(board.stats).length, 21);
});

test('AlphaEval rejects changes to the published scaffold, denominator, interval or value', () => {
  for (const changed of [page + page, page.replace('Codex', 'Other'), page.replace('(22)', '(23)'),
    page.replace('3 runs', '4 runs'), page.replace('62.58', '62.59'), page.replace('110–165', '110–166')])
    assert.throws(() => alphaEvalRows(changed), /AlphaEval|revised source table/);
});
