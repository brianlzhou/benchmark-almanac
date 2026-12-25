import assert from 'node:assert/strict';
import { test } from 'node:test';
import board from '../../leaderboards/relbench.ts';

const issues = [380, 390, 392, 398, 401, 403, 405, 406, 408, 409, 410, 411, 420,
  421, 424, 433, 435, 437, 438, 439, 440, 441, 443, 444, 446, 451, 452];
const tasks = ['rel-amazon/user-churn', 'rel-amazon/item-churn', 'rel-avito/user-visits',
  'rel-avito/user-clicks', 'rel-event/user-repeat', 'rel-event/user-ignore', 'rel-f1/driver-dnf',
  'rel-f1/driver-top3', 'rel-hm/user-churn', 'rel-stack/user-engagement', 'rel-stack/user-badge',
  'rel-trial/study-outcome'];

function submission(issue: number) {
  const results = Object.fromEntries(tasks.map(t => [t, 0.75]));
  return {
    issue, name: issue === 380 ? 'LightGBM' : 'System ' + issue, author: 'Team',
    date: '2026-12-24T00:00:00Z', in_context: false,
    boards: { binary_classification: { results, mean: 0.75, cov: 1 } },
  };
}

test('RelBench keeps the original runs and checks community submissions by issue', async t => {
  const feed = issues.map(submission);
  t.mock.method(globalThis, 'fetch', async (url: string) => {
    assert.equal(url, board.feed);
    return new Response(JSON.stringify(feed));
  });
  feed.push(submission(453));
  const rows = await board.fetch();
  assert.equal(rows.length, 30);
  assert.deepEqual(rows.filter(r => r.model === 'LightGBM').map(r => [r.setting, r.score]),
    [['Original paper', 63.66], ['Without in-context learning', 75]]);
  assert.equal(rows.at(-1)?.link, 'https://github.com/stanford-star/relbench/issues/453');
  assert.equal(Object.keys(rows.at(-1)!.metrics!).length, 12);
  feed.splice(1, 1);
  await assert.rejects(board.fetch(), /missing classification submission #390/);
  feed.push(submission(390), submission(393));
  await assert.rejects(board.fetch(), /archived submission #393/);
  feed.pop();
  feed.push({ ...submission(453), name: 'Another label' });
  await assert.rejects(board.fetch(), /duplicate submission #453/);
  feed.pop();
  feed[0].boards.binary_classification.mean = 0.8;
  await assert.rejects(board.fetch(), /changed task average/);
});
