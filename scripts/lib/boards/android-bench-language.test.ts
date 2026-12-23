import assert from 'node:assert/strict';
import test from 'node:test';
import { androidBenchTable, ANDROID_PAGE } from '../../leaderboards/android-bench-2-0.ts';

const table = (name: string, score: string) =>
  '<table><tr><th>' + name + '</th><th>' + score + '</th></tr><tr><td>Test</td><td>80</td></tr></table>';
const v1 = table('Model', 'Score (%)');
const v2 = table('Model - Agent', 'Pass rate (%)');

test('Android Bench requests English and keeps the editions separate', async t => {
  let page = '<html lang="en">' + v2 + v1 + '</html>';
  t.mock.method(globalThis, 'fetch', async (url: string, init: RequestInit) => {
    assert.equal(url, ANDROID_PAGE + '?hl=en');
    assert.equal(new Headers(init.headers).get('Accept-Language'), 'en');
    return new Response(page);
  });
  assert.equal((await androidBenchTable(/^Model$/, /^Score/)).head[1], 'Score (%)');
  assert.equal((await androidBenchTable(/^Model - Agent/, /^Pass rate/)).head[1], 'Pass rate (%)');
  page = page.replace('lang="en"', 'lang="bn-x-mtfrom-en"');
  await assert.rejects(androidBenchTable(/^Model$/, /^Score/), /English/);
});

test('Android Bench rejects an absent, repeated or incomplete table', async () => {
  for (const bad of [v2, v1 + v1, v1.replace('<td>80</td>', '')]) {
    await assert.rejects(androidBenchTable(/^Model$/, /^Score/, bad), /Android Bench/);
  }
});
