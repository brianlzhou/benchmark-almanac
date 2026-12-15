import { test } from 'node:test';
import assert from 'node:assert/strict';
import { multiWikiRows, summarizeWiki } from '../../leaderboards/multiwikiqa.ts';
test('MultiWikiQA takes an unweighted mean and sample standard error', () => {
  assert.deepEqual(summarizeWiki([20, 40, 60, 80]), { mean: 50, se: Math.sqrt(500 / 3) });
  for (const a of [[7], [0, 101], [5, NaN]]) assert.throws(() => summarizeWiki(a));
});
test('MultiWikiQA rejects partial, duplicate and validation rows', () => {
  const row = {
    dataset: 'multi-wiki-qa-ab',
    dataset_languages: ['ab'],
    task: 'reading-comprehension',
    validation_split: false,
    model: 'meta-llama/Llama-3.1-8B',
    num_model_parameters: 8030261248,
    results: { raw: Array(10).fill({ em: 1, f1: 2 }), total: {} },
  };
  const s = JSON.stringify(row);
  assert.throws(() => multiWikiRows(s), /Incomplete/);
  assert.throws(() => multiWikiRows(s + '\n' + s), /Duplicate/);
  assert.throws(() => multiWikiRows(s.replace('false', 'true')), /Unexpected/);
});
