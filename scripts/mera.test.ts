import assert from 'node:assert/strict';
import test from 'node:test';
import board from './leaderboards/mera.ts';

test('MERA distinguishes repeated Mistral submissions by the published link, independent of score order', async t => {
  const submission = (id: number, score: number) => ({
    id, name: 'Mistral-7B-Instruct-v0.3', link: 'https://mera.a-ai.ru/ru/text/submits/' + id,
    score, measurement_method: 'generative-scoring', used_chat_template: true, measurement_type: [], data: {},
  });
  const first = submission(11257, 0.348), second = submission(11258, 0.358), third = submission(11259, 0.339);
  const other = { ...submission(123, 0.4), name: 'Another model' };
  const rows = [first, second, third, other];
  const padding = Array.from({ length: 629 }, () => ({ is_human: true }));
  t.mock.method(globalThis, 'fetch', async () => new Response(
    'const tasks = [{"title":"Task"}];\nconst submits = ' + JSON.stringify([...padding, ...rows]) + ';',
  ));
  const mode = 'generative-scoring, chat template';
  for (const order of [rows, rows.toReversed()]) {
    rows.splice(0, rows.length, ...order);
    assert.deepEqual((await board.fetch()).map(r => [r.score, r.link, r.setting]),
      rows.map(r => [r.score, r.link, r === other ? mode : mode + ', submission ' + r.id]));
  }
  for (const ambiguous of [second, { ...first, link: second.link }, submission(0, 0.348)]) {
    rows.splice(0, rows.length, ambiguous, second, third, other);
    await assert.rejects(board.fetch(), /Ambiguous MERA submission/);
  }
});
