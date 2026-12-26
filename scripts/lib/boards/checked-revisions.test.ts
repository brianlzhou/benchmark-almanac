import test from 'node:test';
import assert from 'node:assert/strict';
import { checkedArticleRows } from './checked-arxiv-article.ts';
import chat from '../../leaderboards/chatbench.ts';
import mirage from '../../leaderboards/mirage-bench-rag.ts';
import wtu from '../../leaderboards/wtu-eval.ts';
import kat from '../../leaderboards/kat-code-bench-kuaishou.ts';
import uve from '../../leaderboards/uve-bench-single-video-rating.ts';
import aot from '../../leaderboards/aotbench.ts';
import cseo from '../../leaderboards/c-seo-bench.ts';
import comt from '../../leaderboards/comt.ts';
import cite from '../../leaderboards/l-citeeval.ts';
import logics from '../../leaderboards/logicsparsingbench.ts';
import privaci from '../../leaderboards/privaci-bench.ts';
import sheetrm from '../../leaderboards/sheetrm.ts';
import unsatz from '../../leaderboards/unsatz.ts';
import tts from '../../leaderboards/mmcbench-text-to-speech.ts';
import t2i from '../../leaderboards/mmcbench-text-to-image.ts';
import i2t from '../../leaderboards/mmcbench-image-to-text.ts';

test('Fixed comparisons use the exact reviewed article revisions', async t => {
  const records = [
    [chat, '2504.07114v2'], [mirage, '2410.13716v2'], [wtu, '2407.12823v1'],
    [kat, '2607.05471v1'], [uve, '2503.09949v4'],
    [aot, '2506.03340v2'], [cseo, '2506.11097v3'], [comt, '2412.12932v3'],
    [cite, '2410.02115v2'], [logics, '2509.19760v1'], [privaci, '2502.17041v2'],
    [sheetrm, '2403.03636v3'],
    [tts, '2401.11943v1'], [t2i, '2401.11943v1'], [i2t, '2401.11943v1'],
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

test('SheetRM and Unsatz reject changed sources before returning scores', async t => {
  let time = Date.now();
  t.mock.method(Date, 'now', () => time += 20_000);
  const requests: string[] = [];
  t.mock.method(globalThis, 'fetch', async (url: string) => {
    requests.push(String(url));
    return new Response('<article><figure id="S4.T3" class="ltx_table"><table><tr><td>Changed</td></tr></table></figure></article>');
  });
  assert.equal(unsatz.url, 'https://arxiv.org/html/2611.03713v2');
  assert.equal(unsatz.feed, unsatz.url);
  await assert.rejects(sheetrm.fetch(), /changed arXiv article/);
  await assert.rejects(unsatz.fetch(), /changed Unsatz table S4\.T3/);
  assert.deepEqual(requests, [sheetrm.feed, unsatz.feed]);
});
