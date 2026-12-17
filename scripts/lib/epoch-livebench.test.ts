import assert from 'node:assert/strict';
import { test } from 'node:test';
import { liveBenchCopies, liveBenchCopy, type LiveBenchShard } from './epoch-livebench.ts';
import { readJson, dataPath } from './util.ts';

const shard = readJson<LiveBenchShard>(dataPath('scores', 'rows', 'l.json'));
const may = {
  UUID: 'reccitYZXEdy5f7ZU', id: 'gpt-5.1_high', 'Model version': 'gpt-5.1-2025-11-13_high',
  'LiveBench Version': '', Source: 'LiveBench Leaderboard', 'Source link': 'https://livebench.ai/#/',
  'Release date': '2025-11-13', 'Global average': '78.79', Notes: '',
  'Reasoning average': '95.75', 'Coding average': '72.49', 'Mathematics average': '94.46',
  'Data analysis average': '72.07', 'Language average': '80.15', 'IF Average': '93.28',
};
const november = {
  ...may, UUID: 'recyNgAVuOsvYtdKw', id: 'phi-3-mini-128k-instruct', 'Model version': 'Phi-3-mini-4k-instruct',
  'LiveBench Version': 'LiveBench-2024-11-25', 'Release date': '2024-04-23', 'Global average': '22.36',
  'Reasoning average': '20.5', 'Coding average': '15.04', 'Mathematics average': '15.72',
  'Data analysis average': '34.69', 'Language average': '9.15', 'IF Average': '39.08',
};

test('the undated Epoch record matches the seven-category May set, with six copied category scores', () => {
  const copy = liveBenchCopy(may, shard)!;
  assert.equal(copy.benchmark, 'livebench-1-0-2025-05-30');
  assert.equal(copy.model, 'gpt-5-1');
  assert.equal(copy.setting, 'GPT-5.1 High (2025-11-13)');
  assert.equal(copy.date, '2025-11-13');
  assert.equal(copy.score, 78.79);
  assert.equal(Object.keys(copy.metrics).length, 6);
  assert.ok(!('Agentic Coding' in copy.metrics));
  const native = shard.rows.find(r => r[0] === copy.benchmark && r[2] === copy.setting)!;
  assert.ok(Math.abs(native[8]['Agentic Coding'] - 43.3333333333333) < 1e-10);
});

test('the source id and measurements separate Phi-3 contexts despite identical version fields', () => {
  assert.equal(liveBenchCopy(november, shard)?.model, 'phi-3-mini-128k-instruct');
  const short = { ...november, UUID: 'recuSbAo75IkmGM80', id: 'phi-3-mini-4k-instruct', 'Global average': '22.08',
    'Reasoning average': '26.83', 'Coding average': '15.54', 'Mathematics average': '14.96',
    'Data analysis average': '30.21', 'Language average': '8.56', 'IF Average': '36.36' };
  assert.equal(liveBenchCopy(short, shard)?.model, 'phi-3-mini-3-8b');
  assert.equal(liveBenchCopy({ ...short, id: november.id }, shard), undefined);
});

test('a missing model version can retain an unlinked named result without guessing a model or date', () => {
  const record = { ...november, UUID: 'recdw8UQdbTITlYTI', id: 'meta-llama-3.1-405b-instruct-turbo',
    'Model version': '', 'Release date': '', 'Global average': '52.36', 'Reasoning average': '53.25',
    'Coding average': '42.65', 'Mathematics average': '41.07', 'Data analysis average': '55.85',
    'Language average': '45.46', 'IF Average': '75.9' };
  const copy = liveBenchCopy(record, shard)!;
  assert.equal(copy.benchmark, 'livebench-1-0-2024-11-25');
  assert.equal(copy.matched, false);
  assert.equal(copy.model, record.id);
  assert.equal(copy.date, null);
});

test('changed copies, missing runs and unexpected exports cannot fall back to generic model matching', () => {
  for (const field of Object.keys(may)) assert.equal(liveBenchCopy({ ...may, [field]: 'changed' }, shard), undefined, field);
  for (const value of ['95.76', '95.751', '', '9.575e1']) {
    assert.equal(liveBenchCopy({ ...may, 'Reasoning average': value }, shard), undefined);
  }
  assert.equal(liveBenchCopy({ ...may, Harness: 'new' }, shard), undefined);
  assert.equal(liveBenchCopy(may, { rows: [], others: [] }), undefined);
  assert.equal(liveBenchCopy(may, { rows: [...shard.rows, ...shard.rows], others: [] }), undefined);
  const file = 'live_bench_external.csv';
  assert.throws(() => liveBenchCopies(file, 'Global average', [may, may], shard), /changed/);
  assert.throws(() => liveBenchCopies(file, 'Global average', [may], shard), /Incomplete/);
  assert.throws(() => liveBenchCopies(file, 'Different value', [may], shard), /Unexpected/);
  assert.throws(() => liveBenchCopies('other.csv', 'Global average', [may], shard), /Unexpected/);
});
