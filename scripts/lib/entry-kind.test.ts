import assert from 'node:assert/strict';
import { DatabaseSync } from 'node:sqlite';
import test from 'node:test';
import { TABLES, VIEWS, EXAMPLES } from '../../src/lib/db-schema.ts';
import {
  HOSTED_APP_KINDS,
  LAB_AGENT_IS_MODEL,
  benchmarkEvalSubject,
  buildHarnessIndex,
  buildLabIndex,
  classifyCardResult,
  classifyEntryKind,
  classifyNamedEntryKind,
  isDedicatedHarnessBenchmark,
  isIsolatedEntry,
  isIsolatedEntryKind,
  isModelRankableBenchmark,
  isProductOnlyBenchmark,
  resolveHarness,
  stripTrailingSemver,
  type EntryKindContext,
} from '../../src/lib/entry-kind.ts';
import { DEDICATED_HARNESS_BENCHMARKS } from '../../src/lib/harness-analytics.ts';
import { buildProductIndex, productForRow } from '../../src/lib/product-analytics.ts';
import type { Benchmark, Harness, Lab, Model, Product } from '../../src/lib/types.ts';

const LABS: Lab[] = [
  { id: 'anthropic', name: 'Anthropic', aliases: ['Anthropic PBC'] },
  { id: 'openai', name: 'OpenAI', aliases: [] },
  { id: 'google', name: 'Google', aliases: ['Google DeepMind'] },
  { id: 'xai', name: 'xAI', aliases: [] },
];

const MODELS: Model[] = [
  { id: 'claude-opus-4-1', name: 'Claude Opus 4.1', lab: 'anthropic', released: '2025-08-05', aliases: ['Claude 4.1 Opus'] },
  { id: 'gpt-5', name: 'GPT-5', lab: 'openai', released: '2025-08-07' },
  { id: 'gemini-2-5-pro', name: 'Gemini 2.5 Pro', lab: 'google', released: '2025-06-05' },
  { id: 'grok-4', name: 'Grok 4', lab: 'xai', released: '2025-07-09' },
  { id: 'deep-research', name: 'OpenAI deep research', lab: 'openai', released: '2025-02-02' },
  { id: 'chatgpt-agent', name: 'ChatGPT agent', lab: 'openai', released: '2025-07-17' },
  { id: 'o4-mini-deep-research', name: 'o4-mini-deep-research', lab: 'openai', released: '2025-06-26' },
];

const HARNESSES: Harness[] = [
  { id: 'claude-code', name: 'Claude Code', aliases: ['claude'], maker: 'anthropic', kind: 'agent', url: 'https://claude.ai/code' },
  { id: 'codex', name: 'Codex', aliases: [], maker: 'openai', kind: 'agent', url: 'https://openai.com/codex' },
  { id: 'terminus-2', name: 'Terminus 2', aliases: [], maker: 'Harbor', kind: 'reference', url: 'https://tbench.ai' },
  { id: 'inspect-ai', name: 'Inspect AI', aliases: [], maker: 'UK AISI', kind: 'eval-framework', url: 'https://inspect.aisi.org.uk' },
  { id: 'cursor-cli', name: 'Cursor CLI', aliases: ['Cursor'], maker: 'Cursor', kind: 'agent', url: 'https://cursor.com' },
];

