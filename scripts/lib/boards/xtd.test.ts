import assert from 'node:assert/strict';
import { test } from 'node:test';
import { xtdRows } from '../../leaderboards/cross-lingual-test-dataset.ts';
import { snapshot, updateLedger, type Ledger } from '../../first-seen.ts';
import { scoreValues } from '../score-precision.ts';

const id = 'cross-lingual-test-dataset';
const feed = 'https://arxiv.org/html/2012.05107';
const page = 'https://arxiv.org/abs/2012.05107';
const languages = 'en de fr it es ru ja zh pl tr ko'.split(' ');
const labels = ['mUSE_{M3L}', 'mUSE_{PATR}', 'LASER_{M3L}', 'LASER_{PATR}'];
const cells = (xs: string[]) => '<tr>' + xs.map(x => '<td>' + x + '</td>').join('') + '</tr>';
const html = '<table>' + cells(['Model', ...languages]) +
  labels.map((label, i) => cells(['<math alttext="' + label + '"></math>', String(i / 10), ...languages.slice(1).map(() => '0.5')])).join('') + '</table>';

test('XTD-10 preserves the encoder and the setting across all 11 languages', () => {
  const rows = xtdRows(html);
  assert.deepEqual(rows.map(r => [r.model, r.setting]), [
    ['mUSE', 'M3L'], ['mUSE', 'PATR'], ['LASER', 'M3L'], ['LASER', 'PATR'],
  ]);
  assert.equal(rows[0].metrics?.en, 0);
  assert.equal(rows[0].score, 5 / 11);
  assert.deepEqual(Object.keys(rows[2].metrics!), languages);
  assert.deepEqual(xtdRows(html.replace('>0.5<', '>.5<').replace('mUSE_{M3L}', '\\mathrm{mUSE}_{\\mathrm{M3L}}')), rows);
  for (const invalid of [
    html + html, html.replace('>en<', '>ko<'), html.replace('>0.5<', '><'), html.replace('>0.5<', '>1.1<'),
    html.replace('LASER_{PATR}', 'LASER_{M3L}'), html.replace('mUSE_{PATR}', 'mUSE_{other}'),
    html.replace('<td>0.5</td>', ''), html.replace('LASER_{M3L}', 'Other_{M3L}'),
  ]) assert.throws(() => xtdRows(invalid));
});

test('XTD-10 does not date either side of a verified subscript correction as a new post', () => {
  const data: Ledger = { about: '', since: '2026-11-08', updated: '2026-12-20', boards: {}, columns: [], rows: [] };
  const catalog = [{ id: 'laser', name: 'LASER', released: '2018-12-26' }];
  const fixed = xtdRows(html);
  type Row = Parameters<typeof snapshot>[0]['rows'][number];
  const split: Row[] = [], flat: Row[] = [];
  for (const [i, r] of fixed.entries()) {
    const { score, metrics } = scoreValues(r, true);
    const laser = r.model === 'LASER';
    split.push([id, laser ? 'laser' : 'mUSE', r.setting!, null, score, laser ? '2018-12-26' : null, null, null, metrics]);
    flat.push([id, labels[i], null, null, score, null, null, null, metrics]);
  }
  const board = { boards: { [id]: { feed, url: page } } };
  const bad = snapshot({ ...board, rows: [], others: flat }, catalog);
  const fixedView = () => snapshot({ ...board, rows: split.slice(2), others: split.slice(0, 2) }, catalog);
  const repaired = fixedView();
  const prior = split.map(r => r.with(4, Number((r[4] as number).toFixed(4))) as Row);
  const before = snapshot({ boards: { [id]: { feed, url: feed } }, rows: prior.slice(2), others: prior.slice(0, 2) }, catalog);
  updateLedger(data, before, bad, '2026-12-21');
  updateLedger(data, bad, repaired, '2026-12-22');
  assert.deepEqual(data.rows, []);
  assert.equal(data.updated, '2026-12-20');
  // Equal headline values alone are insufficient.
  split[2][8] = { ...fixed[2].metrics, en: 0.3 };
  assert.equal(updateLedger(data, bad, fixedView(), '2026-12-23').rows.length, 4);
});
