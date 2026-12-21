import assert from 'node:assert/strict';
import test from 'node:test';
import { readJson, dataPath } from './util.ts';
import { indexParticipants } from '../../src/lib/measure-participants.ts';
import type { MeasureTables } from '../../src/lib/measure-tables.ts';
import { readScores } from './scores.ts';
import { DEDICATED_HARNESS_BENCHMARKS } from '../../src/lib/harness-analytics.ts';
import {
  buildProductIndex,
  computeAllProductEvals,
  computeProductScorecard,
  computeProductTrend,
  computeProductVsApiLifts,
  isKaggleCompetitionBoard,
  observedProductDate,
  productForRow,
  resolveProduct,
} from '../../src/lib/product-analytics.ts';
import type { Benchmark, Lab, Model, Product, Score } from '../../src/lib/types.ts';

const SAMPLE_PRODUCTS: Product[] = [
  {
    id: 'chatgpt',
    name: 'ChatGPT',
    aliases: ['ChatGPT Web App', 'ChatGPT desktop app'],
    harnessAliases: ['ChatGPT'],
    maker: 'openai',
    kind: 'assistant',
    backing: 'routed',
    url: 'https://chatgpt.com',
  },
  {
    id: 'claude-ai',
    name: 'Claude.ai',
    aliases: ['Claude desktop app', 'Claude Web App'],
    maker: 'anthropic',
    kind: 'assistant',
    backing: 'selectable',
    url: 'https://claude.ai',
  },
  {
    id: 'devin',
    name: 'Devin',
    aliases: ['Devin AI'],
    maker: 'cognition',
    kind: 'coding-ide',
    backing: 'opaque',
    harnessId: 'devin',
    url: 'https://cognition.ai',
  },
  {
    id: 'v0',
    name: 'v0',
    aliases: ['Vercel v0'],
    maker: 'Vercel',
    kind: 'coding-ide',
    backing: 'routed',
    url: 'https://v0.dev',
  },
];

test('product matcher guards bare ChatGPT, Kaggle competitor handles and versioned v0 models', () => {
  const idx = buildProductIndex(SAMPLE_PRODUCTS);
  // Bare unlisted "ChatGPT" from 2023 papers must NOT match hosted ChatGPT product
  assert.equal(resolveProduct(idx, 'ChatGPT', { fromHarness: false }), undefined);
  // Explicit harness "ChatGPT" or unlisted "ChatGPT Web App" DOES match
  assert.equal(resolveProduct(idx, 'ChatGPT', { fromHarness: true })?.id, 'chatgpt');
  assert.equal(resolveProduct(idx, 'ChatGPT Web App', { fromHarness: false })?.id, 'chatgpt');
  // Unlisted "v0" matches Vercel v0, while "mistral-7b-v0-1" never matches
  assert.equal(resolveProduct(idx, 'v0', { fromHarness: false })?.id, 'v0');
  assert.equal(resolveProduct(idx, 'mistral-7b-v0-1', { fromHarness: false }), undefined);
  // Kaggle competition user handle "Devin" stays out
  const kaggleBoard = { url: 'https://www.kaggle.com/competitions/asap-essay-scoring-2/leaderboard' };
  assert.equal(isKaggleCompetitionBoard(kaggleBoard), true);
  assert.equal(productForRow(idx, { benchmark: 'asap-essay-scoring-2', model: '', name: 'Devin', harness: null }, kaggleBoard), undefined);
  // Real non-competition board "Devin" matches
  assert.equal(productForRow(idx, { benchmark: 'company-agent-bench', model: '', name: 'Devin', harness: null }, { url: 'https://example.com' })?.id, 'devin');
});