const PRODUCTS: Product[] = [
  { id: 'chatgpt', name: 'ChatGPT', aliases: ['ChatGPT Web App'], harnessAliases: ['ChatGPT'], maker: 'openai', kind: 'assistant', backing: 'routed', url: 'https://chatgpt.com' },
  { id: 'claude-ai', name: 'Claude.ai', aliases: ['Claude Web App'], maker: 'anthropic', kind: 'assistant', backing: 'selectable', url: 'https://claude.ai' },
  { id: 'gemini-app', name: 'Gemini App', aliases: ['Gemini Web App'], maker: 'google', kind: 'assistant', backing: 'selectable', url: 'https://gemini.google.com' },
  { id: 'grok-app', name: 'Grok', aliases: ['Grok Web App'], maker: 'xai', kind: 'assistant', backing: 'selectable', url: 'https://grok.com' },
  { id: 'claude-cowork', name: 'Claude Cowork', aliases: [], maker: 'anthropic', kind: 'general-agent', backing: 'selectable', harnessId: 'claude-code', url: 'https://claude.ai' },
  { id: 'openai-deep-research', name: 'OpenAI Deep Research', aliases: [], maker: 'openai', kind: 'deep-research', backing: 'routed', url: 'https://openai.com' },
  { id: 'cursor', name: 'Cursor', aliases: ['Cursor IDE'], maker: 'Cursor', kind: 'coding-ide', backing: 'selectable', harnessId: 'cursor-cli', url: 'https://cursor.com' },
  { id: 'harvey', name: 'Harvey', aliases: [], maker: 'Harvey', kind: 'general-agent', backing: 'opaque', url: 'https://harvey.ai' },
  { id: 'elevenlabs-agents', name: 'ElevenLabs Agents', aliases: ['ElevenLabs'], maker: 'ElevenLabs', kind: 'general-agent', backing: 'selectable', url: 'https://elevenlabs.io' },
];

const DEDICATED_SET_ID = [...DEDICATED_HARNESS_BENCHMARKS][0];

const BENCHMARKS: Benchmark[] = [
  { id: 'plain-bench', name: 'Plain Bench', category: 'coding', released: '2026-01', unit: '%', better: 'higher' },
  { id: 'sys-bench', name: 'System Bench', category: 'agents', released: '2026-01', unit: '%', better: 'higher' },
  { id: 'sys-only-bench', name: 'System Only Bench', category: 'agents', released: '2026-01', unit: '%', better: 'higher' },
  { id: 'prod-only-bench', name: 'Product Only Bench', category: 'work', released: '2026-01', unit: '%', better: 'higher', productScope: 'product-only' },
  { id: 'scoped-harness-bench', name: 'Scoped Harness Bench', category: 'agents', released: '2026-01', unit: '%', better: 'higher', harnessScope: 'agent-harness' },
  { id: DEDICATED_SET_ID, name: 'Dedicated Set Bench', category: 'agents', released: '2026-01', unit: '%', better: 'higher' },
  { id: 'daloopa-financial-retrieval', name: 'Daloopa', category: 'work', released: '2025-09', unit: '%', better: 'higher' },
  { id: 'ts-bench-v1', name: 'TS Bench', category: 'coding', released: '2025-09', unit: '%', better: 'higher' },
  { id: 'mu-bench', name: 'MU Bench', category: 'audio', released: '2025-09', unit: '%', better: 'higher' },
];

const BOARDS: EntryKindContext['boards'] = {
  'plain-bench': {},
  'sys-bench': { harnesses: 'system', reference: ['Standard Ref'] },
  'sys-only-bench': { harnesses: 'system' },
  'prod-only-bench': {},
  'scoped-harness-bench': { harnesses: 'system' },
  [DEDICATED_SET_ID]: { harnesses: 'system' },
  'daloopa-financial-retrieval': {},
  'ts-bench-v1': {},
  'mu-bench': {},
};

const CTX: EntryKindContext = {
  benchById: new Map(BENCHMARKS.map((b) => [b.id, b])),
  modelById: new Map(MODELS.map((m) => [m.id, m])),
  boards: BOARDS,
  productIndex: buildProductIndex(PRODUCTS),
  harnessByKey: buildHarnessIndex(HARNESSES),
  labByKey: buildLabIndex(LABS),
};

test('a lab can name a third-party agent regardless of the independent board policy', () => {
  for (const benchmark of ['plain-bench', 'sys-bench', 'missing-board']) {
    const entry = classifyCardResult(CTX, 'gpt-5', { benchmark, harnessId: 'claude-code' });
    assert.deepEqual(entry, { kind: 'agent', harness: 'Claude Code' });
    assert.equal(isIsolatedEntryKind(entry.kind), true);
    assert.deepEqual(classifyCardResult(CTX, 'gpt-5', { benchmark }), { kind: 'model', harness: null });
  }
  assert.equal(classifyEntryKind(CTX, 'plain-bench', 'gpt-5', 'Claude Code'), 'model');
});

