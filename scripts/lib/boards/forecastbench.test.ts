import assert from 'node:assert/strict';
import test from 'node:test';
import { parseForecastRows } from '../../leaderboards/forecastbench.ts';

const header = 'Rank,Team,Model Organization,Model,Overall,Brier Overall,N';
const ranked = '2,Public,Lab,A,67,0.14,100';
const unranked = ',Anonymous 1,Lab,B,64,0.12,81';

test('ForecastBench marks blank ranks without changing entry identities or ranking inputs', () => {
  const csv = [header, ranked, unranked, ',Older team,Lab,C,60,0.13,85', ',Public,Lab,A,56,0.22,70'].join('\n');
  const rows = parseForecastRows(csv, 'Brier Overall');
  assert.deepEqual(rows.map(r => [r.model, r.source, r.score, r.metrics?.brierIndex, r.metrics?.questions]), [
    ['A [Public]', undefined, 0.14, 67, 100],
    ['B [Anonymous 1]', 'archive', 0.12, 64, 81],
    ['C [Older team]', 'archive', 0.13, 60, 85],
  ]);
});

test('ForecastBench refuses a missing or malformed tournament rank column', () => {
  for (const csv of [header.replace('Rank', 'Position') + '\n' + ranked, header + '\n' + unranked,
    [header, ranked, 'N/A' + unranked].join('\n')]) {
    assert.throws(() => parseForecastRows(csv, 'Brier Overall'), /rank/);
  }
});