test('observedProductDate prioritizes explicit run dates over board read dates and never inherits model release dates', () => {
  const board = { retrieved: '2026-12-10' };
  assert.deepEqual(observedProductDate({ model: 'claude-opus-5-5', date: '2026-09-22', info: { run: '2026-11-30' } }, board), {
    date: '2026-11-30',
    approx: false,
  });
  // Matched model row without info.run falls back to approx board.retrieved, NOT model.released (date)
  assert.deepEqual(observedProductDate({ model: 'claude-opus-5-5', date: '2026-09-22' }, board), {
    date: '2026-12-10',
    approx: true,
  });
  assert.deepEqual(observedProductDate({ model: '', date: '2026-12-03', info: { reportedRelease: '2026-12-03' } }, board), {
    date: '2026-12-10',
    approx: true,
  });
  // Unlisted row's own board date is exact
  assert.deepEqual(observedProductDate({ model: '', date: '2026-12-03' }, board), {
    date: '2026-12-03',
    approx: false,
  });
});

test('computeProductVsApiLifts, scorecard and evals compute paired lifts and ranks accurately', () => {
  const benchmarks: Benchmark[] = [
    { id: 'mixed-b', name: 'Mixed Bench', category: 'work', released: '2026-06', unit: '%', better: 'higher' },
    { id: 'prod-only', name: 'Product Bench', category: 'agents', released: '2026-11', unit: '%', better: 'higher' },
  ];
  const models: Model[] = [{ id: 'claude-opus-5-5', name: 'Claude Opus 5.5', lab: 'anthropic', released: '2026-09-22' }];
  const labs: Lab[] = [
    { id: 'anthropic', name: 'Anthropic', aliases: [] },
    { id: 'openai', name: 'OpenAI', aliases: [] },
  ];
  const rows: Score[] = [
    { benchmark: 'mixed-b', model: 'claude-opus-5-5', value: 40, unit: '%', harness: 'Raw API', source: 'leaderboard' },
    { benchmark: 'mixed-b', model: 'claude-opus-5-5', value: 62, unit: '%', harness: 'Claude desktop app', source: 'leaderboard' },
    { benchmark: 'mixed-b', model: 'claude-opus-5-5', value: 55, unit: '%', harness: 'ChatGPT', source: 'leaderboard' },
    { benchmark: 'prod-only', model: '', name: 'ChatGPT Web App', value: 78, unit: '%', source: 'leaderboard', date: '2026-12-01' },
    { benchmark: 'prod-only', model: '', name: 'Claude Web App', value: 72, unit: '%', source: 'leaderboard', date: '2026-12-01' },
  ];
  const input = {
    benchmarks,
    models,
    labs,
    products: SAMPLE_PRODUCTS,
    boards: { 'mixed-b': { harnesses: 'system' as const, retrieved: '2026-12-10' }, 'prod-only': { retrieved: '2026-12-10' } },
    rows,
    areaOf: (c?: string) => c ?? 'other',
  };

  const lifts = computeProductVsApiLifts(input);
  assert.equal(lifts.length, 2);
  assert.equal(lifts[0].productId, 'claude-ai');
  assert.equal(lifts[0].lift, 22);
  assert.equal(lifts[1].productId, 'chatgpt');
  assert.equal(lifts[1].lift, 15);

  const evals = computeAllProductEvals(input);
  assert.equal(evals.length, 2);
  assert.equal(evals.find((e) => e.id === 'prod-only')?.scope, 'product-only');
  assert.equal(evals.find((e) => e.id === 'mixed-b')?.scope, 'mixed');
  const paused = computeAllProductEvals({ ...input, boards: {
    ...input.boards, 'prod-only': { ...input.boards['prod-only'], url: 'https://voicearena.com/example' },
  } });
  assert.deepEqual(paused.find((e) => e.id === 'prod-only'),
    { ...evals.find((e) => e.id === 'prod-only'), boardKind: 'paused' });

  const sc = computeProductScorecard(input);
  const claude = sc.find((p) => p.id === 'claude-ai')!;
  const chatgpt = sc.find((p) => p.id === 'chatgpt')!;
  assert.equal(claude.wins, 1);
  assert.equal(chatgpt.wins, 1);
  assert.equal(claude.avgApiLift, 22);

  const trend = computeProductTrend(benchmarks, evals);
  assert.equal(trend.annual.find((y) => y.year === '2026')?.productEvals, 2);
});