test('a pooled card result names no single harness and never enters model rankings', () => {
  const result = { benchmark: 'plain-bench', mixedHarnesses: true as const };
  const entry = classifyCardResult(CTX, 'gpt-5', result);
  assert.deepEqual(entry, { kind: 'agent', harness: 'Multiple harnesses' });
  assert.ok(isIsolatedEntryKind(entry.kind));
  assert.throws(() => classifyCardResult(CTX, 'gpt-5', { ...result, harnessId: 'codex' }), /Multiple harnesses/);
  assert.equal(classifyCardResult(CTX, 'deep-research', result).kind, 'product');
});

test('card attribution preserves maker, reference and product distinctions', () => {
  const run = (harnessId: string, benchmark = 'plain-bench') => classifyCardResult(CTX, 'gpt-5', { benchmark, harnessId });
  assert.equal(run('codex').kind, 'lab');
  assert.equal(run('terminus-2').kind, 'model');
  assert.equal(run('inspect-ai').kind, 'model');
  assert.equal(run('claude-code', 'prod-only-bench').kind, 'product');
  assert.equal(classifyCardResult(CTX, 'deep-research', { benchmark: 'plain-bench', harnessId: 'codex' }).kind, 'product');
  assert.throws(() => run('Claude Code'), /Unknown card harness/);
  assert.throws(() => run('no-such-harness'), /Unknown card harness/);
});

test('benchmark subject helpers separate model, product-only and dedicated harness benchmarks', () => {
  assert.equal(isProductOnlyBenchmark(CTX.benchById.get('prod-only-bench')), true);
  assert.equal(benchmarkEvalSubject(CTX.benchById.get('prod-only-bench')), 'product');
  assert.equal(isModelRankableBenchmark(CTX.benchById.get('prod-only-bench')), false);

  assert.equal(isDedicatedHarnessBenchmark(CTX.benchById.get('scoped-harness-bench')), true);
  assert.equal(benchmarkEvalSubject(CTX.benchById.get('scoped-harness-bench')), 'harness');
  assert.equal(isModelRankableBenchmark(CTX.benchById.get('scoped-harness-bench')), false);

  assert.equal(isDedicatedHarnessBenchmark(CTX.benchById.get(DEDICATED_SET_ID)), true);
  assert.equal(benchmarkEvalSubject(CTX.benchById.get(DEDICATED_SET_ID)), 'harness');
  assert.equal(isModelRankableBenchmark(CTX.benchById.get(DEDICATED_SET_ID)), false);

  assert.equal(benchmarkEvalSubject(CTX.benchById.get('plain-bench')), 'model');
  assert.equal(isModelRankableBenchmark(CTX.benchById.get('plain-bench')), true);
  assert.ok(HOSTED_APP_KINDS.has('assistant') && HOSTED_APP_KINDS.has('deep-research'));
  assert.equal(LAB_AGENT_IS_MODEL, true);
});

