import assert from 'node:assert/strict';
import { test } from 'node:test';
import { dataPath, readJson } from '../util.ts';
import { knownFind, knownOnRecheck, type Candidate } from './core.ts';
import { reviewedDiscoveryLookup } from '../../../src/lib/reviewed-discoveries.ts';
import { discoveryQueue } from '../../../src/lib/tasks.ts';
import { pausedURL } from '../../../src/lib/source-pauses.ts';
import type { Benchmark } from '../../../src/lib/types.ts';

const examples: [string, string, string, string, string, string | undefined, string, string, string][] = [
  ['telemetry-decision-bench-2', 'telemetrydecision', 'Telemetry Decision Benchmark',
    'Telemetry Decision Benchmark 2.0: Advancing AI decision-making research for IT and security',
    'https://cribl.io/blog/telemetry-decision-benchmark-2-0-advancing-ai-decision-making-research-for-it-and-security/',
    'Cribl AI Research Lab', 'Cribl AI Research Lab site', '2026-12-16', '2026-12-16'],
  ['seizure-semiology-bench', 'seizuresemiologysuites3', 'Seizure-Semiology-Suite($S^3$)',
    'Seizure-Semiology-Suite($S^3$): A Clinically Multimodal Dataset, Benchmark, and Models for Seizure Semiology Understanding',
    'https://icml.cc/virtual/2026/poster/64497',
    undefined, 'ICML 2026 Spotlight', '2026-12-05', '2026-12-05'],
  ['cekura-real', 'speechtospeech', 'Speech-to-Speech Benchmark',
    'Speech-to-Speech Benchmark: Real Human Calls 2026',
    'https://benchmarks.cekura.ai/speech-to-speech/real-calls',
    'Cekura', 'Cekura site', '2026-12-05', '2026-12-05'],
  ['voicearena-stt-medical', 'voicearenatm', 'Voice Arena™',
    'Voice Arena™',
    'https://voicearena.com/stt-leaderboard/medical',
    'Voice Arena', 'Voice Arena site', '2026-12-13', '2026-12-13'],
  ['cekura-turn', 'turndetection', 'Turn Detection Benchmark',
    'Turn Detection Benchmark: 14 Realtime Voice Models Tested',
    'https://benchmarks.cekura.ai/speech-to-speech/turn-bench',
    'Cekura', 'Cekura site', '2026-12-10', '2026-12-12'],
  ['adsbench-v1-3', 'adsbench', 'AdsBench',
    'AdsBench (v1.3.0) — Blind Held-Out Open Benchmark for Google Ads AI Agents by Parallel AI: 25 unseen test tasks (T01-T25: 20 Core + 5 Recent Change...',
    'https://app.primeintellect.ai/dashboard/environments/parallel-ai/adsbench',
    'parallel-ai', 'Prime Intellect hub', '2026-12-02', '2026-12-04'],
  ['fertilitybench', 'fertilitybenchsamplecases', 'FertilityBench sample cases',
    'HoldsTrue/FertilityBench-samples',
    'https://huggingface.co/datasets/HoldsTrue/FertilityBench-samples',
    'HoldsTrue', 'Hugging Face datasets with results', '2026-12-04', '2026-12-04'],
];
const owners = new Set([...examples.map(([id]) => id), 'telemetry-decision-bench', 'cekura-agent', 'cekura-bench',
  'cekura-production', 'cekura-stt', 'cekura-tts']);
const catalog = readJson<(Benchmark & { evidence?: string[] })[]>(dataPath('benchmarks.json')).filter(b => owners.has(b.id));
const lookup = reviewedDiscoveryLookup(catalog, []);

