import { test, type TestContext } from 'node:test';
import assert from 'node:assert/strict';
import { FROM, makeReader, seen } from './core.ts';
import { hfBenchmarkResults } from './registries.ts';

const list = 'https://huggingface.co/api/datasets?filter=benchmark&sort=createdAt&direction=-1&limit=1000';
const row = (id: string, createdAt = FROM) => ({ id, createdAt });
const page = (rows: unknown, next?: string) => Response.json(rows, next ? { headers: { link: '<' + next + '>; rel="next"' } } : {});
const results = '| Claude Opus 5.5 | 1 |\n| GPT-6.1 Terra | 2 |\n| Claude Haiku 5.5 | 3 |';

function setup(t: TestContext, history?: string[]) {
  const old = seen.hfBenchmarkResults;
  t.after(() => { if (old) seen.hfBenchmarkResults = old; else delete seen.hfBenchmarkResults; });
  if (history) seen.hfBenchmarkResults = history;
  else delete seen.hfBenchmarkResults;
  // Keep the models in the fixture inside the reader's 550-day window.
  t.mock.timers.enable({ apis: ['Date'], now: Date.UTC(2026, 11, 18) });
  const requests: string[] = [], added: string[] = [];
  const replies = new Map<string, Response>();
  t.mock.method(globalThis, 'fetch', async (url: string) => {
    requests.push(url);
    return replies.get(url)?.clone() ?? new Response('', { status: 404 });
  });
  function card(id: string, body: string) {
    replies.set('https://huggingface.co/datasets/' + id + '/raw/main/README.md', new Response(body));
  }
  async function run() {
    requests.length = added.length = 0;
    const r = makeReader('hf-benchmark-results', new AbortController().signal);
    r.add = c => { added.push(c.title); };
    try {
      await hfBenchmarkResults(r);
      r.close(true);
      return r.tally;
    } catch (e) {
      r.close(false);
      throw e;
    }
  }
  return { run, requests, replies, card, added };
}

test('HF retries missing and unreadable cards without repeating completed work', async t => {
  const { run, requests, replies, card, added } = setup(t, ['org/known']);
  const ids = ['org/known', 'org/missing', 'org/empty', 'org/html', 'org/plain', 'org/good', 'org/set-results'];
  replies.set(list, page(ids.map(id => row(id))));
  card('org/empty', ' \n');
  card('org/html', '<!DOCTYPE html><html>Service unavailable</html>');
  card('org/plain', 'A dataset without a results table.');
  card('org/good', results);
  const tally = await run();
  assert.deepEqual(added, ['org/good']);
  assert.deepEqual(new Set(seen.hfBenchmarkResults), new Set(['org/known', 'org/plain', 'org/good', 'org/set-results']));
  assert.match(tally.notes.join(' '), /deferred 3/);
  assert.equal(requests.length, 6);
  card('org/missing', results);
  card('org/empty', results);
  card('org/html', 'No models in this card.');
  await run();
  assert.deepEqual(added, ['org/missing', 'org/empty']);
  assert.deepEqual(seen.hfBenchmarkResults, ids);
  assert.equal(requests.length, 4);
  await run();
  assert.deepEqual(requests, [list]);
});

test('HF follows a cursor until the window ends and reads each new card once on the first run', async t => {
  const { run, requests, replies, card, added } = setup(t);
  const next = list + '&cursor=a%2Fb';
  replies.set(list, page([row('org/first')], next));
  replies.set(next, page([row('org/first'), row('org/second'), row('org/old', '2000-01-01')], list + '&cursor=unused'));
  card('org/first', results);
  card('org/second', results);
  await run();
  assert.deepEqual(requests.slice(0, 2), [list, next]);
  assert.deepEqual(added, ['org/first', 'org/second']);
  assert.deepEqual(seen.hfBenchmarkResults, added);
});

test('HF preserves the previous list when a page fails, repeats or contains an invalid row', async t => {
  const { run, requests, replies, added } = setup(t, ['org/keep']);
  const next = list + '&cursor=page2';
  for (const invalid of [page(null), page([]), page([null]), page([row('invalid')]), page([row('org/../x')]),
    page([row('org/x', '2000-01-01'), row('org/y')]), page([row('org/x', 'bad')]), page([row('org/x', '2026-02-31')]), new Response('', { status: 403 }),
    page([row('org/x')], next), page([row('org/x')], '?page=2'), page([row('org/x')], 'https://other.example/api/datasets?cursor=abc')]) {
    replies.set(list, page([row('org/new')], next));
    replies.set(next, invalid);
    await assert.rejects(run);
    assert.deepEqual(requests, [list, next]);
    assert.deepEqual(added, []);
    assert.deepEqual(seen.hfBenchmarkResults, ['org/keep']);
  }
});

test('HF rejects a full page with no continuation before reading cards', async t => {
  const { run, replies, requests } = setup(t, ['org/keep']);
  replies.set(list, page(Array.from({ length: 1000 }, (_, i) => row('lab/eval-' + i))));
  await assert.rejects(run, /Incomplete/);
  assert.deepEqual(requests, [list]);
  assert.deepEqual(seen.hfBenchmarkResults, ['org/keep']);
});

test('HF keeps the last successful window when the reader stops during a card request', async t => {
  const { replies } = setup(t, ['lab/known']);
  replies.set(list, page([row('lab/known'), row('lab/unread')]));
  const controller = new AbortController();
  const r = makeReader('hf-benchmark-results', controller.signal);
  r.text = async () => {
    controller.abort(new Error('stopped by reader timeout'));
    throw controller.signal.reason;
  };
  await assert.rejects(hfBenchmarkResults(r), /stopped by reader timeout/);
  r.close(false);
  assert.deepEqual(seen.hfBenchmarkResults, ['lab/known']);
  assert.equal(r.tally.read, 0);
});
