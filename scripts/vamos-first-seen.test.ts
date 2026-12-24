import assert from 'node:assert/strict';
import test from 'node:test';
import { newPosts, rowKey, snapshot, updateLedger, type Ledger } from './first-seen.ts';

const id = 'vamos-index', url = 'https://veris.ai/leaderboard/vamos-index';
type Row = Parameters<typeof snapshot>[0]['rows'][number];

test('VAmoS keeps a prior publication date only for the reviewed relabel of the same observation', () => {
  const model = 'gemini-live-duplex-1', released = '2026-12-16';
  const snap = (rows: Row[], feed = url) => snapshot({ boards: { [id]: { url, feed } }, rows }, [{ id: model, released }]);
  const a: Row = [id, model, 'default', null, 293, released, null, null, { debt: 197, billing: 516, banking: 334 }, { trials: 3 }];
  const b: Row = [...a];
  b[2] = 'Medium (default)';
  const book: Ledger = { about: '', since: '2026-11-08', updated: '2026-12-23', columns: [], boards: {},
    rows: [[id, model, 'default', null, '2026-12-17']] };
  assert.deepEqual(updateLedger(book, snap([a]), snap([b]), '2026-12-24').rows, []);
  assert.deepEqual(book.rows[1], [id, model, b[2], null, '2026-12-17']);
  const score: Row = [...b], metrics: Row = [...b], trials: Row = [...b];
  score[4] = 294;
  metrics[8] = { debt: 197, billing: 516, banking: 333 };
  trials[9] = { trials: 2 };
  for (const next of [snap([score]), snap([metrics]), snap([trials]), snap([b], 'another feed'), snap([a, b]), snap([b, b])])
    assert.deepEqual(newPosts(snap([a]), next, new Set()).rows, [rowKey(id, model, b[2], null)]);
});
