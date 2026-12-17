import { test } from 'node:test';
import assert from 'node:assert/strict';
import board from '../leaderboards/habit-bench.ts';

const domains = ['Food', 'Finance', 'Software', 'Travel'];
const methods = ['Full Memory', 'A-MEM', 'Mem0', 'MemOS', 'MemRL', 'LightMem', 'SeCom', 'Letta', 'MIRIX'];
const primary = [...methods, 'No Memory', 'Recency-5', 'Recency-10', 'BM25', 'Dense', 'TH-RAG'];
const table = (rows: string[][]) => '<table>' + rows.map(row =>
  '<tr>' + row.map(c => '<td>' + c + '</td>').join('') + '</tr>').join('') + '</table>';
const repeat = (v: string, n: number) => Array<string>(n).fill(v);
const main = table([
  ['Method', ...repeat('Qwen3-235B-A22B', 5), ...repeat('GLM-5.3-Flash', 5)],
  ['Method', ...domains, 'Macro', ...domains, 'Macro'],
  ...[...primary, 'All avg.'].map(m => [m, ...repeat('22.00', 4), '22.01', ...repeat('23.00', 4), '23.01']),
]);
const scale = table([
  ['Method', '4B', '8B', '14B', '32B', '235B-A22B'],
  ...methods.map(m => [m, '24.01', '25.01', '26.01', '27.01', '22.01']),
]);
const detail = table([
  ['Method', 'F/S temporal', 'F/S provenance', 'F/S reference', 'Travel induction', 'Travel exception'],
  ...methods.map(m => [m, ...repeat('21.8', 5)]),
]) + table([
  ['Method', ...domains],
  ...[...methods, 'Recency-5', 'Recency-10', 'BM25 RAG', 'Dense RAG', 'Temporal Hybrid RAG'].map(m => [m, ...repeat('25.5 [20.0, 31.0]', 4)]),
]) + table([
  ['Method', 'Macro Acc.', 'ER †', 'Hit@5', 'NDCG@5', 'MRR@5', 'CG@5', 'Joint A+E', 'Memory tokens'],
  ['Full Memory', '27.01', '20', ...repeat('—', 4), '12', '1,100.5'],
  ...methods.filter(m => !['Full Memory', 'LightMem', 'MIRIX'].includes(m))
    .map(m => [m, '27.01', ...repeat('10', 6), '300.2']),
]);
const controls = ['No Memory', 'Oracle Evidence', 'Oracle Habit State'];
const diagnostics = table([
  ['Method', ...repeat('Qwen3-8B', 4), ...repeat('Qwen3-235B-A22B', 4)],
  ['Method', ...domains, ...domains],
  ...controls.map(m => [m, ...repeat('99.0', 8)]),
]) + table([['Method', ...domains], ...controls.map(m => [m, ...repeat('96.0 [91.0, 99.0]', 4)])]);

test('HABIT-Bench ranks only the 66 published configurations in Tables 3 and 12', async t => {
  let html = main + scale + detail;
  t.mock.method(globalThis, 'fetch', async () => new Response(html));
  const rows = await board.fetch();
  html += diagnostics;
  assert.deepEqual(await board.fetch(), rows);
  assert.equal(rows.length, 66);
  assert.equal(rows.filter(r => !r.setting).length, 30);
  assert.equal(rows.filter(r => r.setting === 'earlier reader protocol').length, 36);
  assert.equal(rows.filter(r => r.harness === 'No Memory').length, 2);
  assert.equal(rows.filter(r => r.harness?.startsWith('Oracle') || r.harness?.includes('avg.')).length, 0);
  assert.equal(rows[0].score, 22.01);
  const full = (model: string) => rows.find(r => r.model === model && r.harness === 'Full Memory')!;
  assert.equal(full('Qwen3-8B').metrics?.['userMacro:food:low'], 20);
  assert.equal(full('Qwen3-8B').metrics?.['F/S temporal'], 21.8);
  assert.equal(full('Qwen3-32B').metrics?.['Memory tokens'], 1100.5);
  assert.equal(full('Qwen3-32B').metrics?.['Hit@5'], undefined);
});

test('HABIT-Bench stops on lost methods, changed domains, inconsistent repeats and damaged details', async t => {
  const source = main + scale + detail + diagnostics;
  let html = source;
  t.mock.method(globalThis, 'fetch', async () => new Response(html));
  for (const [from, to] of [
    ['Food', 'Other'], ['GLM-5.3-Flash</td><td>GLM-5.3-Flash', 'Other</td><td>GLM-5.3-Flash'],
    ['22.01', '20.00'], ['F/S temporal', 'Other'], ['25.5 [20.0, 31.0]', '25.5 [30.0, 31.0]'],
    ['1,100.5', '—'], ['1,100.5', '1,10.5'], ['Full Memory', 'New Method'], ['Recency-5', 'Recency-4'],
    ['23.01', '101'], ['22.00', '-1'], ['22.00', '22.00 weighting'], ['24.01', '20 ± 4'],
    ['25.5 [20.0, 31.0]', '25.5 [20.0, 102.0]'], ['25.5 [20.0, 31.0]', '25.5 [-20.0, 31.0]'],
    ['F/S reference', 'Different task'], ['Hit@5', 'Hit@10'], ['Travel exception', 'Travel induction'],
    ['GLM-5.3-Flash</td></tr>', 'GLM-5.3</td></tr>'], ['23.01</td>', '23.01</td><td>24</td>'],
    ['1,100.5', '1,100.5 tokens'], ['25.01', '100.1'], ['27.01', '28.01'],
    ['A-MEM', 'Oracle Evidence'], ['Recency-5', 'Recency-10'], ['24.01', '—'],
  ]) {
    html = source.replace(from, to);
    assert.notEqual(html, source);
    await assert.rejects(board.fetch(), from + ' → ' + to);
  }
  for (const extra of [main, scale, detail]) {
    html = source + extra;
    await assert.rejects(board.fetch());
  }
});
