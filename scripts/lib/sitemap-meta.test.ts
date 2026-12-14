import test from 'node:test';
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';
import { buildSitemapMeta, isoDate, SITEMAP_CHUNKS } from './sitemap-meta.ts';
import { sitemapPaths } from './indexnow.ts';
import { buildLabLookup, makerIdWith, makerPartsWith } from '../../src/lib/maker-slug.ts';
import { mkdtempSync, writeFileSync } from 'node:fs';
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

test('a word that names no organization gets no maker page', () => {
  const labs = buildLabLookup([{ id: 'openai', name: 'OpenAI' }]);
  for (const word of ['colleagues', 'collaborators', 'university collaborators', 'partner institutions', 'community contributors', 'Hendrycks et al.']) assert.equal(makerIdWith(word, labs), undefined, word);
  assert.equal(makerIdWith('MTEB community', labs), 'mteb-community');
  assert.equal(makerIdWith('OpenAI Research', labs), 'openai');
  assert.deepEqual(makerPartsWith('Amber Stubbs and colleagues', labs).map((p) => p.text), ['Amber Stubbs', 'colleagues']);
});
