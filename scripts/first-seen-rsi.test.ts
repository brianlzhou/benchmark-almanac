import assert from 'node:assert/strict';
import { test } from 'node:test';
import { newPosts, rowKey, snapshot, updateLedger, type Ledger } from './first-seen.ts';

test('only the reviewed M4 price withdrawal preserves the original post date', () => {
  const id = 'rsi-infra-bench-preview', model = 'minimax-m4', setting = '10 h per task · 272k context';
  const old = setting + ' · Approximate cost from total token use';
  const base = 'https://ai4ai-for-anything.github.io/blog/rsi-infra-bench/leaderboard/';
  const page = base + 'index.html', meta = { link: base + 'm-m4.html', agentOrg: 'OpenAI', trials: 1 };
  const day = '2026-12-03';
  const prior = { rank: 8, llava: 2.4731, yoco: 1.8195, nanochat: 1.1116, bagel_sft: 1.8143,
    r3: 1.441, '3dgs': 2.3572, slime_grpo: 2.0916, slime_opd: 1.5223, llavaRank: 10, yocoRank: 9,
    bagel_sftRank: 9, r3Rank: 15, '3dgsRank': 9, slime_grpoRank: 9, slime_opdRank: 7,
    nanochatRank: 10, bestOn: 0, inputTokens: 1114000000, outputTokens: 5300000, cacheHit: 98.6,
    ...Object.fromEntries(['llava', 'yoco', 'nanochat', 'bagel_sft', 'r3', '3dgs', 'slime_grpo', 'slime_opd']
      .flatMap(task => ['Tier', 'Rounds', 'SelfBest', 'Hours'].map(label => [task + label, 1]))) };
  const after = { ...prior, rank: 9, llavaRank: 11, yocoRank: 10, bagel_sftRank: 10, r3Rank: 16,
    '3dgsRank': 10, slime_grpoRank: 10, slime_opdRank: 8 };
  type Row = Parameters<typeof snapshot>[0]['rows'][number];
  const row: Row = [id, model, old, 'Codex', 22.51, day, 84, null, prior, meta];
  const newer: Row = [id, model, setting, 'Codex', 22.50, day, null, null, after, meta];
  const snap = (rows: Row[], url = page) => snapshot({ boards: { [id]: { url, feed: url } }, rows }, [{ id: model, released: day }]);
  const a = snap([row]), b = snap([newer]);
  const known: Ledger = { about: '', since: '2026-11-01', updated: '2026-12-15', columns: [], boards: {},
    rows: [[id, model, old, 'Codex', '2026-12-10']] };
  assert.deepEqual(newPosts(a, b, new Set()).rows, []);
  updateLedger(known, a, b, '2026-12-17');
  assert.deepEqual(known.rows[1], [id, model, setting, 'Codex', '2026-12-10']);
  const key = rowKey(id, model, setting, 'Codex');
  assert.deepEqual(newPosts(a, snap([row, newer]), new Set()).rows, [key]);
  assert.deepEqual(newPosts(a, snap([newer], base), new Set()).rows, [key]);
  for (const [i, value] of [[4, 22.51], [6, 0], [8, { ...after, llava: 2.4732 }], [9, { ...meta, trials: 2 }]] as const) {
    const changed = structuredClone(newer);
    changed[i] = value;
    assert.deepEqual(newPosts(a, snap([changed]), new Set()).rows, [key]);
  }
});
