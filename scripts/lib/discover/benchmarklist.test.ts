import { test } from 'node:test';
import assert from 'node:assert/strict';
import { benchmarkList } from './registries.ts';
import { makeReader, seen } from './core.ts';

// The sitemap omits some IDs. Keep one known ID outside it in every fixture.
function example(known: string[] | undefined, pages: string[], updates: string[], total: number, extra: Record<string, unknown> = {}) {
  const get = (id: string) => ({ benchmark_id: id });
  const replies: Record<string, unknown> = {
    '/api/v1/manifest.json': { counts: { benchmarks: total } },
    '/sitemap-entities.xml': '<urlset>' + pages.map((id) => '<url><loc>https://benchmarklist.com/benchmarks/' + id + '/</loc></url>').join('') + '</urlset>',
    '/api/v1/operations/recent-benchmark-updates.json': { count: updates.length, data: { updates: updates.map(get) } },
    ...extra,
  };
  const called: string[] = [];
  const added: string[] = [];
  const response = async (url: string) => {
    const u = new URL(url);
    assert.equal(u.origin, 'https://benchmarklist.com');
    called.push(u.pathname);
    assert.ok(Object.hasOwn(replies, u.pathname), u.pathname);
    return replies[u.pathname];
  };
  async function run() {
    const previous = seen.benchmarkList;
    if (known) seen.benchmarkList = [...known];
    else delete seen.benchmarkList;
    const reader = makeReader('benchmarklist', new AbortController().signal);
    reader.json = response as typeof reader.json;
    reader.text = response as typeof reader.text;
    reader.add = (c) => added.push(c.url);
    try {
      await benchmarkList(reader);
      reader.close(true);
      return seen.benchmarkList;
    } catch (e) {
      reader.close(false);
      assert.deepEqual(seen.benchmarkList, known);
      throw e;
    } finally {
      if (previous) seen.benchmarkList = previous;
      else delete seen.benchmarkList;
    }
  }
  return { run, added, called };
}
const item = (id: string, props = {}) => ({ benchmark: { benchmark_id: id, name: id, links: { homepage: 'https://example.org/' + id }, ...props } });
const detail = (id: string) => '/api/v1/benchmarks/' + id + '.json';

test('BenchmarkList checks both indexes once and preserves unlisted IDs on repeat reads', async () => {
  const pages = ['one', 'one', 'two'];
  const updates = ['two', 'three'];
  const f = example(['older'], pages, updates, 4, {
    [detail('one')]: item('one', { links: { repository: 'invalid', homepage: 'https://example.org/one' } }),
    [detail('two')]: item('two', { source: 'Artificial Analysis' }),
    [detail('three')]: item('three', { links: { paper: 'https://arxiv.org/abs/2601.12345' } }),
  });
  const known = await f.run();
  assert.deepEqual(known, ['older', 'one', 'two', 'three']);
  assert.deepEqual(f.added, ['https://example.org/one']);
  assert.deepEqual(f.called.slice(3), ['one', 'two', 'three'].map(detail));
  const next = example(known, pages, updates, 4);
  assert.deepEqual(await next.run(), known);
  assert.equal(next.called.length, 3);
  assert.deepEqual(next.added, []);
});

test('BenchmarkList rejects a missing or swapped detail before emitting any candidate', async () => {
  const f = example(['older'], ['first', 'second'], [], 3, {
    [detail('first')]: item('first'),
    [detail('second')]: item('another'),
  });
  await assert.rejects(f.run, /Unexpected BenchmarkList detail/);
  assert.deepEqual(f.added, []);
});

test('BenchmarkList rejects incomplete indexes and malformed update identifiers', async () => {
  await assert.rejects(example(['older'], ['new'], [], 2, { '/sitemap-entities.xml': '<urlset>' }).run, /Incomplete BenchmarkList sitemap/);
  await assert.rejects(example(['older'], ['new'], ['../other'], 3).run, /Incomplete BenchmarkList updates/);
});

test('BenchmarkList checks the full list when the indexes miss a release and rejects partial exports', async () => {
  const path = '/api/v1/benchmarks.json';
  const entries = ['older', 'one', 'two'].map((id) => ({ id, name: id, links: { homepage: 'https://example.org/' + id } }));
  const f = example(['older'], ['one'], [], 3, { [path]: { benchmarks: entries } });
  assert.deepEqual(await f.run(), ['older', 'one', 'two']);
  assert.deepEqual(f.added, ['https://example.org/one', 'https://example.org/two']);
  await assert.rejects(example(['older'], ['one'], [], 3, { [path]: { benchmarks: entries.slice(0, 1) } }).run, /Incomplete BenchmarkList catalog/);
  await assert.rejects(example(['older'], ['one'], [], 3, { [path]: { benchmarks: entries.map(() => entries[0]) } }).run, /Duplicate BenchmarkList IDs/);
});

test('BenchmarkList records a first baseline without announcing every old benchmark', async () => {
  const benchmarks = [{ id: 'old', name: 'Old', links: { repository: 'https://example.org/old' } }];
  const f = example(undefined, [], [], 1, { '/api/v1/benchmarks.json': { benchmarks } });
  assert.deepEqual(await f.run(), ['old']);
  assert.deepEqual(f.called, ['/api/v1/manifest.json', '/api/v1/benchmarks.json']);
  assert.deepEqual(f.added, []);
});
