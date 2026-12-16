// Unit tests for harness classification, same-model harness lifts, scorecard, trends, registry and SQL schema.
// Run with `npm test`.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { ROOT, dataPath, readJson } from './util.ts';
import { readScores } from './scores.ts';
import { TABLES, VIEWS } from '../../src/lib/db-schema.ts';
import {
  DEDICATED_HARNESS_BENCHMARKS,
  buildHarnessIndex,
  checkReferenceHarness,
  classifyBenchmarkHarnessEval,
  computeAllHarnessEvals,
  computeEvalFrameworksAndMetaBoards,
  computeHarnessScorecard,
  computeHarnessTrend,
  computeSameModelHarnessLifts,
  harnessKey,
  resolveHarness,
  settingGroupKey,
  type HarnessEvalInput,
} from '../../src/lib/harness-analytics.ts';
import type { Benchmark, Harness, Lab, Model, Resource, ScoreInfo } from '../../src/lib/types.ts';

function synthInput(): HarnessEvalInput {
  const labs: Lab[] = [
    { id: 'anthropic', name: 'Anthropic', aliases: [] },
    { id: 'openai', name: 'OpenAI', aliases: [] },
  ];
  const models: Model[] = [
    { id: 'claude-x', name: 'Claude X', lab: 'anthropic', released: '2026-01-01' },
    { id: 'gpt-x', name: 'GPT X', lab: 'openai', released: '2026-02-01' },
  ];
  const harnesses: Harness[] = [
    { id: 'terminus-2', name: 'Terminus 2', aliases: ['Terminus-2'], maker: 'Terminal-Bench', kind: 'reference' },
    { id: 'claude-code', name: 'Claude Code', aliases: ['claude-code'], maker: 'anthropic', kind: 'agent' },
    { id: 'codex', name: 'Codex', aliases: ['Codex CLI'], maker: 'openai', kind: 'agent' },
    { id: 'inspect-ai', name: 'Inspect AI', aliases: ['Inspect'], maker: 'UK AISI', kind: 'eval-framework' },
  ];
  const benchmarks: Benchmark[] = [
    { id: 'bench-cap', name: 'Cap Bench', category: 'coding', released: '2026-03', unit: '%', better: 'higher' },
    { id: 'bench-risk', name: 'Risk Bench', category: 'safety-alignment', released: '2026-05', unit: '%', better: 'lower' },
    { id: 'bench-elo', name: 'Elo Bench', category: 'coding', released: '2026-04', unit: 'elo', better: 'higher' },
    { id: 'bench-plain', name: 'Plain Bench', category: 'math', released: '2024-06', unit: '%', better: 'higher' },
    { id: 'bench-agent-vs-model', name: 'Agent vs Model', category: 'agents', released: '2025-08', unit: '%', better: 'higher' },
    { id: 'bench-explicit', name: 'Explicit Harness Eval', category: 'agents', released: '2026-06', unit: '%', better: 'higher', harnessScope: 'agent-harness' },
  ];
  const resources: Resource[] = [
    { id: 'inspect-ai', name: 'Inspect AI', kind: 'harness', org: 'UK AISI', description: 'Eval framework', links: { repo: 'https://github.com/UKGovernmentBEIS/inspect_ai' } },
    { id: 'some-guide', name: 'Guide', kind: 'guide', org: 'Lab', description: 'Reading guide' },
  ];
  const boards = {
    'bench-cap': { harnesses: 'system' as const, reference: ['Terminus 2'], url: 'https://example.com/cap' },
    'bench-risk': { harnesses: 'system' as const, url: 'https://example.com/risk' },
    'bench-elo': { harnesses: 'system' as const, url: 'https://example.com/elo' },
    'bench-plain': { static: 'paper' as const, url: 'https://example.com/plain' },
    'bench-agent-vs-model': { harnesses: 'system' as const, url: 'https://example.com/avm' },
  };
  const rows = [
    // bench-cap: Claude X across Terminus-2 (agent version tag), Claude Code (API), Codex (low effort — must NOT pair with API!)
    { benchmark: 'bench-cap', model: 'claude-x', setting: 'agent 2.0.0, API', harness: 'Terminus-2', value: 40 },
    { benchmark: 'bench-cap', model: 'claude-x', setting: 'API', harness: 'claude-code', value: 70 },
    { benchmark: 'bench-cap', model: 'claude-x', setting: 'low effort', harness: 'Codex CLI', value: 15 },
    // multi-model blend must be excluded from same-model lifts!
    { benchmark: 'bench-cap', model: 'claude-x', setting: 'API', harness: 'Codex', value: 99, info: { models: ['claude-x', 'gpt-x'] } },
    // noisy non-canonical submission on same model
    { benchmark: 'bench-cap', model: 'claude-x', setting: 'API', harness: 'LeTestBroken', value: 1 },
    // bench-risk (lower is better!): GPT X is 20% under Claude Code (better) vs 65% under Codex (worse)
    { benchmark: 'bench-risk', model: 'gpt-x', setting: null, harness: 'Claude Code', value: 20 },
    { benchmark: 'bench-risk', model: 'gpt-x', setting: null, harness: 'Codex', value: 65 },
    // bench-elo: non-% unit must be excluded from % lifts
    { benchmark: 'bench-elo', model: 'claude-x', setting: null, harness: 'Claude Code', value: 1400 },
    { benchmark: 'bench-elo', model: 'claude-x', setting: null, harness: 'Codex', value: 1200 },
    // bench-plain: single non-canonical harness, not a system board
    { benchmark: 'bench-plain', model: 'claude-x', setting: null, harness: 'CustomRunner', value: 50 },
    // bench-agent-vs-model: 1 named harness + standalone null-harness run on a system board
    { benchmark: 'bench-agent-vs-model', model: 'claude-x', setting: null, harness: null, value: 30 },
    { benchmark: 'bench-agent-vs-model', model: 'claude-x', setting: null, harness: 'Claude Code', value: 60 },
  ];
  return {
    benchmarks,
    models,
    labs,
    harnesses,
    resources,
    boards,
    rows,
    areaOf: (c) => (c === 'coding' ? 'code' : c === 'safety-alignment' ? 'safety' : c === 'agents' ? 'agents' : 'other'),
    asOf: '2026-12-10',
  };
}

