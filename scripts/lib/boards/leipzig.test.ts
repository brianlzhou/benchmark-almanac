import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { MeasureTables } from '../../../src/lib/measure-tables.ts';
import { dataPath, readJson } from '../util.ts';
import { leipzigRows } from './leipzig.ts';

// Construct both source layouts. The first six setups appear in both reports.
const tip = (s: string) => '<span role="tooltip">' + s + '</span>';
const cell = (s: string, value?: string) => '<td' + (value == null ? '' : ' data-value="' + value + '"') + '>' + s + '</td>';
const head = (s: string) => '<table><tr>' + s.split('|').map(x => '<th>' + x + '</th>').join('') + '</tr>';
const september = '<title>ScienceBench · Leipzig Benchmark results, September 28, 2026</title>' +
  'Share of the 100 research-level problems that each model answered correctly.' +
  'an advisory 100k budget under its 128k cap' +
  'Gemini 3.8 Flash was run without the code interpreter, and was allowed a second attempt.' +
  head('Model Name|Effort|Web Search|Code Execution|Failures|Correct Answer|Tokens') +
  Array.from({ length: 20 }, (_, i) => {
    const model = 'Earlier ' + Math.min(i, 18);
    const effort = i === 19 ? 'high' : 'max';
    return '<tr>' + cell(model + ' effort ' + effort + ', web search, code', model) + cell(effort + ' 128k tokens', effort) +
      cell('✓' + tip('Web search was enabled'), '1') + cell('✓' + tip('A code interpreter was enabled'), '1') + cell('&ndash;', '0') + cell('91%', '91') +
      (i < 6 ? cell('8.7M' + tip('6.7M input · 2.0M output 101 solver attempts.'), '8725255') : cell('&mdash;', '')) + '</tr>';
  }).join('') + '</table>';
