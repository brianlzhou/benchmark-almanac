import test from 'node:test';
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';
import { buildSitemapMeta, isoDate, SITEMAP_CHUNKS } from './sitemap-meta.ts';
import { sitemapPaths } from './indexnow.ts';
import { buildLabLookup, makerIdWith, makerPartsWith } from '../../src/lib/maker-slug.ts';
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const SITE = 'https://www.benchmarkalmanac.com';
const meta = buildSitemapMeta(fileURLToPath(new URL('../../data', import.meta.url)));

test('isoDate reads a day or a month and nothing else', () => {
  assert.equal(isoDate('2026-11-20'), '2026-11-20');
  assert.equal(isoDate('2026-11'), '2026-11-01');
  assert.equal(isoDate('2024'), undefined);
  assert.equal(isoDate('unknown'), undefined);
  assert.equal(isoDate(null), undefined);
  assert.equal(isoDate(undefined), undefined);
});

test('pages built from the whole dataset take the date of the data', () => {
  for (const path of ['/', '/benchmarks/', '/models/', '/leaders/', '/views/', '/insights/reporting/']) assert.equal(meta.lastmodOf(SITE + path), meta.asOf, path);
});

test('a page about one record takes its own newest date, never a later one', () => {
  for (const path of ['/benchmarks/swe-bench-verified/', '/benchmarks/gpqa-diamond/', '/models/claude-3-5-sonnet/', '/labs/openai/', '/makers/openai/', '/categories/coding/']) {
    const d = meta.lastmodOf(SITE + path);
    assert.match(d ?? '', /^\d{4}-\d{2}-\d{2}$/, path);
    assert.ok(d! <= meta.asOf, path);
  }
});

test('a record with no date has no lastmod instead of the date of the data', () => {
  assert.equal(meta.lastmodOf(`${SITE}/benchmarks/no-such-benchmark/`), undefined);
  assert.equal(meta.lastmodOf(`${SITE}/models/no-such-model/`), undefined);
});

test('each page goes in one sitemap file by its kind', () => {
  assert.equal(meta.chunkOf(`${SITE}/benchmarks/swe-bench-verified/`), 'benchmarks');
  assert.equal(meta.chunkOf(`${SITE}/benchmarks/`), 'pages');
  assert.equal(meta.chunkOf(`${SITE}/models/claude-3-5-sonnet/`), 'models');
  assert.equal(meta.chunkOf(`${SITE}/makers/openai/`), 'makers');
  assert.equal(meta.chunkOf(`${SITE}/labs/openai/`), 'pages');
  assert.equal(meta.chunkOf(`${SITE}/`), 'pages');
  // only a record we hold with no scores goes in the no-scores file
  assert.equal(meta.chunkOf(`${SITE}/benchmarks/no-such-benchmark/`), 'benchmarks');
});

test('IndexNow reads every sitemap file, whatever its name', () => {
  const dist = mkdtempSync(join(tmpdir(), 'sitemap-'));
  const file = (path: string) => `<urlset><url><loc>${SITE}${path}</loc></url></urlset>`;
  for (const chunk of SITEMAP_CHUNKS) writeFileSync(join(dist, `sitemap-${chunk}-0.xml`), file(`/${chunk}/`));
  writeFileSync(join(dist, 'sitemap-index.xml'), '<sitemapindex></sitemapindex>');
  assert.deepEqual(sitemapPaths(dist).sort(), SITEMAP_CHUNKS.map((c) => `/${c}/`).sort());
});

test('university names do not give one lab credit for neighboring departments', () => {
  const labs = buildLabLookup(JSON.parse(readFileSync(new URL('../../data/labs.json', import.meta.url), 'utf8')));
  const ids = (s: string) => makerPartsWith(s, labs).map((p) => makerIdWith(p.text, labs));
  assert.deepEqual(ids('MIT Computer Science and Artificial Intelligence Laboratory'), ['mit-csail']);
  assert.deepEqual(ids('MIT CSAIL + MIT Media Lab'), ['mit-csail', 'mit-media-lab']);
  assert.deepEqual(ids('MIT Madry Lab'), ['mit-madry-lab']);
  assert.deepEqual(ids('Korea University and DMIS Lab'), ['korea-university', 'dmis-lab']);
});