for (const [id, key, name, title, url, org, source, first, last] of examples) {
  test('only the saved source and observed edition resolve to ' + id, () => {
    const feed = id === 'adsbench-v1-3' || id === 'fertilitybench';
    const lead = { key, name, title, url, org, ...(id === 'adsbench-v1-3' ? { repo: url } : {}) };
    const citation = { source, url };
    const f: Candidate = {
      ...lead, first, last, score: 9, stageA: 5, general: false, niche: false, decision: 'catalog',
      feeds: feed ? [source] : [], curated: feed ? [] : [citation], registries: [],
    };
    assert.equal(lookup(f), id);
    assert.equal(knownOnRecheck(f), id);
    assert.equal(knownFind({ name }), undefined);
    assert.equal(knownFind(lead, feed ? { feed: source } : { curated: citation }), undefined);
    assert.equal(pausedURL(url), ['cekura-real', 'cekura-turn', 'voicearena-stt-medical'].includes(id));
    // A separate catalog name rule recognizes Telemetry Decision Benchmark 2 as version 2.0.
    // This exact source selector must not establish that alias on its own.
    assert.equal(lookup({ ...f, name: name + ' 2' }), undefined);
    const changes = [
      { title: title + ' 2027' }, { name: name + ' 2027 edition' }, { key: key + '2' }, { org: 'Another publisher' },
      { url: url + '?v=2' }, { sameNameAs: id }, { first: '2026-12-01' }, { last: '2026-12-26' },
      { repo: 'https://example.org/another' }, { dataset: url }, { site: url }, { evidence: [url] },
      { feeds: ['Another feed'] }, { curated: [{ ...citation, source: 'Another group' }] },
      { curated: [citation, citation] }, { registries: [citation] }, { terms: 'changed' },
      feed ? { feeds: [] } : { curated: [] },
      ...(id === 'adsbench-v1-3' ? [{ repo: undefined }] : []),
    ].map(change => ({ ...f, ...change }));
    for (const changed of changes) {
      assert.equal(lookup(changed), undefined);
      assert.equal(knownOnRecheck(changed), undefined);
    }
    const watch = { ...f, decision: 'watch' as const };
    assert.deepEqual(discoveryQueue([f, ...changes, watch], catalog, []), { ready: changes, watch: [watch] });

    const target = catalog.find(b => b.id === id)!;
    const rest = catalog.filter(b => b !== target);
    for (const changed of [
      rest, [...catalog, target], [...rest, { ...target, version: 'another' }],
      [...rest, { ...target, aliases: ['Different alias'] }], [...rest, { ...target, org: 'Another publisher' }],
      [...rest, { ...target, evidence: [url + '/other'] }], [...rest, { ...target, terms: 'changed' }],
    ]) assert.equal(reviewedDiscoveryLookup(changed, [])(f), undefined);
    const shared: Record<string, string[]> = {
      'telemetry-decision-bench-2': ['telemetry-decision-bench'],
      'cekura-real': ['cekura-agent', 'cekura-bench'],
      'cekura-turn': ['cekura-agent', 'cekura-production', 'cekura-stt', 'cekura-tts'],
    };
    for (const owner of shared[id] ?? []) {
      assert.equal(reviewedDiscoveryLookup(catalog.filter(b => b.id !== owner), [])(f), undefined);
      const revised = catalog.map(b => b.id === owner ? { ...b, note: 'Changed terms' } : b);
      assert.equal(reviewedDiscoveryLookup(revised, [])(f), undefined);
    }
    for (const link of new Set([...Object.values(target.links ?? {}), ...(target.evidence ?? [])])) {
      const other = { name: 'Competing study', url: link + '?other' };
      assert.equal(reviewedDiscoveryLookup(catalog, [other])(f), undefined);
      assert.equal(reviewedDiscoveryLookup([...catalog, { id: 'other', name: 'Other', evidence: [other.url] }], [])(f), undefined);
    }
    assert.deepEqual(discoveryQueue([f], catalog, [{ name: 'Conflict', url }]).ready, [f]);
    if (id === 'adsbench-v1-3') assert.equal(pausedURL('https://app.primeintellect.ai/api/environments'), true);
  });
}
