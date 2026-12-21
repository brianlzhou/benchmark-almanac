import test from 'node:test';
import assert from 'node:assert/strict';
import vicuna from '../../leaderboards/vicuna-bench.ts';

test('Vicuna requires one complete, unchanged evaluation report', async t => {
  const article = '<article><table><tr><td>ChatGPT</td><td>693.0</td><td>638.0</td></tr></table></article>';
  let html = '';
  t.mock.method(globalThis, 'fetch', async () => new Response(html));
  for (html of ['', article, article + article, article.replace('693.0', '693.1')]) {
    await assert.rejects(vicuna.fetch(), /Vicuna evaluation/);
  }
});
