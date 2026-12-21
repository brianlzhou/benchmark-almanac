import assert from 'node:assert/strict';
import test from 'node:test';
import { dataPath, readJson } from '../util.ts';
import { independentTables, instructionRows, reviewCollection, rulerRows } from './eee-independent.ts';
import type { MeasureTables } from '../../../src/lib/measure-tables.ts';

test('Every Eval Ever keeps each AlElG run and protocol separate', () => {
  const data = readJson<MeasureTables>(dataPath('measure-tables.json'));
  const tables = (id: string) => data[id].filter(t => t.key.startsWith('alelg-') && t.key.endsWith('-202612'));
  for (const id of ['ifbench', 'ifeval', 'ruler']) {
    assert.deepEqual(tables(id).map(t => [...new Set(t.rows.map(r => r.model))]), [['aion-1-0-instruct-2-3b'], ['lfm2-5-230m']]);
    assert.ok(tables(id).every(t => t.source.includes('/blob/') && t.title.includes('AlElG')));
  }
  assert.deepEqual(tables('ifbench').map(t => t.rows[0].values), [[29, 34.33, 87, 103, 300], [35.67, 40, 107, 120, 300]]);
  assert.deepEqual(tables('ifeval').map(t => t.rows.map(r => r.values)), [
    [[78.37, 82.44, 424, 446, 541], [85.13, 88.01, 710, 734, 834], [81.75, null, null, null, null]],
    [[64.51, 67.28, 349, 364, 541], [74.34, 76.5, 620, 638, 834]],
  ]);
  assert.deepEqual(tables('ruler').map(t => t.rows.map(r => r.values[0])), [
    [71.94, 55.53, 44.36, 27.54], [72.27, 69.72, 69.94, 58.05],
  ]);
  assert.ok(tables('ruler').every(t => t.columns.length === 14 && t.rows.length === 4));
});

function result(id: string, score: number, details: Record<string, string>) {
  return {
    evaluation_result_id: id,
    metric_config: { metric_id: id.split('.')[1], metric_unit: 'percent', lower_is_better: false },
    score_details: { score, details },
    source_data: { additional_details: {} },
  };
}

test('nested IFBench counts retain denominators and zeros, reject inconsistent counts', () => {
  const item = result('ifbench.prompt_level_loose', 50, {
    passed: '150', total: '300', prompt_strict: '0/300', instruction_strict: '1/344', instruction_loose: '172/344',
  });
  const read = () => instructionRows('ifbench', [item], 'm', 'M');
  assert.deepEqual(read().map(r => r.values), [[0, 50, 0, 150, 300], [0.29, 50, 1, 172, 344]]);
  item.score_details.details.prompt_strict = '0/299';
  assert.throws(read, /instruction metrics/);
  item.score_details.details.passed = '0';
  assert.throws(read, /accuracy or counts/);
});

test('RULER reads the published mean by budget and rejects missing tasks or lengths', () => {
  const names = ['niah_single_1', 'niah_single_2', 'niah_single_3', 'niah_multikey_1', 'niah_multikey_2', 'niah_multikey_3',
    'niah_multivalue', 'niah_multiquery', 'vt', 'cwe', 'fwe', 'qa_1', 'qa_2'];
  const items = ['32768', '8192', '16384', '4096'].map((context_tokens, i) => {
    const r = result('ruler.classic.' + context_tokens, i, Object.fromEntries(names.map(name => [name, String(i)])));
    r.metric_config.metric_id = 'macro_average';
    r.source_data.additional_details = { context_tokens, samples_number: '6500', seed: '42', samples_per_task: '500' };
    return r;
  });
  const read = () => rulerRows(items, 'm', 'M');
  assert.deepEqual(read().map(r => r.values[0]), [3, 1, 2, 0]);
  assert.throws(() => rulerRows(items.slice(1), 'm', 'M'), /RULER lengths/);
  items[0].score_details.score = 1;
  assert.throws(read, /RULER task mean/);
  delete items[1].score_details.details.qa_1;
  assert.throws(read, /RULER task qa_1/);
});

test('collection check excludes sample files, flags new aggregates and rejects stale bytes', async () => {
  const paths = [
    'data/ifbench/microsoft/Aion-1.0-Instruct-2.3B/47c920d7-83a1-40a9-9d2a-4fb28db05233.json',
    'data/ifbench/LiquidAI/LFM2.5-230M/27d4da1e-9fa4-40c2-a588-e1e9a8b232f2.json',
    'data/ifbench/new/file.json', 'data/ifbench/new/file_samples.jsonl',
  ];
  const entries = paths.map(path => ({ path, type: 'file', oid: '0'.repeat(40) }));
  const body = JSON.stringify(entries);
  assert.deepEqual([...reviewCollection('ifbench', body).keys()], paths.slice(0, 3));
  assert.throws(() => reviewCollection('ifbench', JSON.stringify(entries.slice(1))), /missing/);
  assert.throws(() => reviewCollection('ifbench', JSON.stringify(Array(100).fill(entries[0]))), /pagination/);
  await assert.rejects(independentTables('ifbench', '2026-12-21', async url => url.includes('/api/') ? body : '{}'), /record/);
});
