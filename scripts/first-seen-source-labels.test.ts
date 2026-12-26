import assert from 'node:assert/strict';
import test from 'node:test';
import { newPosts, rowKey, snapshot, updateLedger, type Ledger } from './first-seen.ts';

type Row = Parameters<typeof snapshot>[0]['rows'][number];
const ledger = (...rows: Ledger['rows']): Ledger =>
  ({ about: '', since: '2026-11-08', updated: '2026-12-23', columns: [], boards: {}, rows });
const released = '2024-04-18';
const first = '2026-11-14', today = '2026-12-24';

test('HELMET separates theta at each length only when all measurements and the 8B companion survive', () => {
  const id = 'helmet', url = 'https://princeton-nlp.github.io/HELMET/';
  const feed = url + 'data/agg_results_128k.csv';
  const models = [8, 70].map(n => ({ id: 'llama-3-' + n + 'b', released }));
  const snap = (rows: Row[], others: Row[] = [], source = feed) =>
    snapshot({ boards: { [id]: { url, feed: source } }, rows, others }, models);
  const metrics = { Recall: 93.2, RAG: 59.8, ICL: 53.9, Cite: 15.1, 'Re-rank': 44.4, LongQA: 19.8, Summ: 0.8 };
  for (const [length, score8, other, score70] of [
    [8, 41, 44.4, 49.2], [16, 39, 1.3, 47.8], [32, 34.7, 0.9, 43.3], [64, 21.5, 1.8, 32.6], [128, 0.9, 1.5, 1.2],
  ]) {
    for (const params of [8, 70]) {
      const model = 'llama-3-' + params + 'b', label = 'Llama-3-' + params + 'B-θ';
      const setting = 'input=' + length + 'k', score = params === 8 ? score8 : score70;
      const row: Row = [id, model, setting, null, score, released, null, null, metrics, { params }];
      const next: Row = [id, label, setting, null, score, null, null, null, metrics, { params }];
      const kept: Row = [id, model, setting, null, other, released, null, null, metrics, { params }];
      const stay = params === 8 ? [kept] : [];
      const old = snap([...stay, row]), cur = snap(stay, [next]);
      const data = ledger([id, model, setting, null, first]);
      assert.deepEqual(updateLedger(data, old, cur, today).rows, []);
      assert.deepEqual(data.rows.slice(1), params === 8 ? [] : [[id, '~' + label, setting, null, first]]);
      const key = rowKey(id, '~' + label, setting, null);
      const changed = structuredClone(next);
      changed[8] = { ...metrics, ICL: 52 };
      for (const bad of [snap(stay, [changed]), snap(stay, [next], url), snap([...stay, row], [next]), snap(stay, [next, next])]) {
        assert.deepEqual(newPosts(old, bad, new Set()).rows, [key]);
      }
      if (params === 8) assert.deepEqual(newPosts(old, snap([], [next]), new Set()).rows, [key]);
    }
  }
});

test('a missing qualifier returns a listed run to its source name without inventing a publication', () => {
  const id = 'rte', model = 'claude-2', run = '2024-10-27', submitter = '月清疏';
  const url = 'https://gluebenchmark.com/leaderboard';
  const feed = 'https://mtl-sentence-representations.firebaseio.com/leaderboard/glue.json (newest snapshot, Firebase REST), task RTE accuracy';
  const snap = (rows: Row[], others: Row[] = [], page = url) =>
    snapshot({ boards: { [id]: { url: page, feed } }, rows, others }, [{ id: model, released: '2023-07-11' }]);
  const row: Row = [id, model, null, null, 54.1, '2023-07-11', null, null, null, { run, submitter }];
  const next: Row = [id, '2', null, null, 54.1, run, null, null, null, { submitter }];
  const before = snap([row]), current = snap([], [next]);
  const data = ledger([id, model, null, null, first]);
  assert.deepEqual(updateLedger(data, before, current, today).rows, []);
  assert.deepEqual(data.rows[1], [id, '~2', null, null, first]);
  const key = rowKey(id, '~2', null, null);
  for (const [column, value] of [[4, 54.2], [5, '2024-10-28'], [6, 1], [9, { submitter: 'Another' }]] as const) {
    const changed = structuredClone(next);
    changed[column] = value;
    assert.deepEqual(newPosts(before, snap([], [changed]), new Set()).rows, [key]);
  }
  for (const bad of [snap([row], [next]), snap([], [next, next]), snap([], [next], feed)]) {
    assert.deepEqual(newPosts(before, bad, new Set()).rows, [key]);
  }
});

test('RoboCasa keeps the original submission day through the new agent column only for the same policy link and splits', () => {
  const id = 'robocasa365', name = 'HexaShell', setting = 'type Agent', agent = 'GPT-6.2-Astra';
  const url = 'https://robocasa.ai/leaderboard';
  const snap = (others: Row[]) => snapshot({ boards: { [id]: { url, feed: url + ' (static HTML table, Overall)' } }, rows: [], others }, []);
  const metrics = { 'Atomic-Seen': 84.4, 'Composite-Seen': 70, 'Composite-Unseen': 76.1 };
  const info = { open: true, submitter: 'HexaFuture',
    link: 'https://github.com/robocasa-benchmark/leaderboard/blob/main/submissions_md/HexaShell-1.5_2026_10_31.md' };
  const row: Row = [id, name, setting, null, 77.1, '2026-10-31', null, null, metrics, info];
  const next: Row = [id, name, setting + ', xhigh', agent, ...row.slice(4)];
  const known = ledger([id, '~' + name, setting, null, first]);
  assert.deepEqual(updateLedger(known, snap([row]), snap([next]), today).rows, []);
  assert.deepEqual(known.rows[1], [id, '~' + name, next[2], agent, first]);
  for (const [index, change] of [[2, 'type Agent, low'], [3, 'another'], [8, { ...metrics, 'Atomic-Seen': 84.3 }],
    [9, { ...info, link: url }]] as const) {
    const other = structuredClone(next);
    Object.assign(other, { [index]: change });
    assert.equal(newPosts(snap([row]), snap([other]), new Set()).rows.length, 1);
  }
});

