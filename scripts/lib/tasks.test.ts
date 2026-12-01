// Tests for /contribute/ open task and broken-board detection: run with `npm test`.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { brokenBoards, openTasks, type TaskInput } from '../../src/lib/tasks.ts';
import type { Benchmark } from '../../src/lib/types.ts';

const bench = (id: string, name = id, leaderboard?: string): Benchmark =>
  ({
    id,
    name,
    category: 'reasoning',
    access: 'public',
    scoring: 'exact',
    released: '2026-01',
    level: 'graduate',
    ...(leaderboard ? { links: { leaderboard, paper: 'https://arxiv.org/abs/2601.00001' } } : { links: { paper: 'https://arxiv.org/abs/2601.00001' } }),
  }) as unknown as Benchmark;

const baseInput = (overrides: Partial<TaskInput> = {}): TaskInput => ({
  site: 'https://www.benchmarkalmanac.com',
  benchmarks: [],
  models: [],
  docs: [],
  boards: {},
  epoch: new Set(),
  modelPages: new Set(),
  modelScores: new Map(),
  levels: ['graduate'],
  finds: [],
  rejected: [],
  audits: [],
  ...overrides,
});

test('healthy static paper boards are not flagged as broken when retrieved before full sync', () => {
  const broken = brokenBoards(
    {
      'live-a': { retrieved: '2026-11-30' },
      'live-b': { retrieved: '2026-11-30' },
      'paper-ok': { retrieved: '2026-11-18', static: 'paper' },
      'paper-failed': { retrieved: '2026-11-18', static: 'paper', failed: { date: '2026-11-30', error: '404' } },
    },
    undefined,
    '2026-11-30',
  );
  assert.equal(broken.has('live-a'), false);
  assert.equal(broken.has('live-b'), false);
  assert.equal(broken.has('paper-ok'), false);
  assert.deepEqual(broken.get('paper-failed'), { date: '2026-11-30', error: '404' });
});

test('paper boards with live sources are treated as daily boards', () => {
  const broken = brokenBoards(
    {
      'live-a': { retrieved: '2026-11-30' },
      'live-b': { retrieved: '2026-11-30' },
      'paper-live-ok': { retrieved: '2026-11-30', static: 'paper', sources: { kaggle: {} } },
      'paper-live-stale': { retrieved: '2026-11-28', static: 'paper', sources: { kaggle: {} } },
    },
    undefined,
    '2026-11-30',
  );
  assert.equal(broken.has('paper-live-ok'), false);
  assert.deepEqual(broken.get('paper-live-stale'), { date: '2026-11-28', error: '' });
});

test('full sync date ignores bulk static paper dates and partial syncs do not flag healthy daily boards', () => {
  const broken = brokenBoards(
    {
      'paper-1': { retrieved: '2026-11-20', static: 'paper' },
      'paper-2': { retrieved: '2026-11-20', static: 'paper' },
      'paper-3': { retrieved: '2026-11-20', static: 'paper' },
      'live-a': { retrieved: '2026-11-30' },
      'live-b': { retrieved: '2026-11-30' },
      'live-partial': { retrieved: '2026-12-01' },
      'live-stale': { retrieved: '2026-11-29' },
    },
    undefined,
    '2026-12-01',
  );
  assert.equal(broken.has('paper-1'), false);
  assert.equal(broken.has('live-a'), false);
  assert.equal(broken.has('live-b'), false);
  assert.equal(broken.has('live-partial'), false);
  assert.deepEqual(broken.get('live-stale'), { date: '2026-11-29', error: '' });
});

test('local boards are flagged only when failed or at least 3 days stale', () => {
  const broken = brokenBoards(
    {
      'live-a': { retrieved: '2026-11-30' },
      'local-fresh': { retrieved: '2026-11-29', local: true },
      'local-2d': { retrieved: '2026-11-28', local: true },
      'local-3d': { retrieved: '2026-11-27', local: true },
      'local-failed': { retrieved: '2026-11-30', local: true, failed: { date: '2026-11-30', error: '403' } },
    },
    undefined,
    '2026-11-30',
  );
  assert.equal(broken.has('local-fresh'), false);
  assert.equal(broken.has('local-2d'), false);
  assert.deepEqual(broken.get('local-3d'), { date: '2026-11-27', error: '', local: true });
  assert.deepEqual(broken.get('local-failed'), { date: '2026-11-30', error: '403', local: true });
});

test('unread importers appear in broken tasks and are excluded from missing-importer tasks', () => {
  const groups = openTasks(
    baseInput({
      benchmarks: [
        bench('never-read', 'Never Read Bench', 'https://example.com/lb'),
        bench('needs-importer', 'Needs Importer Bench', 'https://example.com/new'),
        bench('local-stale', 'Local Stale Bench', 'https://example.com/local'),
      ],
      boards: {
        'local-stale': { retrieved: '2026-11-24', local: true },
      },
      unread: {
        'never-read': { since: '2026-11-23', date: '2026-11-30', error: '502 Bad Gateway' },
      },
      boardsRetrieved: '2026-11-30',
    }),
  );

  const broken = groups.find((g) => g.kind === 'broken')?.tasks ?? [];
  const importer = groups.find((g) => g.kind === 'importer')?.tasks ?? [];

  assert.deepEqual(
    importer.map((t) => t.id),
    ['importer:needs-importer'],
  );
  assert.deepEqual(
    broken.map((t) => t.id).sort(),
    ['broken:local-stale', 'broken:never-read'],
  );
  assert.match(broken.find((t) => t.id === 'broken:never-read')!.detail, /never read.*2026-11-23.*502 Bad Gateway/);
  assert.match(broken.find((t) => t.id === 'broken:local-stale')!.detail, /maintainer's computer.*2026-11-24/);
});

test('Artificial Analysis web and Hugging Face Space leaderboards are excluded from importer tasks', () => {
  const groups = openTasks(
    baseInput({
      benchmarks: [
        bench('aa-web', 'AA Web Board', 'https://artificialanalysis.ai/evaluations/sample'),
        bench('aa-hf', 'AA Image Arena', 'https://huggingface.co/spaces/ArtificialAnalysis/Text-to-Image-Leaderboard'),
        bench('normal-lb', 'Normal Board', 'https://example.com/leaderboard'),
      ],
    }),
  );
  const importer = groups.find((g) => g.kind === 'importer')?.tasks ?? [];
  assert.deepEqual(
    importer.map((t) => t.id),
    ['importer:normal-lb'],
  );
});
