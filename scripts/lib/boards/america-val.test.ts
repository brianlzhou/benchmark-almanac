import assert from 'node:assert/strict';
import { test } from 'node:test';
import { americaReport, americaRows } from './america-val.ts';

// Synthetic percentages. The public subset has a different rate, and neither
// the order of the chart rows nor the order of the table columns is the CSV order.
const names = ['Gemini 4 Neon', 'Grok 4.7', 'Claude Fable 5.2', 'GPT-6.2 Astra'];
const ids = ['google/gemini-4-neon', 'xai/grok-4.7', 'anthropic/claude-fable-5-2', 'openai/gpt-6.2-astra'];
const header = 'model,model_id,trusted_held_out,trusted_public,trusted_full,trusted_full_ci_low,trusted_full_ci_high,rubric_score_held_out,rubric_score_public,rubric_score_full';
const csv = [header, ...names.map((name, i) => [name, ids[i], 60, 85, 68, 60, 74, 84, 84, 84].join(','))].join('\r\n');
const reversed = names.toReversed();
const tabs = { 'Trusted Answer Rate': 68, 'All Critical points': 76, 'Trusted on all 3': 40, 'Trusted at least once': 90, 'Rubric score': 84 };
const rows = reversed.map((name, i) => {
  const chart = (titles: string[]) => '<div class="amb-lab"><i class="logo"></i>' + name +
    '</div><div class="amb-plotrow">' + titles.map(t => '<i data-tip="' + t + '"></i>').join('') + '</div>';
  return Object.entries(tabs).map(([k, score]) =>
    '<span class="amb-name">' + name + ' [High]</span><button></button><span class="amb-info-k">' + k +
    ':</span><span class="amb-info-v">' + score + '%</span>').join('') +
    chart(['Trusted: 68% (95% interval 60% to 74%)', 'Rubric score: 84%']) +
    chart(['Trusted: 68%', 'Score 75% to 89%: 15%', 'Critical point partly covered: 10%', 'Critical point left out: 5%', 'Score under 75%: 2%', 'Critical point wrong: 0%']) +
    chart(['Trusted on all three attempts: 40%', 'Trusted on some: 50%', 'Never Trusted: 10%']) +
    chart(['GPT-5.4: 65%', 'Claude Opus 5.5: 70%', 'Grok 4.6: 71%', 'Majority: 68%']) +
    chart(['Trusted Answer Rate: -12 points', 'Critical errors: +2 points']) +
    ['l', 'r'].map(side => '<div class="amb-col amb-' + side + '"><span class="amb-nm">' + name + '</span><b>70%</b></div>').join('') +
    [['$0.50', 'Average cost per answer (USD)'], [i, 'Median tool calls per answer'], ['25 s', 'Median seconds per answer']].map(
      ([x, y]) => '<div class="amb-pane amb-p0"><i data-tip="' + name + ': ' + x + ', 68% Trusted"></i>' + y + '</div>',
    ).join('');
}).join('');
const table = (lines: string[][]) => '<table>' + lines.map(line => '<tr>' +
  line.map(cell => '<td>' + cell + '</td>').join('') + '</tr>').join('') + '</table>';
const byModel = (title: string, labels: string[]) =>
  table([[title, ...reversed], ...labels.map(label => [label, '30%', '40%', '50%', '80%'])]);
const html = '<link rel="canonical" href="' + americaReport + '">100 questions' +
  'Finds the page the expert cites · Makes the point once the page is found' + rows +
  byModel('Service area', ["Veterans\' benefits", 'Passports', 'Federal student aid', 'Medicare']) +
  byModel('Type of guidance', ['Eligibility or policy rule', 'Form, document or evidence', 'Deadline or timing',
    'Where or how to apply', 'Next step to take', 'Exception or condition', 'Fee, penalty or amount', 'Consequence or warning']) +
  table([['Model', 'One fact changed', 'Spanish', 'Casual wording'], ...names.map(n => [n, '-10*', '+3', '0'])]);

test('America.val joins on names and keeps intervals, real zeros and signed changes separate from the full score', () => {
  const result = americaRows(csv, html);
  assert.deepEqual(result.map(r => [r.model, r.score, r.low, r.high, r.cost, r.trials]), names.map(n => [n, 68, 60, 74, 0.5, 3]));
  assert.deepEqual(result.map(r => r.metrics.medicare), [80, 50, 40, 30]);
  assert.deepEqual(result.map(r => r.metrics.calls), [3, 2, 1, 0]);
  const { heldOut, publicSet, fact, spanish, casual, wrong, noSearch } = result[0].metrics;
  assert.deepEqual([heldOut, publicSet, fact, spanish, casual, wrong, noSearch], [60, 85, -10, 3, 0, 0, -12]);
});

test('America.val rejects partial or mismatched reports and recovers on the next complete read', () => {
  for (const broken of [
    csv.split('\r\n').slice(0, -1).join('\n'), csv.replace('xai/grok-4.7', 'xai/grok-4.8'),
    csv.replace('60,85', ',85'), csv.replace('60,85', '10,85'), csv.replace('60,74', '70,74'),
    csv.replace('trusted_full,', 'trusted_public,'), csv + '\n' + csv.split('\n').at(-1),
  ]) assert.throws(() => americaRows(broken, html), /America.val/);
  for (const [before, after] of [
    [americaReport, 'https://www.micro1.ai/research'], ['[High]', '[Low]'], ['68%</span>', '60%</span>'],
    ['60% to 74%', '61% to 74%'], ['Medicare', 'Unknown'], ['-10*', '-101'], ['25 s,', '25 ms,'],
    ['70%</b>', '110%</b>'], ['Majority: 68%', 'Majority: 69%'], ['Never Trusted: 10%', 'Never Trusted: 5%'],
    ['Critical point wrong: 0%', 'Critical point wrong: 15%'], ['Grok 4.6: 71%', 'Grok 4.7: 71%'],
  ]) assert.throws(() => americaRows(csv, html.replace(before, after)), /America.val/, before);
  assert.equal(americaRows(csv, html).length, names.length);
});