test('real data/products.json has zero empty stubs, covers personal-agent kind, and blocks false positives', () => {
  const products = readJson<Product[]>(dataPath('products.json'));
  const benchmarks = readJson<Benchmark[]>(dataPath('benchmarks.json'));
  const models = readJson<Model[]>(dataPath('models.json'));
  const labs = readJson<Lab[]>(dataPath('labs.json'));
  const lb = readScores() as { boards: Record<string, any>; rows: any[][]; others?: any[][] };
  const rows: Score[] = [
    ...lb.rows.map((r) => ({ benchmark: r[0], model: r[1], setting: r[2], harness: r[3], value: r[4], date: r[5], info: r[9], source: 'leaderboard' as const, unit: '%' })),
    ...(lb.others ?? []).map((r) => ({ benchmark: r[0], model: '', name: r[1], setting: r[2], harness: r[3], value: r[4], date: r[5], info: r[9], source: 'leaderboard' as const, unit: '%' })),
  ];
  assert.ok(products.length >= 100, `expected >= 100 products, got ${products.length}`);
  const personalAgents = products.filter((p) => p.kind === 'personal-agent');
  assert.ok(personalAgents.length >= 15, `expected >= 15 personal-agent products, got ${personalAgents.length}`);
  assert.equal(products.find((p) => p.id === 'meta-muse')?.kind, 'personal-agent');
  assert.equal(products.find((p) => p.id === 'meta-ai')?.kind, 'assistant');
  assert.equal(products.find((p) => p.id === 'grok-bot')?.kind, 'personal-agent');
  assert.equal(products.find((p) => p.id === 'grok-app')?.kind, 'assistant');
  assert.equal(products.find((p) => p.id === 'chatgpt-dots')?.kind, 'personal-agent');
  assert.equal(products.find((p) => p.id === 'claude-duet')?.kind, 'personal-agent');
  assert.equal(products.find((p) => p.id === 'gemini-spark')?.kind, 'personal-agent');

  const idx = buildProductIndex(products);
  const sc = computeProductScorecard({ benchmarks, models, labs, products, boards: lb.boards, rows, areaOf: (c) => c ?? 'other' });
  // Keep every prior leaderboard participant covered. A product whose only
  // result is a separate study must have an explicit, scored source row.
  const studyOnly = sc.filter(p => p.benchmarksCovered === 0);
  assert.deepEqual(studyOnly.map(p => p.id), ['lusor-cloud']);
  const tables = readJson<MeasureTables>(dataPath('measure-tables.json'));
  const participants = indexParticipants(tables).product;
  for (const product of studyOnly) {
    const studies = participants.get(product.id) ?? [];
    assert.ok(studies.some(({ table, entries }) => entries.some(({ row }) =>
      table.columns.some((column, i) => column.kind === 'score' && Number.isFinite(row.values[i])))),
    'No task scores for ' + product.id);
  }

  // Ensure Kaggle essay competition competitor "Devin" is not credited to Cognition Devin
  const devin = sc.find((p) => p.id === 'devin')!;
  assert.equal(devin.sampleBenchmarks.some((b) => b.id === 'asap-essay-scoring-2'), false);
  // Ensure METR hcast "duet" scaffold is not credited to Claude Duet
  const duet = sc.find((p) => p.id === 'claude-duet')!;
  assert.equal(duet.sampleBenchmarks.some((b) => b.id === 'hcast'), false);
  // Ensure GTO Wizard poker bot "harvey" is not credited to Harvey Legal AI
  assert.equal(productForRow(idx, { benchmark: 'gto-wizard-benchmark', model: '', name: 'harvey', harness: null }, lb.boards['gto-wizard-benchmark']), undefined);
  // Ensure GLEE user negotiation bot "gamma" is not credited to Gamma presentation app
  assert.equal(productForRow(idx, { benchmark: 'glee', model: '', name: 'gamma', harness: 'gamma' }, lb.boards['glee']), undefined);
  // Ensure image-generation model "Muse" on gecko is not credited to Meta Muse, while personal-agent-bench-micro1 "Muse" IS
  assert.equal(productForRow(idx, { benchmark: 'gecko', model: '', name: 'Muse', harness: null }, lb.boards['gecko']), undefined);
  assert.equal(productForRow(idx, { benchmark: 'personal-agent-bench-micro1', model: '', name: 'Muse', harness: null }, lb.boards['personal-agent-bench-micro1'])?.id, 'meta-muse');
  // Ensure bare "claude" harness on coding CLI boards is not credited to Claude.ai web app, while Daloopa IS
  assert.equal(productForRow(idx, { benchmark: 'ts-bench-v1', model: 'glm-4-6', harness: 'claude' }, lb.boards['ts-bench-v1']), undefined);
  assert.equal(productForRow(idx, { benchmark: 'daloopa-financial-retrieval', model: 'claude-opus-4-1', harness: 'Claude' }, lb.boards['daloopa-financial-retrieval'])?.id, 'claude-ai');
  // Ensure Continue.dev's Instinct next-edit model is not credited to Instinct personal agent, while personal-agent-bench-micro1 IS
  assert.equal(productForRow(idx, { benchmark: 'instinct-next-edit', model: '', name: 'Instinct', harness: null }, lb.boards['instinct-next-edit']), undefined);
  assert.equal(productForRow(idx, { benchmark: 'personal-agent-bench-micro1', model: '', name: 'Instinct', harness: null }, lb.boards['personal-agent-bench-micro1'])?.id, 'instinct');
  // Ensure DRI German election chatbot audit resolves bare consumer chatbot harnesses (including Copilot -> Microsoft Copilot)
  const driBoard = lb.boards['dri-german-federal-election-chatbot-audit-2025'];
  assert.equal(productForRow(idx, { benchmark: 'dri-german-federal-election-chatbot-audit-2025', model: '', name: 'Copilot (DRI audit, February 2025)', harness: 'Copilot' }, driBoard)?.id, 'microsoft-copilot');
  assert.equal(productForRow(idx, { benchmark: 'dri-german-federal-election-chatbot-audit-2025', model: '', name: 'Grok (DRI audit, February 2025)', harness: 'Grok' }, driBoard)?.id, 'grok-app');
  assert.equal(productForRow(idx, { benchmark: 'dri-german-federal-election-chatbot-audit-2025', model: '', name: 'Gemini (DRI audit, February 2025)', harness: 'Gemini' }, driBoard)?.id, 'gemini-app');
  assert.equal(productForRow(idx, { benchmark: 'dri-german-federal-election-chatbot-audit-2025', model: '', name: 'ChatGPT Turbo (DRI audit, February 2025)', harness: 'ChatGPT Turbo' }, driBoard)?.id, 'chatgpt');
  assert.equal(productForRow(idx, { benchmark: 'dri-german-federal-election-chatbot-audit-2025', model: '', name: 'Perplexity (DRI audit, February 2025)', harness: 'Perplexity' }, driBoard)?.id, 'perplexity');

  // Product-only benchmarks and dedicated harness benchmarks must stay cleanly disjoint
  const prodOnlyIds = new Set(benchmarks.filter((b) => b.productScope === 'product-only').map((b) => b.id));
  const dedicatedHarnessIds = new Set(
    benchmarks.filter((b) => !!b.harnessScope || DEDICATED_HARNESS_BENCHMARKS.has(b.id)).map((b) => b.id),
  );
  const overlap = [...prodOnlyIds].filter((id) => dedicatedHarnessIds.has(id));
  assert.deepEqual(overlap, [], `product-only and dedicated-harness sets overlapped on: ${overlap.join(', ')}`);
  assert.ok(prodOnlyIds.size >= 50, `expected >= 50 product-only benchmarks, got ${prodOnlyIds.size}`);
  assert.ok(dedicatedHarnessIds.size >= 40, `expected >= 40 dedicated harness benchmarks, got ${dedicatedHarnessIds.size}`);
});

