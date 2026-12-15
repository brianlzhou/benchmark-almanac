import test from 'node:test';
import assert from 'node:assert/strict';
import { kaggleMeetsBar, kagglePath, parseFireworksSii, parseBenchmarksBio, parseSnorkelWp, parsePolarisBenchmarks, parseEvalAi, parseCodabench } from './leaderboards.ts';

test('a Kaggle benchmark is a find when an organization published it or five models are on its board', () => {
  const hfe = { slug: 'hfe', name: "Humanity's First Exam (HFE)", published: true, organization: { name: 'Google DeepMind', slug: 'deepmind' }, ownerUser: { userName: 'kencavanagh' }, version: {} };
  assert.equal(kagglePath(hfe), 'deepmind/hfe');
  assert.equal(kaggleMeetsBar(hfe), true);
  const community = (models: number) => ({ slug: 'grid-perception-reliability', published: true, ownerUser: { userName: 'flamki' }, version: { leaderboardModelVersionsCount: models } });
  assert.equal(kagglePath(community(5)), 'flamki/grid-perception-reliability');
  assert.equal(kaggleMeetsBar(community(5)), true);
  assert.equal(kaggleMeetsBar(community(4)), false);
  assert.equal(kagglePath({ ...community(9), published: false }), undefined);
});

test('parseFireworksSii keeps published benchmarks with at least 5 results', () => {
  const parsed = parseFireworksSii({
    benchmarks: [
      { id: 'defensive/dfbench', name: 'dfbench', status: 'published', result_count: 12, contributor: 'depthfirst' },
      { id: 'defensive/strix', name: 'StrixBench', status: 'published', result_count: 3, contributor: 'Strix' },
      { id: 'finance/draft', name: 'DraftBench', status: 'draft', result_count: 10, contributor: 'DraftCo' },
      { id: 'code/eval', name: 'CodeEval', status: 'published', results: [1, 2, 3, 4, 5] },
    ],
  });
  assert.deepEqual(
    parsed.map((b) => b.id),
    ['defensive/dfbench', 'code/eval'],
  );
});

test('parseBenchmarksBio extracts valid LatchBio benchmark records', () => {
  const parsed = parseBenchmarksBio({
    benchmarks: [
      { id: 'scbench', label: 'scBench', canonicalUrl: 'https://benchmarks.bio/scbench', description: 'Single-cell biology tasks.' },
      { id: '', label: 'Broken' },
    ],
  });
  assert.deepEqual(
    parsed.map((b) => b.label),
    ['scBench'],
  );
});

test('parseSnorkelWp decodes HTML entities and strips excerpt markup', () => {
  const parsed = parseSnorkelWp([
    {
      id: 20058,
      link: 'https://snorkel.ai/leaderboard/agents-last-exam/',
      date: '2026-10-26T15:54:40',
      title: { rendered: 'Agents&#8217; Last Exam V1.1' },
      excerpt: { rendered: '<p>Evaluating <strong>AI agents</strong> on long-horizon workflows.</p>' },
    },
    { id: 99, link: '', title: { rendered: 'No Link' } },
  ]);
  assert.deepEqual(parsed, [
    {
      id: '20058',
      name: 'Agents’ Last Exam V1.1',
      url: 'https://snorkel.ai/leaderboard/agents-last-exam/',
      excerpt: 'Evaluating AI agents on long-horizon workflows.',
      date: '2026-10-26',
    },
  ]);
});

test('parsePolarisBenchmarks keeps only featured or certified benchmarks', () => {
  const parsed = parsePolarisBenchmarks({
    data: [
      { id: '1', name: 'ADME-Bench', slug: 'adme-bench', isFeatured: true, owner: { slug: 'polaris' }, description: 'Molecular ADME benchmark' },
      { id: '2', name: 'draft-task', slug: 'draft-task', isFeatured: false, isCertified: false },
    ],
  });
  assert.deepEqual(parsed.map((b) => b.url), ['https://polarishub.io/benchmarks/polaris/adme-bench']);
});

test('parseEvalAi and parseCodabench keep general AI benchmarks and filter narrow competitions', () => {
  assert.deepEqual(
    parseEvalAi({
      results: [
        { id: 10, title: 'VLM Reasoning Benchmark', short_description: 'Multimodal language model evaluation.' },
        { id: 11, title: 'Maize Yield Prediction', short_description: 'Crop yield forecast.' },
      ],
    }).map((c) => c.id),
    ['10'],
  );
  assert.deepEqual(
    parseCodabench({
      results: [
        { id: 20, title: 'Agentic Coding Challenge', description: 'Evaluates LLM coding agents.', participants_count: 42, published: true },
        { id: 21, title: 'Tiny LLM test', description: 'Evaluates LLMs.', participants_count: 3, published: true },
      ],
    }).map((c) => c.id),
    ['20'],
  );
});
