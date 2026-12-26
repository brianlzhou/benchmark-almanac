import { test } from 'node:test';
import assert from 'node:assert/strict';
import { dataPath, readJson } from '../util.ts';
import { knownOnRecheck, type Candidate } from './core.ts';
import { reviewedDiscoveryLookup } from '../../../src/lib/reviewed-discoveries.ts';
import { discoveryQueue } from '../../../src/lib/tasks.ts';
import type { Benchmark } from '../../../src/lib/types.ts';

const url = 'https://huggingface.co/nvidia/NVIDIA-Nemotron-3.5-Transcribe-30B-A4B';
const source = 'NVIDIA-Nemotron-3.5-Transcribe-30B-A4B model card';
const examples: [string, string, string, string?][] = [
  ['openasrleaderboardlongform', 'Open ASR Leaderboard, long-form', 'open-asr-leaderboard', 'coraal'],
  ['multilingualopenasrleaderboard', 'Multilingual Open ASR Leaderboard', 'open-asr-leaderboard'],
  ['voicecodebenchmeasure', 'VoiceCodeBench measure', 'voicecodebench'],
  ['contextasrbenchcontext', 'ContextASR-Bench context', 'contextasr-bench'],
  ['airbenchspeechtask', 'AIR-Bench speech task', 'air-bench-foundation'],
  ['voicebenchtask', 'VoiceBench task', 'voicebench', 'sd-qa'],
  ['voicebenchopenendedtask', 'VoiceBench open-ended task', 'voicebench'],
  ['alpacaevalfull', 'AlpacaEval — full', 'voicebench'],
  ['alpacaevalspeakervariation', 'AlpacaEval — speaker variation', 'voicebench'],
  ['commoneval', 'CommonEval', 'voicebench'],
  ['voicebenchifevalmeasure', 'VoiceBench IFEval measure', 'voicebench'],
  ['voicebenchsdqaregion', 'VoiceBench SD-QA region', 'sd-qa'],
  ['ifevalmeasure', 'IFEval measure', 'ifeval'],
];
const boards = new Set(examples.flatMap(([, , ...ids]) => ids));
const catalog = readJson<(Benchmark & { evidence?: string[] })[]>(dataPath('benchmarks.json')).filter(b =>
  boards.has(b.id) || b.evidence?.includes(url) || Object.values(b.links ?? {}).includes(url));
const rejected = readJson<{ rejected: { name: string; url?: string }[] }>(dataPath('reviewed.json')).rejected.filter(r => r.url === url);
const lookup = reviewedDiscoveryLookup(catalog, rejected);

test('only the dated Nemotron component observations resolve, including the two multi-board comparisons', () => {
  const saved: Candidate[] = [];
  for (const [key, name, primary, second] of examples) {
    const item: Candidate = {
      key, name, title: name, url, first: '2026-12-03', last: '2026-12-04',
      feeds: [], registries: [], curated: [{ source, url }],
      stageA: 5, general: true, niche: false, score: 11, decision: 'catalog',
    };
    saved.push(item);
    assert.equal(knownOnRecheck(item), primary);
    assert.equal(lookup(item), primary);
    assert.equal(lookup(item, { curated: { source, url } }), undefined);
    for (const change of [
      { key: key + '2' }, { name: name + ' v2' }, { title: name + ' v2' }, { repo: url }, { first: '2026-12-02' },
      { last: '2026-12-05' }, { score: 12 }, { curated: [{ source: 'New card', url }] }, { feeds: ['hf'] },
      { registries: [{ source, url }] }, { introduced: true }, { url: url + '?v=2' }, { sameNameAs: primary },
    ]) assert.equal(lookup({ ...item, ...change }), undefined);
    for (const id of [primary, second].filter(Boolean)) {
      const b = catalog.find(v => v.id === id)!;
      const rest = catalog.filter(v => v.id !== id);
      assert.equal(reviewedDiscoveryLookup(rest, rejected)(item), undefined);
      assert.equal(reviewedDiscoveryLookup([...catalog, b], rejected)(item), undefined);
      assert.equal(reviewedDiscoveryLookup([...rest, { ...b, version: 'changed' }], rejected)(item), undefined);
    }
  }
  const watch = saved.map(f => ({ ...f, decision: 'watch' as const }));
  const later = saved.map(f => ({ ...f, last: '2026-12-06' }));
  assert.deepEqual(discoveryQueue([...saved, ...later, ...watch], catalog, rejected), { ready: later, watch });
  for (const link of [url, url + '#another', url + '?v=3']) {
    const other = { ...catalog[0], id: 'another', evidence: [link] };
    assert.equal(reviewedDiscoveryLookup([...catalog, other], rejected)(saved[0]), undefined);
    assert.equal(reviewedDiscoveryLookup(catalog, [...rejected, { name: 'another', url: link }])(saved[0]), undefined);
  }
});
