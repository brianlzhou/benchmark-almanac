import { test } from 'node:test';
import assert from 'node:assert/strict';
import { makeReader, seen } from './core.ts';
import { inspectEvals, lighteval, vlmevalkit, euroeval, awesomeAiBenchmarks } from './registries.ts';

function example(id: string) {
  const r = makeReader(id, new AbortController().signal);
  const added: string[] = [];
  r.add = x => { added.push(x.url); };
  return { r, added };
}

test('a failed or empty task directory cannot replace either combined registry baseline', async t => {
  for (const [name, scan] of [['lighteval', lighteval], ['inspect', inspectEvals]] as const) {
    const old = seen[name];
    seen[name] = ['keep'];
    t.after(() => { if (old) seen[name] = old; else delete seen[name]; });
    for (const fail of [false, true]) {
      const { r, added } = example(name);
      r.json = async <T>(url: string) => {
        if (url.includes('multilingual') || url.endsWith('register')) {
          if (fail) throw new Error('HTTP 403');
          return [] as T;
        }
        return [{ name: 'another_task', type: 'dir' }] as T;
      };
      await assert.rejects(scan(r), fail ? /403/ : /empty task directory/);
      r.close(false);
      assert.deepEqual(added, []);
      assert.deepEqual(seen[name], ['keep']);
    }
  }
});

test('a failed source file or README cannot commit part of a list', async () => {
  for (const [name, scan] of [['euroeval', euroeval], ['awesomeAiBenchmarks', awesomeAiBenchmarks]] as const) {
    const { r, added } = example(name);
    const old = seen[name];
    r.json = async <T>() => ['one', 'two'].map(n => ({ type: 'file', name: n + '.py', download_url: 'https://example.org/' + n })) as T;
    r.text = async (url) => {
      if (url.endsWith('two') || url.includes('zhangxjohn')) throw new Error('HTTP 403');
      return name === 'euroeval' ? 'DatasetConfig(\n    name="example",\n)' : '[ExampleBench](https://example.org/paper)';
    };
    await assert.rejects(scan(r), /403/);
    r.close(false);
    assert.deepEqual(added, []);
    assert.equal(seen[name], old);
  }
});

test('VLMEvalKit leaves deferred additions for the next scan', async t => {
  const previous = seen.vlmevalkit;
  t.after(() => { if (previous) seen.vlmevalkit = previous; else delete seen.vlmevalkit; });
  seen.vlmevalkit = ['known.py'];
  const entries = ['known.py', ...Array.from({ length: 23 }, (_, n) => 'bench' + n + '.py')];
  for (const count of [20, 3, 0]) {
    const { r, added } = example('vlmevalkit');
    r.json = async <T>() => entries.map(name => ({ type: 'file', name })) as T;
    r.text = async () => 'class NewBench(Base):';
    await vlmevalkit(r);
    r.close(true);
    assert.equal(added.length, count);
  }
  assert.deepEqual(seen.vlmevalkit, entries);
});
