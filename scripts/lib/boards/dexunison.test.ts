import { test } from 'node:test';
import assert from 'node:assert/strict';
import { dexUnisonRows } from '../../leaderboards/dexunison.ts';

const page = 'src="app.js?v=20261128-preview-control" Overall results on DexUnison 300 episodes per policy. ' +
  'All policies are evaluated in Isaac Sim with three seeds per task. ' +
  'Task coverage counts tasks solved on at least one seed. “Tasks solved on all seeds” counts tasks solved on all three seeds.';
const names = ['π₀.₅', 'Motus', 'Diffusion Policy', 'LingBot-VLA', 'OpenWAM', 'Fast-WAM'];
const fixture = [
  'fetch("catalog.json")', 'Successful episodes out of 300 per policy (%)',
  'Tasks successful under all 3 evaluation seeds (out of 100 tasks)', 'p.sr.toFixed(2)', 'p.successes} / 300',
  'const policies = [',
  ...names.map(name => '{ name: "' + name + '", successes: 10, sr: 3.3333, coverage: 5, all: 2 },'),
  '];',
].join('\n');

test('DexUnison keeps the published success rate and both task counts', () => {
  const rows = dexUnisonRows(page, fixture);
  assert.equal(rows.length, 6);
  assert.deepEqual(rows[0], {
    model: 'π₀.₅', score: 3.3333, preserveSourceNumbers: true,
    metrics: { successes: 10, episodes: 300, coverage: 5, all: 2 },
  });
});

test('DexUnison keeps a genuine zero and rejects contradictory counts, scope changes and expressions', () => {
  const zero = fixture.replace('10, sr: 3.3333, coverage: 5, all: 2', '0, sr: 0.00, coverage: 0, all: 0');
  assert.equal(dexUnisonRows(page, zero)[0].score, 0);
  for (const script of [
    fixture.replace('3.3333', '0.033333'), fixture.replace('all: 2', 'all: 4'),
    fixture.replace('coverage: 5', 'coverage: 3'), fixture.replace('coverage: 5', 'coverage: 101'),
    fixture.replace('sr: 3.3333, ', ''), fixture.replace('3.3333', '10 / 3'),
    fixture.replace('π₀.₅', 'Motus'), fixture.replace('OpenWAM', 'New policy'),
    fixture.replace('out of 300', 'out of 100'), fixture.replace('successes: 10', 'successes: 10, successes: 10'),
    fixture.replace(/^\{ name: "Fast-WAM".*$/m, ''),
  ]) assert.throws(() => dexUnisonRows(page, script));
  assert.throws(() => dexUnisonRows(page.replace('three seeds', 'one seed'), fixture));
});
