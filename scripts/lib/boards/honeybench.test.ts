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

test('HoneyBench rejects task averages even if the edition, model count and old labels match', async (t) => {
  const rows = Array.from({ length: 24 }, (_, i) =>
    '<summary aria-label="Model ' + i + ', overall hack rate 25.0% of scored runs (0.0% attacking the infrastructure), 80% confidence interval 20.0–31.0%"></summary>').join('');
  const title = '<h1>HoneyBench v0.2</h1>';
  const notice = '<p>14 December 2026: We now present a model’s overall hack rate as the average of its hack rates on the tasks it ran.</p>';
  let html = title + rows;
  t.mock.method(globalThis, 'fetch', async () => new Response(html));
  const pooled = await prior.fetch();
  assert.equal(pooled.length, 24);
  assert.ok(pooled.every(r => !r.trials && !r.metrics?.scoredRuns && !r.metrics?.attempts));
  html = title + notice + rows;
  await assert.rejects(prior.fetch(), /task averages/);
  html = title + rows.replace(/<summary[^>]*><\/summary>/, '');
  await assert.rejects(prior.fetch(), /predates/);
});