test('Board aliases require the exact product, board and harness on an unlisted row', () => {
  const products = readJson<Product[]>(dataPath('products.json'));
  const idx = buildProductIndex(products);
  const board = { url: 'https://example.com' };
  const match = (benchmark: string, name: string, harness: string | null = null, model = '') =>
    productForRow(idx, { benchmark, name, harness, model }, board)?.id;
  assert.equal(match('androidworld', 'Lusor Cloud'), 'lusor-cloud');
  assert.equal(match('androidworld', 'Lusor Local'), undefined);
  assert.equal(match('androidworld', 'Lusor'), undefined);
  assert.equal(match('unrelated', 'Lusor Cloud'), undefined);
  assert.equal(match('slidebench-org', 'AutoPresent', 'AutoPresent'), 'autopresent-powerpoint');
  assert.equal(match('slidesgen-bench', 'AutoPresent', 'AutoPresent'), undefined);
  assert.equal(match('slidebench-org', 'AutoPresent', 'Other'), undefined);
  assert.equal(match('slidebench-org', 'AutoPresent', 'AutoPresent', 'other-model'), undefined);
  assert.equal(match('cozzo-ai-receptionist-round-5', 'Millis', 'Millis'), 'millis-ai');
  assert.equal(match('cozzo-ai-receptionist-round-5', 'Millis'), undefined);
  assert.equal(match('ai-forensics-selected-moderation-api', 'Gemini'), 'gemini-app');
  assert.equal(match('unrelated', 'Gemini'), undefined);
  assert.equal(match('superclue-deepresearch', 'Deep Research(Plus)'), 'openai-deep-research');
  assert.equal(match('superclue-deepresearch', 'Deep Research(Pro) [Google]'), 'gemini-deep-research');
  assert.equal(match('superclue-deepresearch', 'Deep Research(Pro) [Perplexity AI]'), 'perplexity');
  assert.equal(match('superclue-deepresearch', 'Deep Research(Pro)'), undefined);
  assert.equal(match('unrelated', 'Deep Research(Plus)'), undefined);
  assert.equal(match('unrelated', 'Deep Research(Pro) [Google]'), undefined);
  for (const product of products) {
    for (const alias of product.boardAliases ?? []) {
      assert.equal(match(alias.benchmark, alias.name, alias.harness), product.id, JSON.stringify(alias));
    }
  }
  const scoped = products.find(p => p.id === 'autopresent-powerpoint')!;
  assert.throws(() => buildProductIndex([scoped, { ...scoped, id: 'other' }]), /Duplicate board product alias/);
});

