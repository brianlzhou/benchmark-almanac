import test from 'node:test';
import assert from 'node:assert/strict';
import { editionName, versionLabel, menuEdition } from '../../src/lib/version-label.ts';

test('the benchmark name already identifies the edition', () => {
  for (const [name, v] of [
    ['SWE-bench Verified Bash Only', 'verified-bash-only'],
    ['SWE-bench Verified', 'verified'],
    ['AIME 2026', '2026'],
    ['Terminal-Bench 4.1', '4.1'],
    ['LiveCodeBench v6', '6'],
    ['LiveBench 1.0 (2025-10-25)', '1.0 2025-10-25'],
    ['Bench V1.1', '1.1'],
    ['τ-bench 2.0', 'v2.0'],
    ['METR Time Horizon 1.1', 'v1.1'],
    ['SQuAD v2', '2.0'],
    ['VIALS 2', '2.0.0'],
    ['HoneyBench v0.2 (task average)', '0.2 (task average)'],
  ]) assert.equal(versionLabel(name, v), '');
});

test('retain information that the title does not contain', () => {
  assert.equal(versionLabel('Bench'), '');
  assert.equal(versionLabel('AlphaBench', '1.0'), 'v1.0');
  assert.equal(versionLabel('10 tasks', '1'), 'v1');
  assert.equal(versionLabel('Test 1.1', '1'), 'v1');
  assert.equal(versionLabel('Bench 1.01', '1.1'), 'v1.1');
  assert.equal(versionLabel('Test 12.0', 'v2.0'), 'v2.0');
  assert.equal(versionLabel('Bench 1.1', '1.10'), 'v1.10');
  assert.equal(versionLabel('Data Quality', '2026-03'), '2026-03');
  assert.equal(versionLabel('Example', 'geometry-only'), 'geometry only');
  assert.equal(versionLabel('Verified benchmark', 'verified-bash-only'), 'verified bash only');
});

test('the version menu distinguishes tests released under the same label', () => {
  const family = ['LAB-Bench', 'LAB-Bench DbQA', 'LAB-Bench TableQA'].map((name) => ({ name, version: '1', released: '2024-07' }));
  for (const v of family) assert.deepEqual(menuEdition(v, family), { label: v.name, date: '2024-07' });
});

test('the version menu keeps an exact snapshot date once and retains genuine build identifiers', () => {
  const item = (name: string, version: string, released: string) => menuEdition({ name, version, released }, []);
  assert.deepEqual(item('LiveBench 2.0', '2.0 2026-12-16', '2026-12-16'), { label: '2.0', date: '2026-12-16' });
  assert.deepEqual(item('Build', '2.0 2026-12-16', '2026-12-18'), { label: '2.0 2026-12-16', date: '2026-12-18' });
  assert.deepEqual(item('Monthly edition', '2026-12', '2026-12-10'), { label: '', date: '2026-12-10' });
  assert.deepEqual(item('AIME 2026', '2026', '2026-02'), { label: '2026', date: undefined });
  assert.deepEqual(item('Event 2026', '2026', '2025-12'), { label: '2026', date: '2025-12' });
  assert.deepEqual(item('Test', 'final-submission (2026-07)', '2026-07'), { label: 'final submission', date: '2026-07' });
  assert.equal(item('tau2-bench Verified', 'v2-verified', '2025-12').label, 'v2 Verified');
  assert.equal(item('BenchCAD 2.1-beta', '2.1-beta', '2026-10-16').label, '2.1-beta');
  assert.equal(item('Speech benchmark', '2026-10-18.1', '2026-09').label, '2026-10-18.1');
  assert.equal(item('SWE-bench Verified Bash Only', 'verified-bash-only', '2026-01').label, 'Verified Bash Only');
});

test('every menu item identifies one distinct destination in the catalog', async () => {
  const { readFile } = await import('node:fs/promises');
  const records = JSON.parse(await readFile(new URL('../../data/benchmarks.json', import.meta.url), 'utf8')) as
    { family?: string; name: string; version?: string; released?: string }[];
  for (const [name, family] of Object.entries(Object.groupBy(records.filter((x) => x.family), (x) => x.family!))) {
    const labels = family!.map((e) => menuEdition(e, family!)).map((v) => [v.label, v.date].filter(Boolean).join(' '));
    assert.ok(labels.every(Boolean), name);
    assert.equal(new Set(labels).size, labels.length, name);
  }
});

test('snapshot names show one readable date without rewriting names that contain a build number', () => {
  const b = { name: 'LiveBench 2.0 (2026-12-16)', version: '2.0 2026-12-16', released: '2026-12-16' };
  assert.equal(editionName(b), 'LiveBench 2.0 (Dec 16, 2026)');
  assert.equal(editionName({ ...b, released: '2026-12-17' }), b.name);
  assert.equal(editionName({ ...b, version: '2.0' }), b.name);
});