test('a word that names no organization gets no maker page', () => {
  const labs = buildLabLookup([{ id: 'openai', name: 'OpenAI' }]);
  for (const word of ['colleagues', 'collaborators', 'university collaborators', 'partner institutions', 'community contributors', 'Hendrycks et al.']) assert.equal(makerIdWith(word, labs), undefined, word);
  assert.equal(makerIdWith('MTEB community', labs), 'mteb-community');
  assert.equal(makerIdWith('OpenAI Research', labs), 'openai');
  assert.deepEqual(makerPartsWith('Amber Stubbs and colleagues', labs).map((p) => p.text), ['Amber Stubbs', 'colleagues']);
});

test('the sitemap counts numeric scores, including zero, named measures and separate tasks', (t) => {
  const root = mkdtempSync(join(tmpdir(), 'almanac-coverage-'));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  const save = (name: string, data: unknown) => writeFileSync(join(root, name + '.json'), JSON.stringify(data));
  mkdirSync(join(root, 'scores/rows'), { recursive: true });
  const withScores = ['zero', 'part', 'named', 'board', 'entry'];
  const withoutScores = ['mention', 'stats', 'unit', 'bad-measure', 'out-of-range', 'absent'];
  save('benchmarks', [...withScores, ...withoutScores].map((id) => ({
    id, unit: '%', measures: [{ id: 'other', unit: 'score' }],
  })));
  for (const file of ['models', 'labs', 'system-cards']) save(file, []);
  save('reviewed', {});
  const columns = ['benchmark', 'model', 'date', 'score'];
  save('scores/leaderboards', { columns, retrieved: '2026-12-01' });
  save('scores/rows/b', { rows: [['board', 'a', null, 0]], others: [['entry', 'b', null, 0]] });
  save('scores/epoch', { columns, rows: [['absent', 'c', null, null]] });
  save('cards', [{ date: '2026-11-10', results: [
    { benchmark: 'zero', score: 0 },
    { benchmark: 'mention', score: null },
    { benchmark: 'unit', score: 2, unit: 'minutes' },
    { benchmark: 'out-of-range', score: 101 },
    { benchmark: 'named', score: 0, unit: 'score', measure: 'other' },
    { benchmark: 'bad-measure', score: 7, unit: 'score', measure: 'unlisted' },
  ] }]);
  const table = (kind: string) => [{ retrieved: '2026-12-02', columns: [{ kind }], rows: [{ values: [0] }] }];
  save('measure-tables', { part: table('score'), stats: table('stat') });
  const sample = buildSitemapMeta(root);
  for (const id of withScores) assert.equal(sample.chunkOf(SITE + '/benchmarks/' + id + '/'), 'benchmarks', id);
  for (const id of withoutScores) assert.equal(sample.chunkOf(SITE + '/benchmarks/' + id + '/'), 'benchmarks-no-scores', id);
  assert.equal(sample.lastmodOf(SITE + '/benchmarks/part/'), '2026-12-02');
  assert.equal(sample.lastmodOf(SITE + '/benchmarks/stats/'), '2026-12-02');
  assert.equal(sample.lastmodOf(SITE + '/benchmarks/mention/'), '2026-11-10');
});

test('a model record with no scores goes in its own sitemap file', (t) => {
  const root = mkdtempSync(join(tmpdir(), 'almanac-models-'));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  const save = (name: string, data: unknown) => writeFileSync(join(root, name + '.json'), JSON.stringify(data));
  mkdirSync(join(root, 'scores/rows'), { recursive: true });
  save('benchmarks', [{ id: 'b', unit: '%' }]);
  save('models', ['on-board', 'epoch-run', 'in-post', 'mention', 'new'].map((id) => ({ id })));
  for (const file of ['labs', 'system-cards']) save(file, []);
  save('reviewed', {});
  save('measure-tables', {});
  const columns = ['benchmark', 'model', 'date', 'score'];
  save('scores/leaderboards', { columns, retrieved: '2026-12-01' });
  save('scores/rows/b', { rows: [['b', 'on-board', null, 0]] });
  save('scores/epoch', { columns, rows: [['b', 'epoch-run', null, 41.5]] });
  save('cards', [
    { model: 'in-post', date: '2026-11-10', results: [{ benchmark: 'b', score: 12 }] },
    { model: 'mention', date: '2026-11-10', results: [{ benchmark: 'b', score: null }] },
  ]);
  const sample = buildSitemapMeta(root);
  for (const id of ['on-board', 'epoch-run', 'in-post']) assert.equal(sample.chunkOf(`${SITE}/models/${id}/`), 'models', id);
  for (const id of ['mention', 'new']) assert.equal(sample.chunkOf(`${SITE}/models/${id}/`), 'models-no-scores', id);
  // a model we hold no record for is not ours to call empty
  assert.equal(sample.chunkOf(`${SITE}/models/no-such-model/`), 'models');
});