test('settingGroupKey strips agent-version delivery tags while preserving effort and budget settings', () => {
  assert.equal(settingGroupKey(null), '');
  assert.equal(settingGroupKey('API'), '');
  assert.equal(settingGroupKey('Install'), '');
  assert.equal(settingGroupKey('agent 2.0.0, API'), '');
  assert.equal(settingGroupKey('run3'), '');
  assert.equal(settingGroupKey('high effort'), 'high effort');
  assert.equal(settingGroupKey('low effort'), 'low effort');
  assert.equal(settingGroupKey('timeout=1200 s'), 'timeout=1200 s');
  assert.equal(settingGroupKey('search'), 'search');
});

test('classifyBenchmarkHarnessEval identifies dedicated, multi-harness and agent-vs-model evals cleanly', () => {
  assert.equal(classifyBenchmarkHarnessEval({ id: 'bench-explicit', harnessScope: 'agent-harness' }, undefined, 0, 0, false), 'harness-bench');
  assert.equal(classifyBenchmarkHarnessEval({ id: 'harness-leaderboard' }, undefined, 0, 0, false), 'harness-bench');
  assert.equal(classifyBenchmarkHarnessEval({ id: 'foo' }, { harnesses: 'system' }, 3, 2, false), 'multi-harness');
  assert.equal(classifyBenchmarkHarnessEval({ id: 'bar' }, {}, 2, 2, false), 'multi-harness');
  assert.equal(classifyBenchmarkHarnessEval({ id: 'baz' }, { harnesses: 'system' }, 1, 1, true), 'agent-vs-model');
  assert.equal(classifyBenchmarkHarnessEval({ id: 'single-sys' }, { harnesses: 'system' }, 1, 1, false), null);
  assert.equal(classifyBenchmarkHarnessEval({ id: 'plain' }, {}, 1, 0, false), null);
  assert.equal(classifyBenchmarkHarnessEval({ id: 'unboarded' }, undefined, 0, 0, false), null);
});

