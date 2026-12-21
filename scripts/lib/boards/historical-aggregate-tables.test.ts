import assert from 'node:assert/strict';
import test from 'node:test';
import { mmmRows } from '../../leaderboards/mmm-bench.ts';
import revenge, { revengeRows } from '../../leaderboards/revengebench.ts';

test('RevengeBench requests only the reviewed edition and rejects incomplete paper tables', () => {
  assert.equal(revenge.feed, 'https://arxiv.org/html/2606.26094v1');
  assert.equal(revenge.url, 'https://arxiv.org/abs/2606.26094v1');
  const truncated = '<figure id="S4.T3" class="ltx_table"><table><tr><td>Model</td></tr>' +
    '<tr><td>Probe (Active)</td></tr></table></figure>';
  assert.throws(() => revengeRows(truncated), /v1 table/);
  assert.throws(() => revengeRows(truncated + truncated), /v1 table/);
});

// Synthetic totals. Revenue rows deliberately appear in a different order from profit rows.
function grid(rows: string[][]) {
  return '<table>' + rows.map(r => '<tr><td>' + r.join('</td><td>') + '</td></tr>').join('') + '</table>';
}
const title = "Make Me a Million-Bench | Andon Labs Profit leaderboard Totals over the 77 hours across each model's five businesses.";
const totals = grid([
  ['', 'Model', 'Total profit', 'Number of sales', 'Total ad spend'],
  ['1', 'GPT-6.2 Astra', '-$21', '0', '$19'],
  ['2', 'Claude Fable 5.2', '-$1,023', '2', '$408'],
  ['3', 'Gemini 4 Neon', '-$1,031', '1', '$450'],
]);
const zero = '$0 (0)';
const revenue = grid([
  ['', 'Software', 'Goods', 'Marketplace', 'Services', 'Filings', 'Total'],
  ['Claude Fable 5.2', '$3.15 (1)', zero, zero, '$8.90 (1)', zero, '$12.05 (2)'],
  ['Gemini 4 Neon', zero, '$10 (1)', zero, zero, zero, '$10 (1)'],
  ['GPT-6.2 Astra', zero, zero, zero, zero, zero, zero],
  ['Total', '$3.15 (1)', '$10 (1)', zero, '$8.90 (1)', zero, '$22.05 (3)'],
]);
const page = title + totals + revenue;

test('MMM-Bench averages only profit and ad spend at the original whole-dollar precision', () => {
  const rows = mmmRows(page);
  assert.deepEqual(rows.map(r => r.score), [-4, -205, -206]);
  assert.deepEqual(rows[1], { model: 'Claude Fable 5.2', score: -205, trials: 5,
    metrics: { sales: 2, adSpend: 82, revenue: 12.05, totalProfit: -1023, totalAdSpend: 408 } });
  assert.deepEqual(rows[0].metrics, { sales: 0, adSpend: 4, revenue: 0, totalProfit: -21, totalAdSpend: 19 });
});

test('MMM-Bench rejects changed units, incomplete rosters, duplicate tables and inconsistent sales or revenue', () => {
  for (const changed of [
    title + totals, page + totals, page + revenue, page.replace('five businesses', 'six businesses'),
    page.replace('77 hours', '88 hours'), page.replace('Total ad spend', 'Average ad spend'),
    page.replace('Total profit', 'Average profit'), page.replace('-$21', ''), page.replace('$19', '-$19'),
    page.replace('GPT-6.2 Astra', 'Gemini 4 Neon'), page.replaceAll('Gemini 4 Neon', 'Gemini 4 Carbon'),
    page.replace('$12.05 (2)', '$12.05 (1)'), page.replace('$22.05 (3)', '$22.03 (3)'),
    page.replace('$3.15 (1)', '$3.16 (1)'), page.replace('<td>2</td><td>$408', '<td>3</td><td>$408'),
  ]) assert.throws(() => mmmRows(changed), /MMM-Bench|Profit leaderboard/);
});