test('classifyEntryKind isolates blends, product-only, PRODUCT_MODEL_IDS, hosted apps, consumer-app boards and agents', () => {
  assert.equal(classifyEntryKind(CTX, 'plain-bench', 'gpt-5', null), 'model');
  assert.equal(classifyEntryKind(CTX, 'plain-bench', 'gpt-5', 'Multi', { models: ['gpt-5', 'claude-opus-4-1'] }), 'blend');

  // Product-only benchmark isolates every row (including null-harness epoch/collected/card rows)
  assert.equal(classifyEntryKind(CTX, 'prod-only-bench', 'gpt-5', null), 'product');
  assert.equal(classifyEntryKind(CTX, 'prod-only-bench', 'claude-opus-4-1', 'Claude Code'), 'product');

  // Hosted-product pseudo-models stay isolated even without harness or productScope
  assert.equal(classifyEntryKind(CTX, 'plain-bench', 'deep-research', null), 'product');
  assert.equal(classifyEntryKind(CTX, 'plain-bench', 'chatgpt-agent', null), 'product');
  assert.equal(classifyEntryKind(CTX, 'plain-bench', 'o4-mini-deep-research', null), 'product');

  // Hosted apps isolate even with harnessId or on non-system boards; coding IDEs with harnessId follow board policy
  assert.equal(classifyEntryKind(CTX, 'sys-bench', 'claude-opus-4-1', 'Claude Cowork'), 'product');
  assert.equal(classifyEntryKind(CTX, 'plain-bench', 'gpt-5', 'ChatGPT'), 'product');
  assert.equal(classifyEntryKind(CTX, 'plain-bench', 'gpt-5', 'Harvey'), 'product');
  assert.equal(classifyEntryKind(CTX, 'plain-bench', 'gpt-5', 'Cursor'), 'model');
  assert.equal(classifyEntryKind(CTX, 'sys-bench', 'gpt-5', 'Cursor'), 'agent');

  // Benchmark context is passed into resolveProduct (Daloopa consumer apps vs TS Bench / MU Bench)
  assert.equal(classifyEntryKind(CTX, 'daloopa-financial-retrieval', 'claude-opus-4-1', 'Claude'), 'product');
  assert.equal(classifyEntryKind(CTX, 'daloopa-financial-retrieval', 'gemini-2-5-pro', 'Gemini'), 'product');
  assert.equal(classifyEntryKind(CTX, 'daloopa-financial-retrieval', 'grok-4', 'Grok'), 'product');
  assert.equal(classifyEntryKind(CTX, 'ts-bench-v1', 'claude-opus-4-1', 'claude'), 'model');
  assert.equal(classifyEntryKind(CTX, 'mu-bench', 'gpt-5', 'ElevenLabs'), 'model');

  // System-board reference, eval-framework, self-named model, maker agent (lab) and third-party agent
  assert.equal(classifyEntryKind(CTX, 'sys-bench', 'gpt-5', 'Standard Ref'), 'model');
  assert.equal(classifyEntryKind(CTX, 'sys-bench', 'gpt-5', 'Terminus 2'), 'model');
  assert.equal(classifyEntryKind(CTX, 'sys-bench', 'gpt-5', 'Inspect AI'), 'model');
  assert.equal(classifyEntryKind(CTX, 'sys-bench', 'claude-opus-4-1', 'Claude 4.1 Opus'), 'model');
  assert.equal(classifyEntryKind(CTX, 'sys-bench', 'claude-opus-4-1', 'Claude Code'), 'lab');
  assert.equal(classifyEntryKind(CTX, 'sys-bench', 'claude-opus-4-1', 'Custom Harness', { agentOrg: 'Anthropic PBC' }), 'lab');
  assert.equal(classifyEntryKind(CTX, 'sys-bench', 'gpt-5', 'Claude Code'), 'agent');
  assert.equal(classifyEntryKind(CTX, 'sys-bench', 'gpt-5', 'Arca'), 'agent');

  assert.equal(isIsolatedEntryKind('model'), false);
  assert.equal(isIsolatedEntryKind('lab'), false);
  assert.equal(isIsolatedEntryKind('agent'), true);
  assert.equal(isIsolatedEntryKind('product'), true);
  assert.equal(isIsolatedEntryKind('blend'), true);
  assert.equal(isIsolatedEntryKind('unlisted'), true);
  assert.equal(isIsolatedEntry(CTX, 'sys-bench', 'claude-opus-4-1', 'Claude Code'), false);
  assert.equal(isIsolatedEntry(CTX, 'sys-bench', 'gpt-5', 'Arca'), true);

  // Trailing semver fallback strips versions only when exact lookup misses, never arbitrary qualifiers
  assert.equal(stripTrailingSemver('Claude Code (v2.1.309)'), 'Claude Code');
  assert.equal(stripTrailingSemver('claude-code@1.0.98'), 'claude-code');
  assert.equal(stripTrailingSemver('Codex CLI 0.166.0-rc.1'), 'Codex CLI');
  assert.equal(stripTrailingSemver('Claude Code (routing)'), 'Claude Code (routing)');
  assert.equal(stripTrailingSemver('OpenHands (mock)'), 'OpenHands (mock)');
  assert.equal(resolveHarness('Claude Code (v2.1.309)', CTX.harnessByKey)?.id, 'claude-code');
  assert.equal(resolveHarness('claude-code@1.0.98', CTX.harnessByKey)?.id, 'claude-code');
  assert.equal(resolveHarness('Inspect AI 0.3.268', CTX.harnessByKey)?.id, 'inspect-ai');
  assert.equal(resolveHarness('Claude Code (routing)', CTX.harnessByKey), undefined);
  assert.equal(classifyEntryKind(CTX, 'sys-bench', 'claude-opus-4-1', 'Claude Code (v2.1.309)'), 'lab');
  assert.equal(classifyEntryKind(CTX, 'sys-bench', 'claude-opus-4-1', 'Claude Code (routing)'), 'agent');
  assert.equal(classifyEntryKind(CTX, 'sys-bench', 'gpt-5', 'Inspect AI 0.3.268'), 'model');
});