function result(model: string, level: string, search: string, code: string, earlier = false) {
  const lower = level === 'high' && ['Gemini 4 Neon', 'Gemini 4 Hydrogen'].includes(model);
  const effort = 'Thinking level ' + level + ', the highest for this model' + (lower ? ' is xhigh' : '');
  const dots = '<i class="on"></i>'.repeat(lower ? 2 : 3) + (lower ? '<i></i>' : '');
  const tools = 'Web search ' + search + ', code execution ' + code;
  const cap = earlier ? '128k' : model.startsWith('Gemini 4 ') ? '256k' : '64k';
  const tokens = earlier ? '8.7M' : '28.4M';
  const usage = earlier ? '6.7M input · 2.0M output 101 requests.' : '15.0M input · 13.3M output 186 requests. 1 failed request returned no usage counts.';
  const breakdown = earlier ? 'Solved 91, Wrong answer 9' : 'Solved 74, Wrong answer 18, Tool-call limit 4, No answer 1, Persistent failure 3';
  const copy = breakdown.replace(/ (\d+)/g, ': $1').replaceAll(', ', ' ');
  const bars = [...breakdown.matchAll(/ (\d+)/g)].map(m => '<span style="width: ' + m[1] + '%;"></span>').join('');
  const think = '<span aria-label="' + level + '">' + dots + '</span>' + tip(effort);
  const icons = '<svg class="' + search + '"></svg><svg class="' + code + '"></svg>' + tip(tools);
  return '<tr>' + cell([model + (earlier ? ' Sep 2026' : ''), think, icons, cap, tokens].join(' ')) +
    cell(think) + cell(icons) + cell(cap) +
    cell(tokens + tip(usage)) + cell((earlier ? '91%' : '74%') + '<span aria-label="' + breakdown + ' of 100">' + bars + '</span>' + tip(copy)) + '</tr>';
}
const repeats = Array.from({ length: 6 }, (_, i) => result('Earlier ' + i, 'max', 'on', 'on', true));
const runs: string[] = [];
for (const name of ['4 Neon', '4 Hydrogen', '4 Carbon', '3.8 Flash', '3.1 Pro', '3.6 Flash', '3 Flash']) {
  const model = 'Gemini ' + name;
  const both = name === '4 Neon' || name === '4 Hydrogen';
  if (both) runs.push(result(model, 'high', 'on', 'on'));
  const flags = ['3.6 Flash', '3 Flash'].includes(name) ? ['on'] : ['on', 'off'];
  for (const web of flags) for (const code of flags) runs.push(result(model, both ? 'xhigh' : 'high', web, code));
}
function group(name: string, web: string, code: string, may = false) {
  const tools = 'Web search ' + web + ', code execution ' + code;
  const month = may ? 'May 2026' : 'Dec 2026';
  const joined = (s: string) => '<td rowspan="' + (may ? 2 : 1) + '">' + s + '</td>';
  const scores = cell('84.1%') + cell('1.7%') + cell('93%') + '</tr>';
  const icons = '<svg class="' + web + '"></svg><svg class="' + code + '"></svg>' + tip(tools);
  return '<tr>' + joined([name, icons, month].join(' ')) + joined(icons) + joined(month) + cell('Run 1') + scores + (may ? '<tr>' + cell('Run 2') + scores : '');
}
const december = '<title>ScienceBench · Gemini Models on the Leipzig-100</title><span>Dec 16, 2026</span>' +
  '24 setups with and without web search and code execution, the top models of September 2026 for reference' +
  "Gemini 4 answers that reached Google's 64k per request were continued up to this limit." +
  "Three filled dots: the model's highest thinking level; two: one level below; one: two levels below." +
  'All December runs were performed by Christian Stump' +
  'Share of the 100 problems solved. Every run counts, failed ones included.' +
  'Input plus output tokens of all requests for the 100 problems, reruns and continuations included.' +
  head('Model|Thinking|Tools|Output cap|Tokens|Solved') + [...runs, ...repeats].join('') + '</table>' +
  'Each row: 10 runs of each of the same 100 problems. The 20 runs of May 2026 form two independent sets, Run 1 and Run 2.' +
  head('Model|Tools|Date|Run|Solved per run|Two runs disagree|Same in all 10') +
  group('Gemini 4 Neon', 'on', 'on') + group('Gemini 4 Neon', 'off', 'off') +
  group('Gemini 3.1 Pro', 'off', 'on', true) + group('Claude Opus 4.7', 'on', 'off', true) + group('GPT-5.5', 'on', 'on', true) + '</table>';

test('Leipzig keeps September keys, matches comparisons across rank changes and separates the new tool settings', () => {
  const rows = leipzigRows(september, december);
  assert.equal(rows.length, 44);
  assert.equal(rows.filter(r => r.source === 'december').length, 24);
  assert.equal(rows.filter(r => r.metrics?.wrongAnswers === 9).length, 6);
  assert.equal(rows[0].setting, 'max, web search, code');
  assert.equal(rows[0].metrics?.reportedTokens, 8725255);
  assert.equal(rows[0].metrics?.attempts, 101);
  assert.equal(rows[6].metrics?.wrongAnswers, undefined);
  assert.equal(rows[6].tokens, undefined);
  const neon = rows.filter(r => r.model === 'Gemini 4 Neon');
  assert.equal(new Set(neon.map(r => r.setting)).size, 5);
  assert.equal(neon.find(r => r.setting?.startsWith('high,'))?.metrics?.levelsBelowMax, 1);
  const r = neon.find(r => r.setting === 'xhigh, web search off, code on, 256k output cap')!;
  assert.equal(r.score, 74);
  assert.equal(r.tokens, 133000);
  assert.deepEqual(r.metrics, { webSearch: 0, codeExecution: 1, outputCapK: 256, levelsBelowMax: 0, wrongAnswers: 18,
    toolCallLimit: 4, tokenCap: 0, noAnswer: 1, persistentFailures: 3, totalTokens: 284000, inputTokens: 150000, requests: 186, missingUsage: 1 });
  assert(!rows.some(r => r.score === 84.1 || r.trials || r.date));
});

