import assert from 'node:assert/strict';
import { test } from 'node:test';
import { newPosts, rowKey, snapshot, updateLedger, type Ledger } from './first-seen.ts';

type Scores = Parameters<typeof snapshot>[0];
type Row = Scores['rows'][number];
const web = 'webdev-arena', boxing = 'llmboxing';
const feeds = {
  [web]: {
    url: 'https://arena.ai/leaderboard/code/webdev',
    feed: 'https://web.archive.org/web/20251110135151id_/https://webdev.lmarena.ai/leaderboard',
  },
  [boxing]: {
    url: 'https://web.archive.org/web/2023/https://llmboxing.com/leaderboard',
    feed: 'https://web.archive.org/web/20231225081704/https://llmboxing.com/leaderboard',
  },
};
const catalog = [
  { id: 'llama-2-70b', released: '2023-07-18' }, { id: 'llama-2-chat-70b', released: '2023-07-18' },
  { id: 'o3-mini', released: '2025-01-31' },
];
function capture(rows: Row[], boards = feeds) {
  return snapshot({ rows, boards }, catalog);
}

test('the archived LLMBoxing Chat correction requires the original match and total', () => {
  const prior: Row = [boxing, 'llama-2-70b', 'Llama 2 70B vs GPT-3.5; archive 2023-12-25', null, 22679, '2023-07-18', null, null];
  const after: Row = [...prior];
  after[1] = 'llama-2-chat-70b';
  const posts = (row: Row) => newPosts(capture([prior]), capture([row]), new Set()).rows;
  assert.deepEqual(posts(after), []);
  for (const column of [2, 4, 5, 6] as const) {
    const bad: Row = [...after];
    if (column === 2) bad[2] = 'other match';
    else bad[column] = 11;
    assert.equal(posts(bad).length, 1);
  }
});

test('WebDev Arena keeps both original observations without a new post or an inherited duplicate date', () => {
  const high: Row = [web, 'o3-mini', null, null, 1136.73, '2025-01-31', null, null,
    { rankUB: 32, votes: 2979 }, { run: '2025-01-31', license: 'Proprietary' }];
  const retained: Row = [web, 'o3-mini', null, null, 1092.17, '2025-01-31', null, null,
    { rankUB: 38, votes: 6369 }, { run: '2025-01-31', license: 'Proprietary' }];
  const next: Row = [...high];
  next[2] = 'high';
  const before = capture([high, retained]), after = capture([next, retained]);
  const ledger: Ledger = { about: '', boards: {}, columns: [], since: '2026-11-01', updated: '2026-12-01',
    rows: [[web, 'o3-mini', null, null, '2026-12-01']] };
  const original = structuredClone(ledger);
  assert.deepEqual(updateLedger(ledger, before, after, '2026-12-17'), { rows: [], boards: [], mass: [] });
  assert.deepEqual(ledger, original);
  const key = rowKey(web, 'o3-mini', 'high', null);
  const changed: Row = [...next];
  changed[8] = { rankUB: 32, votes: 2978 };
  for (const candidate of [capture([next]), capture([changed, retained]),
    capture([next, retained], { ...feeds, [web]: { ...feeds[web], feed: 'https://example.org/different' } })]) {
    assert.deepEqual(newPosts(before, candidate, new Set()).rows, [key]);
  }
  assert.deepEqual(newPosts(capture([high]), after, new Set()).rows, [key]);
});