test('the audited RSI price-basis update carries the GLM day but never masks a changed measurement', () => {
  const id = 'rsi-infra-bench-preview', model = 'glm-5-4', context = '10 h per task · 256k context';
  const estimate = context + ' · Estimated at GLM-5.3 prices', base = 'https://ai4ai-for-anything.github.io/blog/rsi-infra-bench/leaderboard/';
  const url = base + 'index.html', day = '2026-11-23', tool = 'Claude Code';
  const snap = (rows: Row[]) => snapshot({ boards: { [id]: { url, feed: url } }, rows }, [{ id: model, released: day }]);
  const before = { rank: 12, '3dgsRank': 14, bagel_sftRank: 12, nanochatRank: 16, yocoRank: 21,
    priceIn: 1.4, priceCacheHit: 0.26, priceOut: 4.4, inputTokens: 986000000, outputTokens: 11000000,
    llava: 2.6547, yoco: 1.4153, nanochat: 1.0487, bagel_sft: 1.6337, r3: 1.6931, '3dgs': 2.1204,
    slime_grpo: 2.0988, slime_opd: 1.6498, cacheHit: 97.2, allRuns: 8, allRunsCost: 334, bestOn: 0, meanTaskCost: 41.7,
    llavaRank: 10, r3Rank: 10, slime_grpoRank: 9, slime_opdRank: 5,
    ...Object.fromEntries(['llava', 'yoco', 'nanochat', 'bagel_sft', 'r3', '3dgs', 'slime_grpo', 'slime_opd']
      .flatMap(task => ['Tier', 'Rounds', 'SelfBest', 'Hours', 'Cost'].map(field => [task + field, 1]))) };
  const after = { ...before, rank: 13, '3dgsRank': 15, bagel_sftRank: 13, nanochatRank: 17, yocoRank: 22 };
  const info = { agentOrg: 'Anthropic', link: base + 'm-glm54.html', trials: 1 };
  const previous: Row = [id, model, estimate, tool, 20.88, day, 334, null, before, info];
  const retained: Row = [id, model, estimate, tool, 20.85, day, 334, null, after, info];
  const next: Row = [id, model, context, tool, 20.85, day, 334, null, after, info];
  for (const row of [previous, retained]) {
    const known = ledger([id, model, estimate, tool, '2026-12-01']);
    assert.deepEqual(updateLedger(known, snap([row]), snap([next]), today).rows, []);
    assert.deepEqual(known.rows[1], [id, model, context, tool, '2026-12-01']);
    for (const [column, value] of [[4, 20.88], [6, 335], [8, { ...after, rank: 11 }], [8, { ...after, llavaRounds: 2 }],
      [9, { ...info, trials: 2 }]] as const) {
      const changed = structuredClone(next);
      changed[column] = value;
      assert.equal(newPosts(snap([row]), snap([changed]), new Set()).rows.length, 1);
    }
  }
});

test('L-CiteEval carries Qwen’s first day across the reviewed article pin only for an unchanged result', () => {
  const id = 'l-citeeval', name = 'Qwen2.5-3B-Instruct', model = 'qwen2-5-3b-instruct';
  const setting = 'One-shot, 128K with YaRN from 32K context window';
  const url = 'https://arxiv.org/abs/2410.02115', feed = 'https://arxiv.org/html/2410.02115';
  const day = '2024-09-19', models = [{ id: model, name, released: day }];
  const info = { link: feed + '#S4.T3', params: 3, open: true };
  const row: Row = [id, name, setting, null, 7.85, null, null, null, { singleF1: 6 }, info];
  const pinned = { ...info, link: feed + 'v2#S4.T3' };
  const next: Row = [id, model, setting, null, 7.85, day, null, null, row[8], pinned];
  const before = snapshot({ boards: { [id]: { url, feed } }, rows: [], others: [row] }, models);
  const snap = (r: Row, revision = 'v2') =>
    snapshot({ boards: { [id]: { url: url + revision, feed: feed + revision } }, rows: [r] }, models);
  const data = ledger([id, '~' + name, setting, null, first]);
  assert.deepEqual(updateLedger(data, before, snap(next), today).rows, []);
  assert.deepEqual(data.rows[1], [id, model, setting, null, first]);
  assert.equal(newPosts(before, snap(next, 'v3'), new Set()).rows.length, 1);
  assert.equal(newPosts(before, snap([id, model, 'Zero-shot', null, ...next.slice(4)]), new Set()).rows.length, 1);
  for (const [column, value] of [[4, 7.86], [5, '2024-09-20'], [8, { singleF1: 7 }],
    [9, { ...pinned, link: feed + 'v2#S4.T4' }], [9, { ...pinned, params: 7 }]] as const) {
    const changed = structuredClone(next);
    changed[column] = value;
    assert.equal(newPosts(before, snap(changed), new Set()).rows.length, 1);
  }
});
