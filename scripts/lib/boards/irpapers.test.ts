import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readIRPapers } from '../../leaderboards/irpapers.ts';
import { checkMeasureTables } from '../../../src/lib/measure-tables.ts';

const date = '2026-12-17';
const names = ['[Mixedbread Toast 1](https://example.org)*', 'Query Agent Search Mode (Voyage 4 Large)', 'Cohere Embed v4.0'];
const table = [
  '# IRPAPERS', '## Retrieval Leaderboard 🔎',
  '| Rank | Retriever | Type | Recall@1 | Recall@5 | Recall@20 |',
  '|---|---|---|---|---|---|',
  ...Array.from({ length: 18 }, (_, i) =>
    '| ' + (i + 1) + ' | ' + (names[i] ?? 'System ' + i) + ' | ' +
    (i < 2 ? 'Text | 64% | 91% | 97%' : 'Image | 56%** | 87% | 97%') + ' |'),
  '', '## Question Answering Leaderboard 💬',
  '| Rank | System | Type | Alignment Score | Avg Input Tokens | Avg Output Tokens |',
  '|---|---|---|---|---|---|',
  '| 1 | TextRAG (k=5) | Text | 0.82 | 6,022 | 243 |',
  ...Array.from({ length: 7 }, (_, i) => '| ' + (i + 2) + ' | Oracle ' + i + ' | Image | 0.68 | 1,208 | 125 |'),
  '| 9 | No Retrieval Baseline | — | 0.16 | 173 | 135 |',
  '', '## Citation', 'eprint={2602.17687}',
].join('\n');

test('IRPAPERS keeps rank cutoffs and QA units separate', () => {
  const result = readIRPapers(table, date);
  assert.equal(result.rows.length, 18);
  assert.equal(result.rows[0].model, 'Mixedbread Toast 1');
  assert.equal(result.rows[2].score, 56);
  assert.equal(result.rows[2].setting, 'Image');
  assert.deepEqual(result.rows[2].metrics, { recall5: 87, recall20: 97 });
  const qa = result.table;
  checkMeasureTables({ irpapers: [qa] }, new Set(['irpapers']), new Set());
  assert.equal(qa.rows.length, 9);
  assert.deepEqual(qa.rows[0].values, [0.82, 6022, 243]);
  assert.equal(qa.rows[8].setting, undefined);
  assert.ok(!result.rows.some(r => r.model.startsWith('Oracle')));
  const extra = table.replace('\n\n## Question', '\n| 19 | Another | Hybrid | 55.625% | 85% | 93% |\n\n## Question');
  assert.equal(readIRPapers(extra, date).rows[18].score, 55.625);
});

test('IRPAPERS rejects incomplete editions, changed units and ambiguous identities', () => {
  for (const [old, replacement] of [
    ['2602.17687', '2602.17678'], ['# IRPAPERS', '# Other'], ['Recall@5', 'Recall@10'],
    ['| 18 | System 17', '| 18 | System 16'], ['| 18 | System 17', '| 17 | System 17'],
    ['Mixedbread Toast 1', 'New edition'], ['64%', '64'], ['91%', '91.1%%'], ['97%', '101%'],
    ['64%', '63%'], ['91%', '50%'], ['Text | 64%', 'Unknown | 64%'], ['0.82', '82%'],
    ['0.82', '0.03'], ['6,022', '60,22'], ['243', ''], ['Avg Input Tokens', 'Total Cost'],
    ['Oracle 3', 'Oracle 4'], ['No Retrieval Baseline', 'Unknown'], ['## Citation', '## Results'],
  ]) assert.throws(() => readIRPapers(table.replace(old, replacement), date), /IRPAPERS/, old);
  for (const line of ['| 18 |', '| 9 | No Retrieval']) {
    assert.throws(() => readIRPapers(table.split('\n').filter(s => !s.startsWith(line)).join('\n'), date), /IRPAPERS/);
  }
});