test('computeSameModelHarnessLifts enforces exact model, unit, non-blend, setting and better direction', () => {
  const input = synthInput();
  const canon = computeSameModelHarnessLifts(input, { canonicalOnly: true });
  assert.equal(canon.length, 2);

  // bench-risk (lower is better): spread = 45, betterHarness = Claude Code (20), worseHarness = Codex (65)
  const risk = canon.find((l) => l.benchmark === 'bench-risk')!;
  assert.ok(risk);
  assert.equal(risk.better, 'lower');
  assert.equal(risk.spread, 45);
  assert.equal(risk.betterHarness, 'Claude Code');
  assert.equal(risk.betterScore, 20);
  assert.equal(risk.worseHarness, 'Codex');
  assert.equal(risk.worseScore, 65);
  assert.equal(risk.lowScore, 20);
  assert.equal(risk.highScore, 65);

  // bench-cap: Terminus 2 (40) -> Claude Code (70), spread = 30. Blend (99) and low-effort Codex (15) excluded!
  const cap = canon.find((l) => l.benchmark === 'bench-cap')!;
  assert.ok(cap);
  assert.equal(cap.better, 'higher');
  assert.equal(cap.spread, 30);
  assert.equal(cap.worseHarness, 'Terminus 2');
  assert.equal(cap.betterHarness, 'Claude Code');
  assert.equal(cap.bothCanonical, true);

  // bench-elo must not appear because unit !== '%'
  assert.equal(canon.find((l) => l.benchmark === 'bench-elo'), undefined);

  // All lifts (non-canonical included) sees LeTestBroken (1) -> Claude Code (70) = 69pp
  const all = computeSameModelHarnessLifts(input, { canonicalOnly: false });
  const capAll = all.find((l) => l.benchmark === 'bench-cap')!;
  assert.equal(capAll.spread, 69);
  assert.equal(capAll.bothCanonical, false);
});

test('computeHarnessScorecard computes direction-adjusted paired lifts and canonical ranks', () => {
  const input = synthInput();
  const card = computeHarnessScorecard(input);
  const cc = card.find((h) => h.id === 'claude-code')!;
  const codex = card.find((h) => h.id === 'codex')!;
  const term = card.find((h) => h.id === 'terminus-2')!;

  assert.equal(cc.isLabNative, true);
  assert.equal(cc.makerName, 'Anthropic');
  assert.equal(cc.benchmarksCovered, 4);
  // Paired lifts for Claude Code: +30pp vs Terminus 2 on bench-cap, +45pp (lower is better!) vs Codex on bench-risk -> mean +37.5pp
  assert.equal(cc.pairedVsOtherCount, 2);
  assert.equal(cc.avgLiftVsOther, 37.5);
  assert.equal(cc.pairedVsRefCount, 1);
  assert.equal(cc.avgLiftVsRef, 30);

  // Codex lost by 45pp on bench-risk (higher risk score 65 vs 20)
  assert.equal(codex.avgLiftVsOther, -45);
  // Terminus 2 lost by 30pp to Claude Code on bench-cap
  assert.equal(term.avgLiftVsOther, -30);
});

