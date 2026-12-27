import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { Benchmark } from '../../../src/lib/types.ts';
import { discoveryQueue } from '../../../src/lib/tasks.ts';
import { reviewedDiscoveryLookup } from '../../../src/lib/reviewed-discoveries.ts';
import { dataPath, readJson } from '../util.ts';
import { knownFind, knownOnRecheck, type Candidate } from './core.ts';

const id = 'swe-bench-arena';
const url = 'https://swebencharena.com/why-arena';
const catalog = readJson<Benchmark[]>(dataPath('benchmarks.json')).filter(b => b.id === id || b.id === 'swe-arena');
const lookup = reviewedDiscoveryLookup(catalog, []);
const names = [
  ['swebencharenamovingbeyondnumbers', 'SWE-Bench Arena? Moving Beyond Benchmark Numbers', '2026-12-24'],
  ['weneedswebencharena', 'We Need SWE-Bench Arena', '2026-12-27'],
];
const saved: Candidate[] = names.map(([key, name, date]) => ({
  name, key, title: 'Why ' + name, url, org: "Queen's University", first: date, last: date,
  feeds: ["Queen's University site"], curated: [], registries: [],
  stageA: 5, general: true, niche: false, score: 7, decision: 'watch',
}));

test('the two saved article titles point to the same patch comparison and do not become aliases', () => {
  assert.equal(knownFind({ name: 'SWE-Bench Arena' }), id);
  assert.equal(knownFind({ name: 'SWE-Arena' }), 'swe-arena');
  assert.deepEqual(discoveryQueue(saved, catalog, []), { ready: [], watch: [] });
  for (const entry of saved) {
    assert.equal(lookup(entry), id);
    assert.equal(knownOnRecheck(entry), id);
    assert.equal(knownFind({ name: entry.name }), undefined);
    assert.equal(lookup({ ...entry, last: '2026-12-28' }), undefined);
    assert.equal(lookup({ ...entry, org: 'Jatin Ganhotra' }), undefined);
    assert.equal(lookup({ ...entry, title: 'A new edition' }), undefined);
    assert.equal(lookup({ ...entry, key: 'unreviewed' }), undefined);
    assert.equal(lookup({ ...entry, decision: 'catalog' }), undefined);
    assert.equal(lookup({ ...entry, url: url + '?edition=2' }), undefined);
    assert.equal(reviewedDiscoveryLookup(catalog.filter(b => b.id !== id), [])(entry), undefined);
    assert.equal(reviewedDiscoveryLookup(catalog, [{ name: 'Other', url: url + '/' }])(entry), undefined);
    assert.equal(reviewedDiscoveryLookup([...catalog, { id: 'other', name: 'Other', evidence: [url] }], [])(entry), undefined);
  }
});
