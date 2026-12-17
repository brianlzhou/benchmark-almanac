import { test } from 'node:test';
import assert from 'node:assert/strict';
import board, { readX2RealProject, readX2RealReport } from '../../leaderboards/x2real.ts';
import { checkMeasureTables } from '../../../src/lib/measure-tables.ts';
import { makeResolver } from '../models.ts';

const cols = ['Rank', 'Model', 'Organization', 'ID Score', 'ID SR', 'OOD Score', 'OOD SR'];
const entries = [
  ['SageVLA-A2', 'Shanghai AI Lab', '69.08', '59.2%', '59.94 (-9.14)', '46.4% (-12.8pp)', '59.94', '0.464'],
  ['wall-oss-preview', 'X Square Robot', '67.25', '53.9%', '56.63 (-10.62)', '34.3% (-19.6%)', '56.63', '0.3426'],
  ['PI0.5', 'Physical Intelligence', '46.19', '26.1%', '37.75 (-8.44)', '16.1% (-10.0%)', '37.7533', '0.161315'],
  ['DreamZero', 'Nvidia', '34.21', '4.9%', '32.12 (-2.09)', '3.5% (-1.4%)', '32.12', '0.0345'],
  ['Wall-OSS-0.5', 'X Square Robot', '17.85', '4.1%', '14.10 (-3.75)', '3.2% (-0.9%)', '14.1', '0.032'],
];
const page = '<title>X2Real Benchmark</title><a href="https://arxiv.org/abs/2609.27449"></a>' +
  '<section id="leaderboard"><h2>Benchmark Leaderboard</h2><p>Tabletop · 5 models</p>' +
  '<button data-sort="sr" aria-pressed="true">By OOD SR</button><button data-sort="score" aria-pressed="false">By OOD Score</button>' +
  '<table><tr>' + cols.map(c => '<th>' + c + '</th>').join('') + '</tr>' + entries.map((entry, i) =>
    '<tr data-score="' + entry[6] + '" data-sr="' + entry[7] + '">' +
    ['0' + (i + 1), ...entry.slice(0, 6)].map((v, j) => '<td data-label="' + cols[j] + '">' + v + '</td>').join('') +
    '</tr>').join('') + '</table></section>';
const project = (source: string) => readX2RealProject('self.__next_f.push([1,' + JSON.stringify(source) + '])');

test('X2Real ranks project tabletop success, preserving the precision of the sort fields and signed changes', () => {
  const rows = project(page);
  assert.equal(board.benchmark, 'x2real');
  assert.deepEqual(rows.map(r => r.score), [46.4, 34.26, 16.1315, 3.45, 3.2]);
  assert.deepEqual(rows[2].metrics, { idRate: 26.1, idScore: 46.19, oodScore: 37.7533, scoreChange: -8.44, rateChange: -10 });
  assert.notEqual(makeResolver()(rows[1].model)?.id, 'wall-oss');
  assert.deepEqual(rows.map(row => row.agentOrg), entries.map(entry => entry[1]));
  assert.equal(rows[4].model, 'Wall-OSS-0.5');
});

test('X2Real accepts new policies while retaining all original identities', () => {
  const last = page.slice(page.lastIndexOf('<tr '), page.indexOf('</table>'));
  const next = last.replace('>05<', '>06<').replace('Wall-OSS-0.5', 'New policy').replace('X Square Robot', 'New lab');
  const more = page.replace('5 models', '6 models').replace('</table>', next + '</table>');
  assert.equal(project(more)[5].model, 'New policy');
  for (const broken of [
    more.replace('6 models', '5 models'), more.replace('New policy', 'dreamzero'),
    more.replace('New lab', ''), more.replace('New policy', ''), more.replace('New policy', 'Wall-OSS-0.5'),
    more.replace('Wall-OSS-0.5', 'Unrelated'), more.replace('Wall-OSS-0.5', 'wall-oss-0.5'),
  ]) assert.throws(() => project(broken), /X2Real/);
});

test('X2Real rejects a stale or redefined project table and conflicting values', () => {
  for (const [a, b] of [
    ['2609.27449', '2609.00001'], ['Tabletop · 5', 'Mobile · 5'], ['5 models', '4 models'],
    ['data-sort="sr" aria-pressed="true"', 'data-sort="sr" aria-pressed="false"'],
    ['<th>ID SR</th>', '<th>OOD SR</th>'], ['data-label="ID SR"', 'data-label="ID Score"'],
    ['Wall-OSS-0.5', 'wall-oss-preview'], ['SageVLA-A2', 'Other policy'], ['Nvidia', 'Another publisher'],
    ['0.161315', '0.171315'], ['37.7533', '37.7633'], ['-12.8pp', '-12.9pp'], ['-3.75', '-3.7'],
    ['4.9%', '4.9'], ['69.08', 'NaN'], ['69.08', ''], ['0.3426', '0'], ['<tr data-score', '<tr></tr><tr data-score'],
  ]) assert.throws(() => project(page.replace(a, b)), /X2Real/, a);
  assert.throws(() => project(page + page), /X2Real/);
});

