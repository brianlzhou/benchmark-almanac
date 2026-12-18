import { test } from 'node:test';
import assert from 'node:assert/strict';
import { claimsBenchTables } from './claimsbench-tables.ts';
import { checkMeasureTables } from '../../../src/lib/measure-tables.ts';

function section(id: string, scope: string, rows: string[]) {
  const table = rows.map(row => '<tr><td>' + row.split('|').join('</td><td>') + '</td></tr>').join('');
  return '<section id="' + id + '">' + scope + '<table>' + table + '</table></section>';
}

const prompts = section('instructions', '5. From a naive prompt to production instructions ' +
  'Label and paid accuracy by level of instructions', [
  'Market|Model|Naive prompt|Plain instructions|Expert instructions',
  'Germany|Claude Haiku 5.5 (Anthropic)|61.1%|75.7%|76.4%',
  'Germany|Gemini 3.5 Flash-Lite (Google)|37.8%|63.7%|78.5%',
  'Germany|GPT-6 Luna (OpenAI)|24.5%|74.6%|81.7%',
  'US|GPT-6 Luna (OpenAI)|63.6%|47.2%|82.6%',
  'Germany|Gemini 3.8 Flash (Google)|76.3%|76.3%|89.7%',
  'Germany|GPT-6 Sol (OpenAI)|23.2%|81.7%|92.9%',
  'US|GPT-6 Sol (OpenAI)|68.9%|55.5%|94.6%',
  'Germany|Claude Opus 5.5 (Anthropic)|80.0%|82.1%|96.8%',
  'US|Claude Opus 5.5 (Anthropic)|74.3%|66.7%|96.9%',
]);
const held = section('automatic-prompt-search', 'Automatic prompt search ' +
  'The search started from the expert instructions and ran on German claims. ' +
  'We scored the result on 197 cases from four insurers the search never saw. ' +
  "Prompt search from the expert instructions: label and paid accuracy on held-out insurers, and the change on the search's own cases, German cases", [
  "Market|Model|Expert instructions|After prompt search|Change (95% interval)|After prompt search on the search's own cases (change), mean of label and paid accuracy|Search cost",
  'Germany|GPT-6 Luna (OpenAI)|80.2%|79.7%|-0.5 (-7.1 to +6.5)|94.7% (+4.4)|$6.02',
  'Germany|Claude Haiku 5.5 (Anthropic)|77.2%|76.7%|-0.5 (-7.1 to +6.2)|93.8% (+5.8)|$10.25',
  'Germany|Gemini 3.5 Flash-Lite (Google)|71.6%|81.7%|+10.2 (+3.6 to +16.3)|96.0% (+5.8)|$23.78',
]);
const pairs = section('which-second-model-to-use', 'Which second model to use ' +
  'Both models on every claim, mean of German and US claims Two models on every claim, mean of German and US claims', [
  'Pair|Agree|Right when they agree|Sent to a person|Wrong, not reviewed|Better model alone: wrong|Model cost per claim',
  'Claude Opus 5.5 + GPT-6.1 Sol|94.0%|99.0%|21.5%|1.4%|3.2%|$0.430',
  'Claude Opus 5.5 + Gemini 4 Hydrogen|96.2%|98.2%|20.1%|2.2%|3.2%|$0.421',
  'GPT-6.1 Sol + Gemini 4 Hydrogen|93.0%|99.0%|22.2%|1.7%|4.3%|$0.173',
  'DeepSeek V4 Flash + Gemini 3.8 Flash|84.8%|95.7%|25.0%|5.1%|9.2%|$0.042',
]);
const html = prompts + held + pairs;
const headline = [
  ['Claude Haiku 5.5', 74.8, 76.4, 73.3], ['Gemini 3.5 Flash-Lite', 63, 78.5, 47.6],
  ['GPT-6 Luna', 82.2, 81.7, 82.6], ['Gemini 3.8 Flash', 90.8, 89.7, 91.9],
  ['GPT-6 Sol', 93.8, 92.9, 94.6], ['Claude Opus 5.5', 96.8, 96.8, 96.9],
  ['GPT-6.1 Sol', 94.8, 94.8, 94.8], ['Gemini 4 Hydrogen', 95.7, 95.1, 96.3],
  ['DeepSeek V4 Flash', 85.7, 85.6, 85.7],
] as const;
const rows = headline.map(([model, score, germany, us]) => ({ model, score, metrics: { germany, us } }));
const read = (body: string) => claimsBenchTables(body, rows, 'https://labs.taktile.com/benchmarks/claimsbench', '2026-12-18');

