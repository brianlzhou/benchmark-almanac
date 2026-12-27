import assert from 'node:assert/strict';
import test from 'node:test';
import { dataPath, readJson } from '../util.ts';
import { makeResolver } from '../models.ts';
import board, { gimResults } from '../../leaderboards/gim.ts';
import type { MeasureTables } from '../../../src/lib/measure-tables.ts';

const data = readJson<MeasureTables>(dataPath('measure-tables.json')).gim;
const study = (key: string) => data.find(t => t.key === key)!;
const rank = study('judge-ranks-v3');
const steps = study('effort-steps-v3');
const judges = study('judge-calibration-v3');
const agreement = study('judge-agreement-v3');

// Reconstruct the four printed tables without keeping a second copy of their results.
const signed = (n: number) => (n > 0 ? '+' : '') + n.toFixed(3);
function table(header: string, rows: (number | string | null)[][]) {
  return '<table>' + [header.split('|'), ...rows].map(row =>
    '<tr><td>' + row.join('</td><td>') + '</td></tr>').join('') + '</table>';
}
const source = [
  table('Judge|\\gamma_{k}|r|\\rho|MAE|bias|rank shift|bias (no \\gamma)',
    judges.rows.map(({ label, values: [g, r, rho, mae, bias, shift, raw] }) =>
      [label, signed(g!), r!.toFixed(3), rho!.toFixed(3), mae!.toFixed(3), signed(bias!), shift, signed(raw!)])),
  table('Type|Units|Graded responses|Pairwise agreement|Fleiss \\kappa',
    agreement.rows.map(({ label, values: [units, responses, pair, kappa] }) =>
      [label, units!.toLocaleString('en-US'), responses!.toLocaleString('en-US'), pair!.toFixed(3), kappa!.toFixed(3)])),
  table('Rank|Configuration|\\theta|SE|95% rank|G3F|G3.5F|GPTm|C4.5H|Gma|\\Delta',
    rank.rows.map(({ label, setting, values: [n, theta, se, lo, hi, ...positions] }) =>
      [n ?? '–', setting ? label + ' / ' + setting : label, signed(theta!), se!.toFixed(3),
        lo === null ? '–' : lo + '–' + hi, ...positions.map(v => v ?? '–')])),
  table('Model|Step|\\Delta\\theta|95% interval',
    steps.rows.map(({ label, setting, values: [gain, lo, hi] }) =>
      [label, setting!.replace('→', '\\to'), signed(gain!),
        '[' + signed(lo!) + ',' + signed(hi!) + ']' + (lo! <= 0 && hi! >= 0 ? '\\dagger' : '')])),
].join('');

test('GIM v3 preserves judge data, rank uncertainty and paired changes without ranking the pilot', () => {
  const lookup = makeResolver(board.aliases);
  const got = gimResults(source, name => lookup(name)?.id, rank.retrieved);
  assert.deepEqual(got.tables.gim, [rank, steps, judges, agreement]);
  assert.equal(got.rows.length, 46);
  assert.ok(got.rows.every(row => !row.model.includes('Human')));
  assert.deepEqual(got.rows[0], { model: 'GPT 5.4 Pro', setting: 'X-High', score: 1.631 });
  assert.deepEqual(rank.rows[0].values.slice(0, 5), [1, 1.631, 0.071, 1, 2]);
  assert.deepEqual(rank.rows.find(r => !r.setting)!.values,
    [null, 0.133, 0.072, null, null, null, null, null, null, null, null]);
  assert.deepEqual(steps.rows.find(r => r.label === 'GPT 5.4 Pro' && r.setting === 'High → X-High')!.values,
    [0.013, -0.057, 0.088]);
});

test('GIM v2 ranks both human baselines and keeps the same 46 model abilities', () => {
  const older = study('judge-ranks-v2');
  assert.deepEqual(older.rows.filter(r => !r.setting).map(r => r.values[0]), [1, 24]);
  assert.equal(older.rows.length, 48);
  for (const row of rank.rows.filter(r => r.setting)) {
    const prior = older.rows.find(r => r.label === row.label && r.setting === row.setting)!;
    assert.equal(prior.model, row.model);
    assert.equal(prior.values[1], row.values[1]);
    assert.equal(prior.values[0], row.values[0]! + (row.values[0]! <= 22 ? 1 : 2));
  }
});

test('GIM rejects ambiguity or changes in the paper even when all model abilities stay fixed', () => {
  for (const changed of [
    '', source + source, source.replace('95% rank', '95% score'),
    source.replace('1–2', '1–3'), source.replace('+0.133', '+0.132'),
    source.replace('0.950', '0.951'), source.replace('+0.560', '+0.561'),
    source.replace('[-0.057,+0.088]', '[-0.057,+0.089]'),
  ]) assert.throws(() => gimResults(changed, () => undefined, rank.retrieved), /GIM v3/);
});