test('computeAllHarnessEvals, computeHarnessTrend and computeEvalFrameworksAndMetaBoards work end to end', () => {
  const input = synthInput();
  const evals = computeAllHarnessEvals(input);
  const ids = new Set(evals.map((e) => e.id));
  assert.ok(ids.has('bench-cap'));
  assert.ok(ids.has('bench-risk'));
  assert.ok(ids.has('bench-elo'));
  assert.ok(ids.has('bench-agent-vs-model'));
  assert.ok(ids.has('bench-explicit'));
  assert.ok(!ids.has('bench-plain'));

  const trend = computeHarnessTrend(input.benchmarks, ids, '2026-12-10');
  const y2026 = trend.annual.find((y) => y.year === '2026')!;
  assert.equal(y2026.harnessEvals, 4);
  assert.equal(y2026.totalBenchmarks, 4);
  assert.equal(y2026.sharePct, 100);
  const y2024 = trend.annual.find((y) => y.year === '2024')!;
  assert.equal(y2024.harnessEvals, 0);
  assert.equal(y2024.totalBenchmarks, 1);

  const fws = computeEvalFrameworksAndMetaBoards(input.resources, input.benchmarks);
  assert.equal(fws.length, 2); // inspect-ai resource + bench-explicit dedicated harness benchmark; guide excluded
  assert.ok(fws.some((f) => f.id === 'inspect-ai' && f.kind === 'eval-framework'));
  assert.ok(fws.some((f) => f.id === 'bench-explicit' && f.catalogHref === '/benchmarks/bench-explicit/'));
});

