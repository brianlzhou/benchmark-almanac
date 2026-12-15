import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { Leaderboard, LeaderboardRow } from '../../leaderboards/types.ts';
import { newPosts, rowKey, snapshot } from '../../first-seen.ts';
import { withTerminalComparison } from './terminal-bench-comparison.ts';

function board(rows: LeaderboardRow[], version = '0'): Leaderboard {
  return {
    benchmark: 'terminal-bench-2-' + version, harnesses: 'system', reference: ['Terminus 2'],
    url: 'https://www.tbench.ai', feed: 'test', terms: 'test',
    async fetch() { return rows; },
  };
}

test('the Terminal-Bench comparison preserves more precise results for the same model and agent', async () => {
  const live = [
    { model: 'Claude Opus 4.6', harness: 'Claude Code', score: 58.04 },
    { model: 'GPT-5.3-Codex', harness: 'Codex', score: 73.27 },
    { model: 'GPT-5.4', harness: 'Codex CLI', score: 76.06 },
    { model: 'Gemini 3.1 Pro', harness: 'Gemini CLI', score: 63 },
    { model: 'Sonnet 4.6', harness: 'Claude Code', score: 51.9, models: ['Sonnet 4.6', 'Another'] },
  ];
  const b = withTerminalComparison(board(live));
  const rows = await b.fetch();
  assert.equal(b.sources?.comparison.published, '2026-05-06');
  assert.deepEqual(rows.slice(0, live.length), live);
  const extra = rows.filter(r => r.source === 'comparison');
  assert.equal(extra.length, 12);
  assert.ok(extra.some(r => r.model === 'GPT-5.4' && r.score === 76));
  assert.ok(extra.some(r => r.model === 'Gemini 3.1 Pro' && r.harness === 'Terminus 2' && r.score === 63));
  assert.ok(extra.some(r => r.model === 'Sonnet 4.6' && r.score === 51.9));
  assert.ok(extra.every(r => r.link === b.sources?.comparison.url && !r.date));
});

test('the Terminal-Bench comparison uses each edition’s own results and requires a valid live board', async () => {
  const b = board([{ model: 'unrelated', score: 68 }], '1');
  const rows = await withTerminalComparison(b).fetch();
  assert.equal(rows.length, 15);
  assert.equal(rows[1].score, 79.1);
  assert.equal(rows.at(-1)?.score, 36.9);
  assert.throws(() => withTerminalComparison(board([], '2')));
  assert.throws(() => withTerminalComparison({ ...b, reference: [] }));
  await assert.rejects(withTerminalComparison(board([])).fetch());
  await assert.rejects(withTerminalComparison(board([{ model: 'x', score: NaN }])).fetch());
});

test('dated historical tables never mask new live posts on the same board', () => {
  const b = withTerminalComparison(board([]));
  const boards = { [b.benchmark]: { sources: b.sources } };
  const catalog = [{ id: 'm' }];
  const before = snapshot({ boards, rows: [] }, catalog);
  const archive = (name: string): Parameters<typeof snapshot>[0]['rows'][number] =>
    [b.benchmark, name, 'May 2026 comparison', 'Codex CLI', 76, null, null, null, null, { source: 'comparison' }];
  const after = snapshot({
    boards,
    rows: [archive('m'), [b.benchmark, 'm', 'new', 'Codex CLI']],
    others: Array.from({ length: 6 }, (_, i) => archive('other' + i)),
  }, catalog);
  const live = rowKey(b.benchmark, 'm', 'new', 'Codex CLI');
  assert.deepEqual(newPosts(before, after, new Set()), { rows: [live], boards: [], mass: [] });
  assert.deepEqual(newPosts(before, after, new Set([live])).rows, []);
});