test('Leipzig rejects changed scope, missing tool flags, shifted caps, duplicate setups and inconsistent counts', () => {
  for (const bad of [
    december.replace('<i class="on">', '<i>'), december.replace('two: one level below', 'two: maximum'),
    december.replace('width: 74%;', 'width: 73%;'), december.replace('Each row: 10', 'Each row: 20'),
    december.replace('>Run 2<', '>Run 1<'), december.replace('>Dec 2026<', '>May 2026<'),
    december.replace('rowspan="2"', 'rowspan="1"'), december.replace('84.1%', '110%'),
    december.replace('Dec 16, 2026', 'Dec 17, 2026'), december.replace('>Output cap<', '>Budget<'),
    december.replace('failed ones included', 'failed ones excluded'), december.replace('of 100"', 'of 99"'),
    december.replace('Wrong answer: 18', 'Wrong answer: 19'), december.replace('74%', '73%'),
    december.replace('Persistent failure 3', 'Persistent failure 4'), december.replace('28.4M', '28.9M'),
    december.replace('15.0M input', '20.0M input'), december.replace('Web search on', 'Web search off'),
    december.replace('class="on"', 'class="off"'), december.replaceAll('256k', '64k'),
    december.replace(runs[2], runs[1]), december.replace(repeats[1], repeats[0]), december.replace(repeats[0], ''),
    december.replace('101 requests', '102 requests'), december.replace('6.7M input', '6.6M input'),
    december.replace('Sep 2026', 'Oct 2026'), december.replace('Gemini 4 Neon', 'Gemini 4 Fluorine'),
  ]) {
    assert.notEqual(bad, december);
    assert.throws(() => leipzigRows(september, bad), /Leipzig-100/);
  }
  for (const bad of [
    september.replace('Correct Answer', 'Solved once'), september.replace('100 research-level', '20 research-level'),
    september.replace('8725255', '12345'), september.replace('data-value="1"', 'data-value="0"'),
    september.replace('September 28', 'May 26'), september.replace('91%', '90%'), september + september,
  ]) assert.throws(() => leipzigRows(bad, december), /Leipzig-100/);
});

test('Leipzig stores the eight stability comparisons outside the headline ranking', () => {
  const tables = readJson<MeasureTables>(dataPath('measure-tables.json'))['leipzig-benchmark'];
  const stability = tables.filter(t => t.key === 'ten-run-stability');
  assert.equal(stability.length, 1);
  const [t] = stability;
  assert.equal(t.source, 'https://math.sciencebench.ai/benchmarks/2026-12-16#stability');
  assert.deepEqual(t.columns.map(c => [c.name, c.unit, c.better]), [
    ['Solved per run', '%', 'higher'], ['Two runs disagree', '%', 'lower'], ['Same in all 10', '%', null],
  ]);
  assert.deepEqual(t.rows.map(r => [r.model, r.setting, ...r.values]), [
    ['gemini-4-neon', 'Dec 2026, web search on, code execution on, Run 1', 84.1, 1.7, 93],
    ['gemini-4-neon', 'Dec 2026, web search off, code execution off, Run 1', 70.2, 5.5, 87],
    ['gemini-3-1-pro', 'May 2026, web search off, code execution on, Run 1', 19.8, 9.8, 73],
    ['gemini-3-1-pro', 'May 2026, web search off, code execution on, Run 2', 20.8, 10.7, 70],
    ['claude-opus-4-7', 'May 2026, web search on, code execution off, Run 1', 15, 13.3, 66],
    ['claude-opus-4-7', 'May 2026, web search on, code execution off, Run 2', 14.4, 14.5, 63],
    ['gpt-5-5', 'May 2026, web search on, code execution on, Run 1', 51.8, 15, 63],
    ['gpt-5-5', 'May 2026, web search on, code execution on, Run 2', 52.5, 14.8, 59],
  ]);
});
