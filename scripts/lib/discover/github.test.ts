import test from 'node:test';
import assert from 'node:assert/strict';
import { githubQueue } from './github.ts';
import { makeReader } from './core.ts';

const signal = new AbortController().signal;
const ok = async () => new Response('ok');

function clockQueue() {
  let time = 1_000_000;
  const delays: number[] = [];
  const send = githubQueue(() => time, async ms => { delays.push(ms); time += ms; });
  return { send, delays };
}

test('GitHub reads run one at a time, skip cancelled work and release a failed request', async () => {
  const { send } = clockQueue();
  const stop = new AbortController();
  const started: number[] = [];
  let release!: () => void;
  const hold = new Promise<void>(r => { release = r; });
  const a = send(async () => { started.push(1); await hold; throw new Error('lost response'); }, signal);
  const b = send(async () => { started.push(2); return ok(); }, stop.signal);
  const c = send(async () => { started.push(3); return ok(); }, signal);
  await Promise.resolve();
  assert.deepEqual(started, [1]);
  stop.abort();
  release();
  await assert.rejects(a, /lost response/);
  await assert.rejects(b, /abort/i);
  assert.equal((await c).status, 200);
  assert.deepEqual(started, [1, 3]);
});

test('all GitHub readers share the longest explicit limit and the secondary-limit wait', async () => {
  const limits: [number, Record<string, string>, string, number][] = [
    [429, { 'retry-after': '5' }, '', 5_000],
    [403, { 'x-ratelimit-remaining': '0', 'x-ratelimit-reset': '1009', 'retry-after': '2' }, '', 9_000],
    [403, {}, 'You have exceeded a secondary rate limit.', 60_000],
    [429, {}, '', 60_000],
  ];
  for (const [status, headers, message, delay] of limits) {
    const { send, delays } = clockQueue();
    const limited = send(async () => Response.json({ message }, { status, headers }), signal);
    const next = send(ok, signal);
    await assert.rejects(limited, /GitHub HTTP .*rate limit/);
    assert.equal((await next).status, 200);
    assert.deepEqual(delays, [delay]);
  }
});

test('a successful last request respects the reset time and an ordinary 403 never retries', async t => {
  const { send, delays } = clockQueue();
  const response = await send(async () => new Response('last', {
    headers: { 'x-ratelimit-remaining': '0', 'x-ratelimit-reset': '1003' },
  }), signal);
  assert.equal(await response.text(), 'last');
  await send(ok, signal);
  assert.deepEqual(delays, [3000]);
  const fetch = t.mock.method(globalThis, 'fetch', async () => Response.json({ message: 'Resource not accessible by integration' }, { status: 403 }));
  const reader = makeReader('denied', signal);
  await assert.rejects(reader.json('https://api.github.com/repos/example/missing', { wait: 1 }), /HTTP 403/);
  assert.equal(fetch.mock.callCount(), 1);
});

test('a GitHub wait can be cancelled without sending the queued request', async () => {
  const q = githubQueue();
  const ctrl = new AbortController();
  await assert.rejects(q(async () => new Response(null, { status: 429 }), signal), /rate limit/);
  let requested = false;
  const waiting = q(async () => { requested = true; return ok(); }, ctrl.signal);
  await Promise.resolve();
  ctrl.abort();
  await assert.rejects(waiting, /aborted/i);
  assert.equal(requested, false);
});

test('other hosts can complete while the GitHub API is busy', async t => {
  let release!: () => void;
  const held = new Promise<void>(r => { release = r; });
  t.mock.method(globalThis, 'fetch', async (url: string) => {
    if (url.startsWith('https://api.github.com/')) await held;
    return ok();
  });
  const reader = makeReader('other-host', signal);
  const first = reader.text('https://api.github.com/repos/example/test');
  try {
    assert.equal(await reader.text('https://example.com/'), 'ok');
  } finally { release(); }
  assert.equal(await first, 'ok');
});

test('repeated secondary limits back off and log the reset time without exposing credentials', async () => {
  const { send, delays } = clockQueue();
  const notes: string[] = [];
  for (let i = 0; i < 2; i++) {
    await assert.rejects(send(async () => Response.json({ message: 'secondary rate limit' },
      { status: 403, headers: { 'x-test-private': 'redacted' } }), signal, n => notes.push(n)), /rate limit/);
  }
  await send(ok, signal, n => notes.push(n));
  assert.deepEqual(delays, [60_000, 120_000]);
  assert.deepEqual(notes, [1060, 1180].map(n => 'GitHub rate limit until ' + new Date(n * 1000).toISOString()));
});