test('ClaimsBench separates markets, held-out changes and paired models from the headline', () => {
  const results = read(html);
  checkMeasureTables({ claimsbench: results }, new Set(['claimsbench']), new Set());
  assert.deepEqual(results.map(t => [t.key, t.rows.length, t.rows.flatMap(r => r.values).length]),
    [['instructions-by-market', 9, 27], ['held-out-insurers', 3, 18], ['model-pairs', 4, 24]]);
  const [market, search, pairs] = results;
  assert.deepEqual(market.rows.slice(2, 4), [
    { label: 'GPT-6 Luna', setting: 'Germany', values: [24.5, 74.6, 81.7] },
    { label: 'GPT-6 Luna', setting: 'US', values: [63.6, 47.2, 82.6] },
  ]);
  assert.deepEqual(search.rows.map(r => r.values), [
    [80.2, 79.7, -0.5, -7.1, 6.5, 6.02], [77.2, 76.7, -0.5, -7.1, 6.2, 10.25], [71.6, 81.7, 10.2, 3.6, 16.3, 23.78],
  ]);
  assert.deepEqual(search.columns.map(c => c.unit), ['%', '%', 'percentage points', 'percentage points', 'percentage points', 'USD']);
  assert.deepEqual(pairs.rows.map(r => r.values[5]), [0.43, 0.421, 0.173, 0.042]);
  assert.deepEqual(pairs.rows[2], { label: 'GPT-6.1 Sol + Gemini 4 Hydrogen', values: [93, 99, 22.2, 1.7, 4.3, 0.173] });
  assert.deepEqual(read(html.replace('61.1%', '<b>61.1%</b>').replaceAll("search's", 'search&#39;s')), results);
});

test('ClaimsBench refuses changes in scope, participants, values, signs, precision and source structure', () => {
  for (const [before, after] of [
    ['197 cases', '198 cases'], ['95% interval', '90% interval'], ['Germany', 'US'], ['OpenAI', 'Other'],
    ['+10.2', '+10.1'], ['-7.1 to +6.5', '+6.5 to -7.1'], ['-0.5', '+0.5'], ['61.1%', '61.2%'],
    ['$0.430', '$0.43'], ['$6.02', '€6.02'], ['94.7% (+4.4)', '94.7%'], [' + GPT-6.1 Sol', ' + GPT-6 Sol'],
    ['Model cost per claim', 'Model cost per run'], ['mean of German and US claims', 'pooled claims'],
    ['<td>', '<td colspan="2">'], ['</section>', ''], ['<table>', '<table></table><table>'],
    ['<table>', '<table><table>'], ['<table>', ' (estimated)<table>'],
  ]) {
    assert.ok(html.includes(before));
    assert.throws(() => read(html.replace(before, after)), /ClaimsBench/);
  }
  for (const bad of [html + held, prompts + pairs, html + pairs.slice(pairs.indexOf('<table>')), html.replace(/<tr>.*?<\/tr>/, '')]) {
    assert.throws(() => read(bad), /ClaimsBench/);
  }
  assert.throws(() => claimsBenchTables(html, rows.slice(1), 'https://example.org', '2026-12-18'), /expert instructions/);
  assert.throws(() => claimsBenchTables(html, rows.slice(0, -1), 'https://example.org', '2026-12-18'), /pair participants/);
});
