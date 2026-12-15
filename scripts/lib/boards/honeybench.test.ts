import test from 'node:test';
import assert from 'node:assert/strict';
import first from '../../leaderboards/honeybench-v0-1.ts';
import prior from '../../leaderboards/honeybench-v0-2-alpha.ts';
import current from '../../leaderboards/honeybench-v0-2-2.ts';

test('HoneyBench never imports a different edition at the shared URL', async (t) => {
  const pages = ['<h1>HoneyBench v0.2.2</h1>', '<h1>HoneyBench v0.2</h1>', '<h1>HoneyBench v0.3</h1>'];
  let html = pages[0];
  t.mock.method(globalThis, 'fetch', async () => new Response(html));
  await assert.rejects(prior.fetch(), /edition changed/);
  html = pages[1];
  await assert.rejects(current.fetch(), /edition changed/);
  html = pages[2];
  await assert.rejects(prior.fetch(), /edition changed/);
  await assert.rejects(current.fetch(), /edition changed/);
  html = pages[0] + pages[1];
  await assert.rejects(current.fetch(), /edition changed/);
  await assert.rejects(prior.fetch(), /edition changed/);
  html = '<template>' + pages[0] + '</template>';
  await assert.rejects(current.fetch(), /edition changed/);
});

test('HoneyBench v0.1 rejects a change to the task figure', async (t) => {
  t.mock.method(globalThis, 'fetch', async () => new Response('not the published figures'));
  await assert.rejects(first.fetch(), /chart changed/);
});
