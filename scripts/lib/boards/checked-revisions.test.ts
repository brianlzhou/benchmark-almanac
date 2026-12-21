import test from 'node:test';
import assert from 'node:assert/strict';
import { checkedArticleRows } from './checked-arxiv-article.ts';
import chat from '../../leaderboards/chatbench.ts';
import mirage from '../../leaderboards/mirage-bench-rag.ts';
import wtu from '../../leaderboards/wtu-eval.ts';
import kat from '../../leaderboards/kat-code-bench-kuaishou.ts';
import uve from '../../leaderboards/uve-bench-single-video-rating.ts';

test('The five fixed comparisons use the exact reviewed article revisions', async t => {
  const records = [
    [chat, '2504.07114v2'], [mirage, '2410.13716v2'], [wtu, '2407.12823v1'],
    [kat, '2607.05471v1'], [uve, '2503.09949v4'],
  ] as const;
  for (const [board, version] of records) {
    assert.equal(board.feed, 'https://arxiv.org/html/' + version);
    assert.equal(board.url, 'https://arxiv.org/abs/' + version);
  }
  const net = t.mock.method(globalThis, 'fetch', async () => new Response('<article>changed protocol</article>'));
  await assert.rejects(checkedArticleRows('https://arxiv.org/html/2504.07114', '', []), /revision/);
  assert.equal(net.mock.callCount(), 0);
  await assert.rejects(chat.fetch(), /changed arXiv article/);
  assert.equal(net.mock.callCount(), 1);
});
