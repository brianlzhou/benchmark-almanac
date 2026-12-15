import assert from 'node:assert/strict';
import test from 'node:test';
import { readJson, dataPath } from './util.ts';
import { readScores } from './scores.ts';
import { computeGymRows, computeGymSummary, githubSlug } from '../../src/lib/gym-analytics.ts';
import type { Benchmark, Gym } from '../../src/lib/types.ts';

test('githubSlug extracts owner/repo cleanly', () => {
  assert.equal(githubSlug('https://github.com/ServiceNow/BrowserGym'), 'ServiceNow/BrowserGym');
  assert.equal(githubSlug('https://github.com/SWE-Gym/SWE-Gym.git'), 'SWE-Gym/SWE-Gym');
  assert.equal(githubSlug('https://arxiv.org/abs/2412.05467'), null);
  assert.equal(githubSlug(undefined), null);
});

test('computeGymRows links eval-split, built-on and paired-training-gym benchmarks and joins live stars', () => {
  const gyms: Gym[] = [
    {
      id: 'browsergym',
      name: 'BrowserGym',
      kind: 'agent-sandbox',
      domain: 'web-browser',
      org: 'ServiceNow',
      released: '2024-06',
      description: 'Browser agent environment.',
      reality: 'sim',
      reward: 'verifiable',
      taskMode: 'fixed-pool',
      hasHeldOutEval: true,
      links: { repo: 'https://github.com/ServiceNow/BrowserGym' },
    },
    {
      id: 'swe-gym',
      name: 'SWE-Gym',
      kind: 'agent-sandbox',
      domain: 'coding-swe',
      org: 'OpenHands',
      released: '2024-12',
      description: 'Dockerized coding training gym.',
      reality: 'sim',
      reward: 'verifiable',
      taskMode: 'fixed-pool',
      hasHeldOutEval: false,
      links: { repo: 'https://github.com/SWE-Gym/SWE-Gym' },
    },
  ];
  const benchmarks: Benchmark[] = [
    { id: 'webarena', name: 'WebArena', category: 'computer-use-browser', released: '2023-07', envId: 'browsergym', gymScope: 'built-on' },
    { id: 'workarena', name: 'WorkArena', category: 'computer-use-browser', released: '2024-03', envId: 'browsergym', gymScope: 'built-on' },
    { id: 'swe-bench-verified', name: 'SWE-bench Verified', category: 'coding', released: '2024-08', envId: 'swe-gym', gymScope: 'paired-training-gym' },
  ];
  const rows = computeGymRows({
    gyms,
    benchmarks,
    boards: { webarena: { feed: 'https://robocolosseum.ai/api/test' }, 'swe-bench-verified': {} },
    github: { 'ServiceNow/BrowserGym': { stars: 950 } },
    areaOf: (c) => c ?? 'other',
  });
  assert.equal(rows[0].gym.id, 'browsergym');
  assert.equal(rows[0].stars, 950);
  assert.equal(rows[0].linkedCount, 2);
  assert.equal(rows[0].builtOnCount, 2);
  assert.equal(rows[0].linkedBenchmarks.find((b) => b.id === 'webarena')?.boardKind, 'paused');
  assert.equal(rows[0].linkedBenchmarks.find((b) => b.id === 'workarena')?.boardKind, 'none');
  assert.equal(rows[1].gym.id, 'swe-gym');
  assert.equal(rows[1].pairedCount, 1);

  const summary = computeGymSummary(rows);
  assert.equal(summary.totalGyms, 2);
  assert.equal(summary.domainsCovered, 2);
  assert.equal(summary.verifiableCount, 2);
  assert.equal(summary.linkedBenchmarksTotal, 3);
});

test('real data/gyms.json has valid cross-links to data/benchmarks.json and covers all 9 domains', () => {
  const gyms = readJson<Gym[]>(dataPath('gyms.json'));
  const benchmarks = readJson<Benchmark[]>(dataPath('benchmarks.json'));
  const lb = readScores() as { boards: Record<string, { static?: 'paper' }> };
  const gh = readJson<Record<string, { stars?: number }>>(dataPath('github.json'));
  const benchIds = new Set(benchmarks.map((b) => b.id));
  const gymIds = new Set(gyms.map((g) => g.id));

  for (const g of gyms) {
    if (g.benchmarkId) assert.equal(benchIds.has(g.benchmarkId), true, `gym ${g.id} references unknown benchmark ${g.benchmarkId}`);
  }
  for (const b of benchmarks) {
    if (b.envId) assert.equal(gymIds.has(b.envId), true, `benchmark ${b.id} references unknown envId ${b.envId}`);
  }

  const rows = computeGymRows({ gyms, benchmarks, boards: lb.boards, github: gh, areaOf: (c) => c ?? 'other' });
  const summary = computeGymSummary(rows);
  assert.ok(summary.totalGyms >= 90, `expected >= 90 gyms, got ${summary.totalGyms}`);
  assert.equal(summary.domainsCovered, 9);
  assert.ok(summary.linkedBenchmarksTotal >= 250, `expected >= 250 linked benchmarks, got ${summary.linkedBenchmarksTotal}`);
});
