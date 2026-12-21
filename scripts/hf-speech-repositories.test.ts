import assert from 'node:assert/strict';
import test from 'node:test';
import { newPosts, rowKey, snapshot } from './first-seen.ts';
import board from './leaderboards/hf-speech-bench.ts';
import { exactModelResolver } from './lib/models.ts';

type Scores = Parameters<typeof snapshot>[0];
type Row = Scores['rows'][number];
const id = board.benchmark;
const url = 'https://huggingface.co/';
const model = 'whisper-base', repo = 'another/whisper-base', run = '2026-11-20', released = '2022-09-21';
const catalog = [{ id: model, released, card: url + 'openai/' + model }];
const source = { url: board.url, feed: board.feed };
const parts = { clean: 5, other: 9 };
const listed = (name: string): Row =>
  [id, model, null, null, 7, released, null, null, parts, { link: url + name, run, open: true }];
const original = listed('openai/' + model), duplicate = listed(repo);
const restored: Row = [id, repo, null, null, 7, run, null, null, parts, { link: url + repo, open: true }];
const view = (rows: Row[], others: Row[] = [], page = source) =>
  snapshot({ boards: { [id]: page }, rows, others }, catalog);

test('Speech Bench records the Hub owner even when two model cards report identical values', async t => {
  const names = ['openai/' + model, repo, ...Array.from({ length: 98 }, (_, i) => 'owner' + i + '/' + model)];
  const results = ['clean', 'other'].map((config, i) => ({ dataset: { type: 'librispeech_asr', config },
    metrics: [{ type: 'wer', value: i === 0 ? 5 : 9 }] }));
  t.mock.method(globalThis, 'fetch', async () => Response.json(names.map(id => ({
    id, createdAt: run, cardData: { 'model-index': [{ results }] },
  }))));
  const rows = await board.fetch();
  const exact = exactModelResolver(catalog);
  assert.equal(rows.length, names.length);
  assert.deepEqual(rows.map(r => r.model), names);
  assert.deepEqual(rows.map(r => r.link), names.map(name => url + name));
  assert.deepEqual(rows.filter(r => exact(r.model)).map(r => r.model), ['openai/' + model]);
  names.push(repo);
  await assert.rejects(board.fetch(), /duplicate configuration/);
  names[100] = 'whisper-base';
  await assert.rejects(board.fetch(), /Invalid Speech Bench repository/);
});

test('restoring an existing Speech Bench repository preserves its original measurement and date', () => {
  const prev = view([duplicate, original]);
  const post = (before: typeof prev, after: typeof prev) => newPosts(before, after, new Set()).rows;
  const key = [rowKey(id, '~' + repo, null, null)];
  assert.deepEqual(post(prev, view([original], [restored])), []);
  assert.deepEqual(post(view([original]), view([original], [restored])), key);
  assert.deepEqual(post(view([original, duplicate, duplicate]), view([original], [restored])), key);
  assert.deepEqual(post(view([original, listed('other/' + model)]), view([original], [restored])), key);
  assert.deepEqual(post(prev, view([original], [restored], { ...source, feed: 'https://example.org/' })), key);
  for (const [i, value] of [[4, 6], [5, '2026-12-02'], [8, { clean: 6, other: 8 }],
    [9, { link: url + repo, open: false }]] as const) {
    const changed: Row = [...restored];
    changed[i] = value;
    assert.deepEqual(post(prev, view([original], [changed])), key);
  }
});
