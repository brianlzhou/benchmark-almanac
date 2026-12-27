import assert from 'node:assert/strict';
import test from 'node:test';
import { newPosts, snapshot } from './first-seen.ts';
import { dedicatedHarnessSystem, entryDedupKey } from '../src/lib/board-entries.ts';
import board from './leaderboards/hle-vl.ts';

const id = 'hle-vl';
const { url, feed } = board;
type Scores = Parameters<typeof snapshot>[0];
type Row = Scores['rows'][number];
const corrections = [
  ['gemini-2-5-flash-sep-2025', 'Gemini-2.5-flash', 'Direct Inference', 4.9],
  ['gemini-2-5-flash-sep-2025', 'Gemini-2.5-flash', 'RAG Workflow', 11.4],
  ['gpt-4o-mar-2025', 'GPT-4o', 'Direct Inference', 6.5],
  ['gpt-4o-mar-2025', 'GPT-4o', 'RAG Workflow', 12.3],
  ['gemini-2-5-pro-jun-2025', 'Gemini-2.5-Pro', 'Reasoning Model', 15.8],
] as const;

test('HLE-VL keeps only identified releases and distinguishes methods for the same model name', () => {
  assert.equal(board.aliasesOnly, true);
  assert.equal(board.aliases['Claude-3.7-Sonnet'], 'claude-3-7-sonnet');
  const keys = new Set<string>();
  for (const [, name, harness] of corrections) {
    assert.equal(Object.hasOwn(board.aliases, name), false);
    const system = dedicatedHarnessSystem({ id }, harness, [name], board.showUnlistedHarness);
    assert.equal(system, harness);
    keys.add(entryDedupKey({ model: '', name, system, harness }, { id }));
  }
  assert.equal(keys.size, corrections.length);
  assert.equal(dedicatedHarnessSystem({ id }, 'WebWatcher-32B', ['WebWatcher-32B'], board.showUnlistedHarness), undefined);
});

test('correcting WebWatcher snapshots preserves first-seen history only for the same results', () => {
  for (const [model, label, harness, score] of corrections) {
    const view = (rows: Row[], others: Row[], source = feed) =>
      snapshot({ boards: { [id]: { url, feed: source } }, rows, others }, [{ id: model }]);
    const before: Row = [id, model, null, harness, score, '2025-09-25', null, null, { Math: 1 }, { trials: 3 }];
    const after: Row = [id, label, null, harness, score, null, null, null, { Math: 1 }, { trials: 3 }];
    const old = view([before], []);
    const added = (r: Row, source = feed) => newPosts(old, view([], [r], source), new Set<string>()).rows.length;
    assert.equal(added(after), 0);
    assert.equal(added(after, feed + 'v4'), 1);
    for (const [index, value] of [[1, 'Other'], [2, 'high'], [3, 'another method'], [4, 0],
      [5, '2025-08-07'], [8, { Math: 0 }], [9, { trials: 2 }]] as const) {
      assert.equal(added(after.with(index, value) as Row), 1);
    }
  }
});