test('live data/harnesses.json preserves original entries, resolves uniquely and passes analytics invariants', () => {
  const harnesses = readJson<Harness[]>(dataPath('harnesses.json'));
  const benchmarks = readJson<Benchmark[]>(dataPath('benchmarks.json'));
  const models = readJson<Model[]>(dataPath('models.json'));
  const labs = readJson<Lab[]>(dataPath('labs.json'));
  const resources = readJson<Resource[]>(dataPath('resources.json'));
  const lb = readScores();

  // All 16 original harness ids must remain intact
  const original16 = [
    'terminus-2', 'mini-swe-agent', 'claude-code', 'codex', 'gemini-cli', 'antigravity',
    'grok-build', 'muse-code', 'kimi-code', 'deepseek-harness', 'mistral-vibe', 'cowork',
    'cursor-cli', 'devin', 'arca', 'opencode',
  ];
  const hIds = new Set(harnesses.map((h) => h.id));
  for (const id of original16) assert.ok(hIds.has(id), `missing original harness ${id}`);
  assert.ok(harnesses.length >= 50, `expected expanded harness registry, got ${harnesses.length}`);

  // Zero alias collisions across the entire registry
  const seen = new Map<string, string>();
  for (const h of harnesses) {
    assert.ok(['reference', 'agent', 'eval-framework'].includes(h.kind), `bad kind on ${h.id}`);
    for (const n of [h.id, h.name, ...h.aliases]) {
      const k = harnessKey(n);
      assert.ok(!seen.has(k) || seen.get(k) === h.id, `alias collision "${n}" between ${seen.get(k)} and ${h.id}`);
      seen.set(k, h.id);
    }
  }
  const idx = buildHarnessIndex(harnesses);
  assert.equal(resolveHarness('Claude Code', idx)?.id, 'claude-code');
  assert.equal(resolveHarness('OpenHands', idx)?.id, 'openhands');
  assert.equal(resolveHarness('Inspect', idx)?.id, 'inspect-ai');
  // Board-scoped GenericAgent disambiguation: BrowserGym/AgentLab vs lsdefine/GenericAgent
  assert.equal(resolveHarness('GenericAgent', idx, { benchmark: 'miniwob-plus-plus' })?.id, 'agentlab-genericagent');
  assert.equal(resolveHarness('GenericAgent', idx, { benchmark: 'webarena-pro' })?.id, 'agentlab-genericagent');
  assert.equal(resolveHarness('GenericAgent', idx, { benchmark: 'claw-swe-bench' })?.id, 'genericagent');
  assert.equal(resolveHarness('GenericAgent', idx, { benchmark: 'gaia' })?.id, 'genericagent');
  assert.equal(resolveHarness('GenericAgent', idx, { benchmark: 'sea-eval-2026' })?.id, 'genericagent');
  assert.equal(resolveHarness('AgentLab GenericAgent', idx)?.id, 'agentlab-genericagent');

  // Run analytics on live catalog and assert core invariants
  const taxSrc = readFileSync(join(ROOT, 'src', 'lib', 'taxonomy.ts'), 'utf8');
  const areaMap = new Map<string, string>();
  for (const m of taxSrc.matchAll(/id:\s*'([\w-]+)',\s*name:\s*'[^']*',[\s\S]*?categories:\s*\[([^\]]*)\]/g))
    for (const cat of m[2].matchAll(/'([\w-]+)'/g)) areaMap.set(cat[1], m[1]);
  const rows = [
    ...lb.rows.map((r) => ({
      benchmark: String(r[0]),
      model: String(r[1]),
      setting: (r[2] as string | null | undefined) ?? null,
      harness: (r[3] as string | null | undefined) ?? null,
      value: Number(r[4]),
      info: r[9] as ScoreInfo | undefined,
    })),
    ...(lb.others ?? []).map((r) => ({
      benchmark: String(r[0]),
      model: '',
      name: String(r[1]),
      setting: (r[2] as string | null | undefined) ?? null,
      harness: (r[3] as string | null | undefined) ?? null,
      value: Number(r[4]),
      info: r[9] as ScoreInfo | undefined,
    })),
  ];
  const input: HarnessEvalInput = {
    benchmarks,
    models,
    labs,
    harnesses,
    resources,
    boards: lb.boards,
    rows,
    areaOf: (c) => (c && areaMap.get(c)) || 'other',
    asOf: lb.retrieved ?? '2026-12-10',
  };

  const evals = computeAllHarnessEvals(input);
  assert.ok(evals.length >= 600, `expected >= 600 harness evals, got ${evals.length}`);

  const modelIds = new Set(models.map((m) => m.id));
  const benchIds = new Set(benchmarks.map((b) => b.id));
  const lifts = computeSameModelHarnessLifts(input, { canonicalOnly: true });
  assert.ok(lifts.length >= 500, `expected >= 500 canonical same-model lifts, got ${lifts.length}`);
  for (const l of lifts) {
    assert.ok(benchIds.has(l.benchmark), `unknown benchmark ${l.benchmark}`);
    assert.ok(modelIds.has(l.model), `unknown model ${l.model}`);
    assert.equal(l.unit, '%');
    assert.ok(l.lowScore >= 0 && l.highScore <= 100 && l.highScore > l.lowScore);
    assert.ok(l.spread > 0);
    assert.notEqual(l.lowHarnessId, l.highHarnessId);
    assert.equal(l.bothCanonical, true);
    if (l.better === 'lower') {
      assert.equal(l.betterScore, l.lowScore);
      assert.equal(l.worseScore, l.highScore);
    } else {
      assert.equal(l.betterScore, l.highScore);
      assert.equal(l.worseScore, l.lowScore);
    }
  }

  // Dedicated harness benchmark ids must all exist in benchmarks.json
  for (const id of DEDICATED_HARNESS_BENCHMARKS) assert.ok(benchIds.has(id), `unknown dedicated harness benchmark ${id}`);
});

test('db-schema exposes harnesses table, harness_evals view and harness columns', () => {
  const harnessesTable = TABLES.find((t) => t.name === 'harnesses');
  assert.ok(harnessesTable, 'missing harnesses table in db-schema');
  assert.deepEqual(
    harnessesTable.cols.map((c) => c.name),
    ['id', 'name', 'maker', 'kind', 'url', 'aliases'],
  );

  const boardsTable = TABLES.find((t) => t.name === 'boards')!;
  assert.ok(boardsTable.cols.some((c) => c.name === 'harnesses'));
  assert.ok(boardsTable.cols.some((c) => c.name === 'reference'));

  const scoresTable = TABLES.find((t) => t.name === 'scores')!;
  assert.ok(scoresTable.cols.some((c) => c.name === 'harness_id'));

  const harnessEvalsView = VIEWS.find((v) => v.name === 'harness_evals');
  assert.ok(harnessEvalsView, 'missing harness_evals view in db-schema');
  assert.ok(harnessEvalsView.sql.includes('from benchmarks'));
  assert.ok(harnessEvalsView.sql.includes('left join scores'));
});

test('reference protocols have evidence and do not create a scored run or comparison', () => {
  const input = synthInput();
  const ids = new Set(input.harnesses.filter((h) => h.kind === 'reference').map((h) => h.id));
  const source = 'https://example.org/protocol';
  const referenceHarness = { id: 'terminus-2', source };
  const record = { id: 'protocol', name: 'Protocol', referenceHarness, evidence: [source] };
  checkReferenceHarness(record, ids);
  checkReferenceHarness({ id: 'unlinked' }, ids);
  for (const bad of [null, [], 'terminus-2', {}, { id: 'unknown', source }, { id: 'codex', source }])
    assert.throws(() => checkReferenceHarness({ ...record, referenceHarness: bad }, ids), /registered reference/);
  for (const url of ['', 'http://example.org', 'javascript:bad', 'about:blank', 'https://'])
    assert.throws(() => checkReferenceHarness({ ...record, evidence: [url], referenceHarness: { ...referenceHarness, source: url } }, ids), /source/);
  assert.throws(() => checkReferenceHarness({ ...record, evidence: [] }, ids), /source/);
  for (const other of [{ harnessScope: 'agent-harness' }, { productScope: 'product-only' }, { id: 'harness-bench' }])
    assert.throws(() => checkReferenceHarness({ ...record, ...other }, ids), /evaluate models/);
  const withRef = { ...input, benchmarks: [...input.benchmarks, record] };
  assert.deepEqual(computeAllHarnessEvals(withRef), computeAllHarnessEvals(input));
  assert.deepEqual(computeHarnessScorecard(withRef), computeHarnessScorecard(input));
  assert.deepEqual(computeSameModelHarnessLifts(withRef), computeSameModelHarnessLifts(input));
  assert.deepEqual(TABLES.find((t) => t.name === 'reference_harnesses')?.cols.map((c) => c.name), ['benchmark', 'harness_id', 'source']);
});

test('a descriptive comparison identifies both harnesses without inventing results or paired model lifts', () => {
  const input = synthInput();
  const before = computeHarnessScorecard(input);
  const paired = computeSameModelHarnessLifts(input, { canonicalOnly: true });
  const benchmarks = input.benchmarks.map((b) =>
    b.id === 'bench-explicit' ? { ...b, descriptiveHarnesses: ['codex', 'claude-code'] } : b);
  const compared = { ...input, benchmarks };
  const e = computeAllHarnessEvals(compared).find((b) => b.id === 'bench-explicit')!;
  assert.equal(e.scope, 'harness-bench');
  assert.equal(e.boardKind, 'comparison');
  assert.equal(e.distinctHarnesses, 2);
  assert.deepEqual(e.canonicalHarnesses.map((h) => h.id), ['claude-code', 'codex']);
  assert.equal(e.modelCount, 0);
  assert.equal(e.entryCount, 0);
  assert.equal(e.maxSameModelSpread, null);
  assert.deepEqual(computeHarnessScorecard(compared), before);
  assert.deepEqual(computeSameModelHarnessLifts(compared, { canonicalOnly: true }), paired);
});

test('a harness evaluation keeps its entries when leaderboard updates stop', () => {
  const input = synthInput();
  const board = { retrieved: '2026-12-01', local: true };
  const boards = { ...input.boards, 'bench-explicit': board };
  const recent = computeAllHarnessEvals({ ...input, boards, asOf: '2026-12-04' }).find(e => e.id === 'bench-explicit')!;
  const stale = computeAllHarnessEvals({ ...input, boards, asOf: '2026-12-08' }).find(e => e.id === 'bench-explicit')!;
  assert.equal(recent.boardKind, 'live');
  assert.deepEqual(stale, { ...recent, boardKind: 'stopped' });
});
