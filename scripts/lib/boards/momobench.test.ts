import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import board, { momoRows } from '../../leaderboards/momobench.ts';
import { bodyHooks, dataPath, readJson } from '../util.ts';
import { buildHarnessIndex, buildLabIndex, classifyEntryKind, isIsolatedEntryKind, resolveHarness } from '../../../src/lib/entry-kind.ts';
import { buildProductIndex } from '../../../src/lib/product-analytics.ts';
import type { Harness, Lab, Model, Product } from '../../../src/lib/types.ts';

// Aggregate projection of https://ernie-research.github.io/MoMoBench/public_data.json,
// checked against the December 23 preprint, Tables 1 and 10. No examples or task data.
const fixture = readFileSync(new URL('./momobench.fixture.json', import.meta.url), 'utf8');
const expected = [
  ['gpt-6-2-astra', 'codex', 'xhigh', 0.7602],
  ['gpt-6-2-sol', 'codex', 'xhigh', 0.7572],
  ['gpt-6-1-sol', 'codex', 'xhigh', 0.7460],
  ['claude-opus-5-5', 'claude-code', 'xhigh', 0.7411],
  ['deepseek-v4-1-flash-1214', 'deepseek-harness', 'max', 0.7260],
  ['minimax-m4', 'claude-code', 'max', 0.7175],
  ['tencent-hy4', 'claude-code', 'max', 0.7071],
  ['deepseek-v4-1-flash-1017', 'deepseek-harness', 'max', 0.6973],
  ['ernie-5-5-flash-preview', 'claude-code', 'max', 0.6959],
  ['mimo-v2-6-flash', 'claude-code', 'max', 0.6563],
  ['glm-5-3-flash', 'claude-code', 'max', 0.6376],
  ['grok-4-7', 'claude-code', 'max', 0.6076],
  ['kimi-k3', 'kimi-code', 'default', 0.5980],
  ['glm-5-3', 'claude-code', 'max', 0.5893],
  ['gemini-3-8-flash', 'claude-code', 'max', 0.5583],
] as const;

test('MoMoBench credits only first-party harnesses to their models and preserves both dated DeepSeek runs', () => {
  const rows = momoRows(fixture);
  assert.equal(rows.length, 15);
  assert.equal(board.harnesses, 'system');
  assert.equal(board.reference, undefined);
  assert.equal(board.aliasesOnly, true);
  assert.equal(Object.keys(board.aliases!).length, 15);
  const context = {
    benchById: new Map([['momobench', { id: 'momobench' }]]),
    modelById: new Map(readJson<Model[]>(dataPath('models.json')).map(m => [m.id, m])),
    boards: { momobench: { harnesses: 'system' as const } },
    productIndex: buildProductIndex(readJson<Product[]>(dataPath('products.json'))),
    harnessByKey: buildHarnessIndex(readJson<Harness[]>(dataPath('harnesses.json'))),
    labByKey: buildLabIndex(readJson<Lab[]>(dataPath('labs.json'))),
  };
  const own = new Set([1, 2, 3, 4, 5, 8, 13]);
  for (const [i, row] of rows.entries()) {
    const [id, harnessId, effort, score] = expected[i];
    assert.equal(board.aliases![row.model], id);
    assert(context.modelById.has(id));
    assert.equal(resolveHarness(row.harness, context.harnessByKey, { benchmark: board.benchmark })?.id, harnessId);
    assert.equal(row.setting, effort + ' effort');
    assert.equal(row.score, score);
    assert.equal(row.metrics!.rank, i + 1);
    assert.equal(row.trials, undefined);
    assert.equal(row.date, undefined);
    const kind = classifyEntryKind(context, board.benchmark, id, row.harness);
    assert.equal(kind, own.has(i + 1) ? 'lab' : 'agent');
    assert.equal(isIsolatedEntryKind(kind), !own.has(i + 1));
  }
});