test('real SQLite schema and views exclude product-only, dedicated-harness, system-only and isolated rows while keeping underlying tables', () => {
  const benchTable = TABLES.find((t) => t.name === 'benchmarks')!;
  assert.ok(benchTable.cols.some((c) => c.name === 'harness_scope'));
  assert.ok(benchTable.cols.some((c) => c.name === 'eval_subject'));
  const entryKindDoc = TABLES.find((t) => t.name === 'scores')!.cols.find((c) => c.name === 'entry_kind')!.doc;
  for (const tok of ['model', 'lab', 'agent', 'product', 'blend', 'unlisted']) {
    assert.ok(entryKindDoc.includes(tok), `scores.entry_kind doc missing "${tok}"`);
  }

  const db = new DatabaseSync(':memory:');
  for (const t of TABLES) {
    const cols = t.cols.map((c) => `${c.name} ${c.type}${c.key && t.cols.filter((x) => x.key).length === 1 ? ' PRIMARY KEY' : ''}`);
    db.exec(`create table ${t.name} (${cols.join(', ')})`);
  }
  for (const v of VIEWS) db.exec(`create view ${v.name} as ${v.sql}`);

  const insLab = db.prepare('insert into labs (id, name) values (?, ?)');
  for (const l of LABS) insLab.run(l.id, l.name);
  const insModel = db.prepare('insert into models (id, name, lab, released) values (?, ?, ?, ?)');
  for (const m of MODELS) insModel.run(m.id, m.name, m.lab ?? null, '2026-06-01');
  const insProd = db.prepare('insert into products (id, name, maker, kind, backing, url) values (?, ?, ?, ?, ?, ?)');
  for (const p of PRODUCTS) insProd.run(p.id, p.name, p.maker, p.kind, p.backing, p.url);
  const insBench = db.prepare('insert into benchmarks (id, name, area, released, unit, better, harness_scope, product_scope, eval_subject) values (?, ?, ?, ?, ?, ?, ?, ?, ?)');
  for (const b of BENCHMARKS) {
    insBench.run(b.id, b.name, 'agents', b.released ?? null, '%', 'higher', b.harnessScope ?? null, b.productScope ?? null, benchmarkEvalSubject(b));
  }
  const insBoard = db.prepare('insert into boards (benchmark, harnesses, paper) values (?, ?, 0)');
  for (const [id, bo] of Object.entries(BOARDS)) insBoard.run(id, bo?.harnesses ?? null);
  db.prepare('insert into cards (id, kind, model, lab, date) values (?, ?, ?, ?, ?)').run('card-1', 'launch', 'gpt-5', 'openai', '2026-02-01');
  db.prepare('insert into card_results (card, benchmark, score, unit) values (?, ?, ?, ?)').run('card-1', 'sys-bench', 70, '%');

  const insScore = db.prepare(
    'insert into scores (benchmark, model, entry_name, entry_kind, source, via, independent, claim, site_hidden, harness, harness_id, product_id, value, unit, date, card, noncommercial) values (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0)',
  );
  const addTracked = (b: string, m: string, src: 'leaderboard' | 'epoch' | 'collected' | 'card', h: string | null, val: number, opts?: { via?: string; hidden?: number; models?: string[] }) => {
    const kind = classifyEntryKind(CTX, b, m, h, opts?.models ? { models: opts.models } : undefined);
    const prod = productForRow(CTX.productIndex, { benchmark: b, model: m, harness: h }, BOARDS[b]);
    const indep = src === 'leaderboard' || src === 'epoch' || (src === 'collected' && opts?.via === 'board') ? 1 : 0;
    const claim = indep ? 0 : 1;
    insScore.run(b, m, null, kind, src, opts?.via ?? null, indep, claim, opts?.hidden ?? 0, h, null, prod?.id ?? null, val, '%', '2026-02-01', src === 'card' ? 'card-1' : null);
  };

  // Rankable rows
  addTracked('sys-bench', 'gpt-5', 'leaderboard', 'Terminus 2', 60);
  addTracked('sys-bench', 'claude-opus-4-1', 'leaderboard', 'Claude Code', 72); // lab
  addTracked('sys-bench', 'gpt-5', 'card', null, 65);
  addTracked('sys-bench', 'gpt-5', 'epoch', null, 58);
  addTracked('plain-bench', 'gpt-5', 'collected', null, 55, { via: 'board' });
  addTracked('plain-bench', 'gpt-5', 'collected', null, 99, { via: 'board', hidden: 1 }); // hidden

  // Isolated rows on rankable benchmarks
  addTracked('sys-bench', 'gpt-5', 'leaderboard', 'Arca', 90); // agent
  addTracked('sys-bench', 'gpt-5', 'collected', 'Arca', 91, { via: 'unknown' }); // collected agent
  addTracked('sys-bench', 'gpt-5', 'leaderboard', 'ChatGPT', 88); // hosted product
  addTracked('sys-bench', 'claude-opus-4-1', 'leaderboard', 'Claude Cowork', 89); // hosted product
  addTracked('sys-bench', 'gpt-5', 'leaderboard', 'Blend', 95, { models: ['gpt-5', 'claude-opus-4-1'] }); // blend
  addTracked('plain-bench', 'deep-research', 'leaderboard', null, 85); // PRODUCT_MODEL_IDS
  addTracked('plain-bench', 'deep-research', 'card', null, 86); // PRODUCT_MODEL_IDS card
  addTracked('daloopa-financial-retrieval', 'claude-opus-4-1', 'leaderboard', 'Claude', 40); // consumer-app board
  const addNamed = (b: string, name: string, productId: string | null) => {
    const kind = classifyNamedEntryKind(CTX.benchById.get(b));
    insScore.run(b, null, name, kind, 'leaderboard', null, 1, 0, 0, null, null, productId, 84, '%', '2026-02-01', null);
  };
  addNamed('sys-bench', 'ChatGPT Web App', 'chatgpt');

  // System-only benchmark (only agent + product rows)
  addTracked('sys-only-bench', 'gpt-5', 'leaderboard', 'Arca', 77);
  addTracked('sys-only-bench', 'gpt-5', 'leaderboard', 'Harvey', 79);

  // Product-only benchmark across ALL 4 sources
  addTracked('prod-only-bench', 'gpt-5', 'leaderboard', null, 80);
  addTracked('prod-only-bench', 'gpt-5', 'epoch', null, 81);
  addTracked('prod-only-bench', 'gpt-5', 'collected', null, 82, { via: 'board' });
  addTracked('prod-only-bench', 'gpt-5', 'card', null, 83);
  addNamed('prod-only-bench', 'ChatGPT Web App', 'chatgpt');
  addNamed('prod-only-bench', 'Other App', null);
  assert.equal(classifyNamedEntryKind(CTX.benchById.get('prod-only-bench'), { models: ['gpt-5', 'claude-opus-4-1'] }), 'blend');

  // Dedicated harness benchmarks (both explicit harnessScope and DEDICATED_HARNESS_BENCHMARKS)
  addTracked('scoped-harness-bench', 'gpt-5', 'leaderboard', 'Terminus 2', 75);
  addTracked(DEDICATED_SET_ID, 'claude-opus-4-1', 'leaderboard', 'Claude Code', 76);

  const count = (sql: string, ...params: (string | number)[]) => Number((db.prepare(sql).get(...params) as { n: number }).n);
  // Every underlying score row is preserved
  assert.equal(count('select count(*) as n from scores'), 25);
  assert.equal(count("select count(*) as n from scores where model is null and entry_kind = 'product' and entry_name is not null"), 2);
  assert.equal(count("select count(*) as n from scores where entry_kind = 'unlisted' and product_id = 'chatgpt' and benchmark = 'sys-bench'"), 1);
  // Only the 5 visible, rankable model/lab rows enter model_scores
  assert.equal(count('select count(*) as n from model_scores'), 5);
  // best_independent picks best independent row per (benchmark, model): (sys-bench, gpt-5)=60, (sys-bench, claude-opus-4-1)=72, (plain-bench, gpt-5)=55
  const best = db.prepare('select benchmark, model, value from best_independent order by benchmark, model').all().map((r) => ({ ...r }));
  assert.deepEqual(best, [
    { benchmark: 'plain-bench', model: 'gpt-5', value: 55 },
    { benchmark: 'sys-bench', model: 'claude-opus-4-1', value: 72 },
    { benchmark: 'sys-bench', model: 'gpt-5', value: 60 },
  ]);
  // Zero leaks for product-only, dedicated harness, and system-only
  assert.equal(count("select count(*) as n from model_scores where benchmark in ('prod-only-bench','scoped-harness-bench','sys-only-bench','daloopa-financial-retrieval',?)", DEDICATED_SET_ID), 0);
  assert.equal(count("select count(*) as n from best_independent where benchmark in ('prod-only-bench','scoped-harness-bench','sys-only-bench','daloopa-financial-retrieval',?)", DEDICATED_SET_ID), 0);
  assert.equal(count("select count(*) as n from scores where benchmark = 'prod-only-bench' and entry_kind <> 'product'"), 0);
  assert.equal(count("select count(*) as n from benchmarks where id = 'scoped-harness-bench' and harness_scope = 'agent-harness' and eval_subject = 'harness'"), 1);
  assert.equal(count("select count(*) as n from benchmarks where id = ? and harness_scope is null and eval_subject = 'harness'", DEDICATED_SET_ID), 1);
  // Product and harness views stay populated and aligned with directory rules
  assert.ok(count('select count(*) as n from product_scores') >= 4);
  assert.ok(count('select count(*) as n from product_evals') >= 3);
  assert.ok(count('select count(*) as n from harness_evals') >= 1);
  // Dedicated harness benchmarks (including unscored) appear in harness_evals with board_policy='dedicated'
  insBench.run('unscored-dedicated-harness', 'Unscored Dedicated Harness', 'agents', '2026-02', '%', 'higher', 'eval-framework', null, 'harness');
  assert.equal(count("select count(*) as n from benchmarks b where b.eval_subject = 'harness' and not exists (select 1 from harness_evals he where he.benchmark = b.id)"), 0);
  const unscoredH = db.prepare("select board_policy, rows from harness_evals where benchmark = 'unscored-dedicated-harness'").get() as { board_policy: string; rows: number };
  assert.equal(unscoredH.board_policy, 'dedicated');
  assert.equal(unscoredH.rows, 0);
  // Explicit product-only benchmarks (including unscored) appear in product_evals, distinct from inferred all-product boards
  insBench.run('unscored-prod-only', 'Unscored Product Only', 'work', '2026-02', '%', 'higher', null, 'product-only', 'product');
  assert.equal(count("select count(*) as n from benchmarks b where b.product_scope = 'product-only' and not exists (select 1 from product_evals pe where pe.benchmark = b.id)"), 0);
  const unscoredP = db.prepare("select product_scope, explicit_scope, scope_source, products, rows from product_evals where benchmark = 'unscored-prod-only'").get() as Record<string, unknown>;
  assert.equal(unscoredP.product_scope, 'product-only');
  assert.equal(unscoredP.explicit_scope, 'product-only');
  assert.equal(unscoredP.scope_source, 'explicit');
  assert.equal(unscoredP.rows, 0);
  const inferredP = db.prepare("select product_scope, explicit_scope, scope_source from product_evals where benchmark = 'daloopa-financial-retrieval'").get() as Record<string, unknown>;
  assert.equal(inferredP.product_scope, 'all-product');
  assert.equal(inferredP.explicit_scope, null);
  assert.equal(inferredP.scope_source, 'inferred');
  // Updated example queries referencing model_scores execute cleanly and return expected rows
  for (const id of ['most-scored', 'claims', 'leaders']) {
    const ex = EXAMPLES.find((e) => e.id === id)!;
    const rows = db.prepare(ex.sql).all();
    assert.ok(rows.length >= 1, `example ${id} returned no rows`);
  }
  db.close();
});
