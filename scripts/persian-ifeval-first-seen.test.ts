import assert from 'node:assert/strict';
import test from 'node:test';
import { newPosts, rowKey, snapshot, updateLedger, type Ledger } from './first-seen.ts';

const id = 'persian-ifeval', url = 'https://mcinext-mizan-llm-leaderboard.hf.space/';
const feed = 'https://huggingface.co/spaces/MCINext/mizan-llm-leaderboard/raw/main/leaderboard/boards_data/ifeval.jsonl';
type Row = Parameters<typeof snapshot>[0]['rows'][number];
const muse = 'muse-glimmer-1-5', mini = 'gpt-5-mini';
const snap = (rows: Row[], source = feed) => snapshot({ boards: { [id]: { url, feed: source } }, rows },
  [{ id: muse, released: '2026-12-18' }, { id: mini, released: '2025-08-07' }]);
const metrics = Object.fromEntries(Array.from({ length: 19 }, (_, i) => ['part' + i, i]));
const ledger = (model: string): Ledger => ({ about: '', since: '2026-11-08', updated: '2026-12-23', columns: [], boards: {},
  rows: [[id, model, 'Thinking', null, '2026-12-20']] });

test('Persian IFEval keeps the previous Muse date only on the identical low effort result', () => {
  const original: Row = [id, muse, 'Thinking', null, 92.22, '2026-12-18', null, null, metrics, { params: 30 }];
  const low: Row = [...original], high: Row = [...original];
  low[2] = 'low reasoning';
  high[2] = 'high reasoning';
  high[4] = 94.27;
  const book = ledger(muse), prev = snap([original]), next = snap([low, high]);
  assert.deepEqual(updateLedger(book, prev, next, '2026-12-24').rows, [rowKey(id, muse, high[2], null)]);
  assert.deepEqual(book.rows.slice(1), [[id, muse, low[2], null, '2026-12-20'], [id, muse, high[2], null, '2026-12-24']]);
  assert.deepEqual(updateLedger(book, prev, next, '2026-12-25').rows, []);
  const changed: Row = [...low], different: Row = [...low];
  changed[8] = { ...metrics, part1: 0 };
  different[4] = 94.27;
  for (const candidate of [snap([changed]), snap([different]), snap([low], 'another feed'), snap([low, low]), snap([original, low])])
    assert.deepEqual(newPosts(prev, candidate, new Set()).rows, [rowKey(id, muse, low[2], null)]);
});

test('Persian IFEval can distinguish an old GPT pair without donating its shared date', () => {
  const a: Row = [id, mini, 'Thinking', null, 91.04, '2025-08-07', null, null, metrics];
  const b: Row = [...a], specific: Row = [...a];
  b[4] = specific[4] = 85.61;
  specific[2] = 'minimal reasoning';
  const book = ledger(mini), prev = snap([a, b]);
  assert.deepEqual(updateLedger(book, prev, snap([a, specific]), '2026-12-24').rows, []);
  assert.equal(book.rows.length, 1);
  const changed: Row = [...a];
  changed[4] = 92;
  for (const next of [snap([specific]), snap([changed, specific]), snap([a, a, specific])])
    assert.deepEqual(newPosts(prev, next, new Set()).rows, [rowKey(id, mini, specific[2], null)]);
});