test('MoMoBench keeps exactly three domain scores as parts and associates each independently ranked slice by ID', () => {
  const aggregate = JSON.parse(fixture);
  const rows = momoRows(fixture);
  assert.deepEqual(Object.keys(board.parts!), ['env', 'obj', 'char']);
  assert.equal(Object.keys(board.stats!).length, 54);
  const keys = new Set([...Object.keys(board.parts!), ...Object.keys(board.stats!)]);
  assert.equal(keys.size, 57);
  for (const [i, r] of rows.entries()) {
    const source = aggregate.leaderboard.overall[i];
    const m = r.metrics!;
    assert.equal(r.preserveSourceNumbers, true);
    assert.equal(r.harness, source.harness);
    assert.equal(r.model, source.name);
    assert.deepEqual(new Set(Object.keys(m)), keys);
    for (const [key, category, size] of [['', '', 303], ['env', '环境与空间', 138], ['obj', '物件与载具', 93], ['char', '角色与生物', 72]] as const) {
      const prefix = key ? key + '_' : '';
      const run = key ? aggregate.leaderboard.by_category[category].find((v: { name: string }) => v.name === r.model) : source;
      assert.equal(key ? m[key] : r.score, run.avg_total);
      if (key) assert.equal(m[key], source.cat_avg[category]);
      assert.equal(m[prefix + 'tasks'], size);
      assert.equal(m[prefix + 'rank'], run.rank);
      assert.equal(m[prefix + 'base'], run.avg_raw);
      assert.equal(m[prefix + 'retention'], Math.round(run.retention * 10000) / 100);
      for (const k of ['L1', 'L2', 'L3', 'L4', 'L6', 'L7']) assert.equal(m[prefix + k], run.layer_avg[k]);
    }
    for (const k of ['usability', 'clip', 'act', 'zfight', 'vquality', 'gait', 'video']) {
      assert.equal(m[k + '_factor'], source.pen_avg[k]);
      assert.equal(m[k + '_clean'], Math.round(source.pen_clean[k] * 10000) / 100);
    }
  }
  assert.equal(rows[0].metrics!.env_rank, 2);
  assert.equal(rows[0].metrics!.env, 0.7518);
  assert.equal(rows[0].metrics!.retention, 90.83);
  assert.equal(rows[0].metrics!.L6, 0.8905);
});

test('MoMoBench rejects partial, substituted, altered and enlarged aggregates before notifying the field watch', () => {
  let seen = 0;
  bodyHooks.push(() => { seen++; });
  try {
    for (const mutate of [
      (a: any) => a.stats.tasks = 101,
      (a: any) => a.categories[0].count = 139,
      (a: any) => a.leaderboard.overall.pop(),
      (a: any) => a.leaderboard.overall.push(a.leaderboard.overall[0]),
      (a: any) => a.leaderboard.overall[0].rank = 2,
      (a: any) => a.leaderboard.overall[0].avg_total = 0.7603,
      (a: any) => a.leaderboard.overall[0].avg_raw = null,
      (a: any) => a.leaderboard.overall[0].n_tasks = 101,
      (a: any) => a.leaderboard.overall[0].harness = 'Claude Code 2.1.311',
      (a: any) => a.leaderboard.overall[4].id = a.leaderboard.overall[7].id,
      (a: any) => a.leaderboard.overall[6].name = 'Hunyuan 4',
      (a: any) => delete a.leaderboard.overall[0].layer_avg.L7,
      (a: any) => a.leaderboard.overall[0].pen_clean.video = 0,
      (a: any) => a.leaderboard.by_category['角色与生物'].reverse(),
      (a: any) => a.leaderboard.by_category['物件与载具'][2].avg_total = 0.8,
      (a: any) => a.leaderboard.by_category['环境与空间'][1].harness = 'Other',
    ]) {
      const changed = JSON.parse(fixture);
      mutate(changed);
      assert.throws(() => momoRows(JSON.stringify(changed)), /Review MoMoBench/);
    }
    for (const broken of ['{', 'null', '{}', '[]', '<html>']) assert.throws(() => momoRows(broken), /MoMoBench/);
    assert.equal(seen, 0);
  } finally {
    bodyHooks.pop();
  }
});

test('MoMoBench reads JSON once and passes only aggregate fields to observation hooks', async t => {
  const { stats, categories, leaderboard } = JSON.parse(fixture);
  const envelope = { unrelated: 'skip this', leaderboard, categories, stats, failureCases: ['skip this too'] };
  const requests: string[] = [];
  t.mock.method(globalThis, 'fetch', async (input: string, init: RequestInit) => {
    requests.push(input);
    assert.equal(init.redirect, 'error');
    return new Response(JSON.stringify(envelope));
  });
  const observations: string[] = [];
  bodyHooks.push((url, body) => { assert.equal(url, board.feed); observations.push(body); });
  try {
    const rows = await board.fetch();
    assert.equal(rows.length, 15);
    assert.deepEqual(requests, ['https://ernie-research.github.io/MoMoBench/public_data.json']);
    assert.equal(observations.length, 1);
    assert.deepEqual(JSON.parse(observations[0]), JSON.parse(fixture));
  } finally {
    bodyHooks.pop();
  }
});