test('WebBench credits Operator separately and never pairs Copilot against Autonomous', () => {
  const id = 'webbench-halluminate', model = 'openai-cua';
  const products = readJson<Product[]>(dataPath('products.json'));
  const index = buildProductIndex(products);
  const cloud = { benchmark: id, model: '', name: 'Browser Use Cloud' };
  assert.equal(productForRow(index, cloud)?.id, 'browser-use-cloud');
  assert.equal(productForRow(index, { ...cloud, benchmark: 'webgames' }), undefined);
  assert.equal(productForRow(index, { benchmark: id, model: '', name: 'Browser Use' }), undefined);
  const inputs = {
    models: readJson<Model[]>(dataPath('models.json')), labs: readJson<Lab[]>(dataPath('labs.json')),
    benchmarks: readJson<Benchmark[]>(dataPath('benchmarks.json')), products, boards: { [id]: {} },
    rows: [
      { benchmark: id, model, unit: '%', source: 'leaderboard' as const, setting: 'Autonomous', value: 59.8 },
      { benchmark: id, model, unit: '%', source: 'leaderboard' as const, setting: 'Human-in-the-loop', harness: 'OpenAI Operator', value: 76.47 },
    ],
    areaOf: () => 'Computer use',
  };
  assert.equal(productForRow(index, inputs.rows[0]), undefined);
  assert.equal(productForRow(index, inputs.rows[1])?.id, 'operator');
  assert.deepEqual(computeProductVsApiLifts(inputs), []);
  const control = structuredClone(inputs.rows);
  control[0].setting = control[1].setting;
  assert.equal(computeProductVsApiLifts({ ...inputs, rows: control }).length, 1);
});