const article = '<h1>WALL-OSS-1.0: Understand More, Act Better</h1><dd>November 23, 2026</dd>' +
  '<h3>Internal Simulation Evaluation</h3><a href="https://arxiv.org/abs/2609.27449"></a>' +
  '<iframe src="./assets/benchmarks/simulation-evaluation.html"></iframe>' +
  '<iframe src="./assets/benchmarks/mobile-manipulation-evaluation.html"></iframe>' +
  'all participating models except GPT-6-Astra<sup>15</sup> are fine-tuned for one epoch on simulation data. ' +
  'highest overall X2Real tabletop score among the evaluated models (67.55/100). ' +
  'Across all three mobile manipulation tasks under out-of-distribution (OOD) conditions, WALL-OSS-1.0 outperforms π0.5. ' +
  'Its mean OOD score reaches 44.17, compared with 24.83 for π0.5.<h3>Public Simulation Leaderboard</h3>';
const reportRows = [
  ['wall-oss-1.0', 'WALL-OSS-1.0', 34.680184525, 32.874479165, 67.55466369],
  ['GPT-6-Astra', 'GPT-6-Astra', 32.259285715, 21.479166665, 53.73845238],
  ['LingBotVLA2.0', 'Lingbot-VLA-2.0', 18.771464285, 22.165625, 40.937089285],
  ['pi0.5', 'π0.5', 18.111383335, 19.641875, 37.753258335],
  ['DM0.5', 'DM0.5', 13.78940476, 21.86875, 35.65815476],
  ['dreamzero', 'DreamZero', 17.00386905, 15.118541665, 32.122410715],
  ['openwam-a', 'OpenWAM-A', 6.802565475, 7.914583335, 14.71714881],
].map(([id, name, reasoning, manipulation, total]) => ({ id, name, reasoning, manipulation, total }));
const chart = '<title>X2Real Tabletop Simulation Evaluation</title>' +
  '<p id="note">Score = [Reasoning + Manipulation] (/50) + Pure Manipulation (/50)</p>' +
  '<script id="score-data" type="application/json">' + JSON.stringify(reportRows) + '</script>';
const mobile = '<title>X2Real Mobile Manipulation</title>OOD score · shared scale 0–60' +
  [['Move Fruit to Basket', '45', '30.5'], ['Move Bottle on Shelf', '42.5', '19'], ['Move Bottle to Bin', '45', '25']]
    .map(([name, a, b]) => '<figure class="task"><h2>' + name + '</h2>' +
      '<div class="score" data-model="wall"><span>WALL-OSS-1.0</span><strong>' + a + '</strong></div>' +
      '<div class="score" data-model="pi"><span>π0.5</span><strong>' + b + '</strong></div></figure>').join('');
const date = '2026-12-17';

test('X2Real keeps the report totals, tuning exception and mobile scores in separate tables', () => {
  const tables = readX2RealReport(article, chart, mobile, date, n => n === 'π0.5' ? 'pi0-5' : undefined);
  checkMeasureTables({ x2real: tables }, new Set(['x2real']), new Set(['pi0-5']));
  assert.deepEqual(tables.map(t => t.rows.length), [7, 2]);
  assert.deepEqual(tables[0].rows[6].values, [14.71714881, 6.802565475, 7.914583335]);
  assert.equal(tables[0].rows[1].setting, 'No simulation fine-tuning');
  assert.equal(tables[0].rows.filter(r => r.setting?.startsWith('One epoch')).length, 6);
  assert.deepEqual(tables[1].rows.map(r => r.values), [[44.17, 45, 42.5, 45], [24.83, 30.5, 19, 25]]);
  assert.equal(tables[1].rows[1].model, 'pi0-5');
});

test('X2Real never substitutes a recomputed or cross-scope result for a changed report', () => {
  const invalid = (a = article, c = chart, m = mobile) => assert.throws(() => readX2RealReport(a, c, m, date), /X2Real/);
  invalid(article.replace('November 23', 'November 24'));
  invalid(article.replace('except GPT-6-Astra', 'except DreamZero'));
  invalid(article.replace('44.17', '44.18'));
  invalid(article.replace('24.83', ''));
  invalid(article.replace('out-of-distribution', 'in-distribution'));
  invalid(article, chart + chart);
  invalid(article, chart.replace('OpenWAM-A', 'OpenWAM-Alpha'));
  invalid(article, chart.replace('14.71714881', '14.71'));
  invalid(article, chart.replace('6.802565475', '7.802565475').replace('7.914583335', '6.914583335'));
  invalid(article, chart.replace('(/50)', '(/100)'));
  invalid(article, chart, mobile.replace('Bottle on Shelf', 'Bottle to Bin'));
  invalid(article, chart, mobile.replace('data-model="pi"', 'data-model="wall"'));
  invalid(article, chart, mobile.replace('30.5', '30.51'));
  invalid(article, chart, mobile.replace('42.5', ''));
});
