import assert from 'node:assert/strict';
import test from 'node:test';
import board, { drBenchResults, readDrBench } from '../leaderboards/dr-bench-deep-research.ts';
import { checkMeasureTables } from '../../src/lib/measure-tables.ts';

// Synthetic numbers deliberately make the published total different from any summary of the domains.
const labels = [
  'Qwen-deep-research', 'Sonar-deep-research', 'o3-deep-research-2025-06-26', 'Kimi-K2-0905-preview',
  'Grok-4-0709-search', 'Gemini-2.5-pro', 'o4-mini-deep-research-2025-06-26', 'GPT-5-2025-08-07',
  'GPT-4o-search-preview-2025-03-11', 'GPT-4.1-2025-04-14', 'Claude-opus-4-1-20250805',
  'Claude-sonnet-4-20250514', 'Claude-3-7-sonnet-20250219',
];
const date = '2026-01-29';
const resolve = (name: string) => name === labels[9] ? 'gpt-4-1' : undefined;
function fixture() {
  const main = [
    ['Models', 'Quality ↑', '1 − SDrift ↑', 'TBoost ↑', 'InteScore ↑', 'Usage', 'C/Token ↓'],
    ...labels.map((s, j) => [s, '0.6100', '0.5000', '1.0200', (30.1234 + j / 100).toFixed(4), '12001', '0.0031']),
  ];
  const actions = [
    ['Models', 'ReasonTimes', 'SearchTimes'], ['GPT-4.1', 'Unavailable', '0.3750'],
    ['GPT-5', '1.2345', '2.0000'], ['o3-dr', '3.0000', '4.5000'], ['o4-mini-dr', '5.0000', '6.0000'],
  ];
  const links = [
    ['Models', 'num retr', 'num anno', 'RIndex ↓'],
    ['o4-mini-dr', '8.0000', '4.0000', '0.5011'], ['o3-dr', '7.0000', '3.0000', '0.4412'],
  ];
  const tasks = [['Code', 'Domain', 'Description', 'Count'], ['00', 'Unclassified', 'Other', '3']];
  const breakdown = ['D M QWE SON O3D KIM GRO GEM O4D GT5 G4O G41 OPU SO4 S37'.split(' ')];
  for (const [i, { name }] of Object.values(board.parts).entries()) {
    const domain = String(i + 1).padStart(2, '0');
    tasks.push([domain, name, 'Example', i === 9 ? '22' : '21']);
    for (const [j, key] of ['QUA', 'SDR', 'TBO', 'ITS'].entries()) {
      breakdown.push([j === 0 ? domain : '', key, ...labels.map((_, k) =>
        [0.6 + k / 100, 0.5 + i / 100, 1.02, 35 + i + k / 100][j].toFixed(4))]);
    }
  }
  tasks.push(['Summary', '214']);
  for (const [i, key] of ['QUA', 'SDR', 'TBO', 'ITS'].entries()) {
    breakdown.push([i === 0 ? 'MIX' : '', key, ...main.slice(1).map(row => row[i + 1])]);
  }
  return [main, actions, links, tasks, breakdown];
}

test('Dr. Bench keeps IntegratedScore, its components and all ten domain scores on their published scales', () => {
  const { rows, tables } = drBenchResults(fixture(), resolve, date);
  assert.equal(rows.length, 13);
  assert.equal(rows[0].score, 30.1234);
  assert.equal(rows[12].score, 30.2434);
  assert.equal(rows[0].metrics.usageTokens, 12001);
  assert.equal(rows[0].metrics.contributionPerToken, 0.0031);
  assert.equal(rows[0].metrics.quality, 0.61);
  assert.equal(rows[0].metrics.focus, 0.5);
  assert.equal(rows[0].metrics.trustworthyBoost, 1.02);
  assert.equal(rows[5].model, 'Gemini-2.5-pro (snapshot unspecified)');
  assert.equal(rows[5].metrics.domain01, 35.05);
  assert.equal(rows[6].metrics.domain01, 35.06);
  assert.equal(rows[12].metrics.domain10, 44.12);
  assert.match(rows[2].setting, /o3-deep-research-2025-06-26/);
  assert.ok(rows.every(r => r.preserveSourceNumbers && Object.keys(r.metrics).length === 15 && !('date' in r) && !('trials' in r)));
  assert.ok(!('better' in board.stats.contributionPerToken));
  checkMeasureTables(tables, new Set([board.benchmark]), new Set(['gpt-4-1']));
  const all = tables['dr-bench-deep-research'];
  assert.equal(all.length, 13);
  assert.equal(all.reduce((sum, t) => sum + t.rows.length, 0), 148);
  assert.equal(all.flatMap(t => t.rows.flatMap(r => r.values)).filter(Number.isFinite).length, 415);
  assert.deepEqual(all[0].rows[0].values, [null, 0.375]);
  assert.equal(all[0].rows[0].model, 'gpt-4-1');
  assert.equal(all[0].columns[1].unit, 'count');
  assert.deepEqual(all[1].rows.map(r => r.label), [labels[6], labels[2]]);
  assert.deepEqual(all[1].rows[0].values, [8, 4, 0.5011]);
  assert.equal(all[1].columns[2].better, 'lower');
  assert.equal(all[2].rows[0].values[0], 3);
  assert.equal(all[2].rows.at(-1)?.values[0], 214);
  assert.equal(all[3].rows[0].productId, 'qwen-deep-research');
  assert.deepEqual(all.at(-1)?.rows[12].values, [0.72, 0.59, 1.02]);
});

test('a damaged table or a changed MIX cross-check invalidates the whole snapshot', () => {
  const cases: [string, (data: string[][][]) => void][] = [
    ['missing table', d => d.pop()],
    ['missing row', d => d[0].pop()],
    ['wrong metric', d => d[0][0][4] = 'Quality'],
    ['duplicate system', d => d[0][3][0] = labels[1]],
    ['lost zero', d => d[0][2][1] = '0.610'],
    ['invalid token count', d => d[0][2][5] = '1.25'],
    ['invalid boost', d => d[0][1][3] = '1.2100'],
    ['invented zero', d => d[1][1][1] = '0.0000'],
    ['missing search count', d => d[1][2][2] = 'Unavailable'],
    ['wrong retrieval model', d => d[2][1][0] = 'o3-dr'],
    ['invalid index', d => d[2][1][3] = '1.0010'],
    ['wrong task count', d => d[3][2][3] = '24'],
    ['wrong domain label', d => d[3][1][1] = 'Health & Medicine'],
    ['missing domain column', d => d[4][6].pop()],
    ['swapped header', d => d[4][0][4] = 'GEM'],
    ['wrong domain', d => d[4][1][0] = '00'],
    ['wrong measure', d => d[4][2][1] = 'TBO'],
    ['invalid domain score', d => d[4][4][2] = '120.0001'],
    ['MIX vs Table 1', d => d[4][44][2] = '33.0000'],
  ];
  for (const [name, change] of cases) {
    const data = fixture();
    change(data);
    assert.throws(() => drBenchResults(data, resolve, date), /Dr\. Bench:/, name);
  }
});

test('Dr. Bench reads only the named paper revision and rejects plausible replacement tables', async t => {
  assert.equal(board.benchmark, 'dr-bench-deep-research');
  assert.equal(board.static, 'paper');
  const ids = ['S4.T1', 'S5.T2', 'S5.T3', 'A1.T4', 'A5.T5'];
  const page = '<title>Dr. Bench: A Multidimensional Evaluation for Deep Research Agents, from Answers to Reports</title>' +
    'arXiv:2510.02190v2 [cs.AI] 29 Jan 2026' + fixture().map((table, i) =>
      '<figure id="' + ids[i] + '"><table>' + table.map(row => '<tr><td>' + row.join('</td><td>') + '</td></tr>').join('') +
      '</table></figure>').join('');
  assert.throws(() => readDrBench(page.replace('2510.02190v2', '2510.00172v2'), resolve, date), /unexpected paper/);
  assert.throws(() => readDrBench(page + page, resolve, date), /expected one figure/);
  assert.throws(() => readDrBench(page.replace('A5.T5', 'missing'), resolve, date), /expected one figure/);
  const calls: string[] = [];
  t.mock.method(globalThis, 'fetch', async (url: string) => { calls.push(url); return new Response(page); });
  await assert.rejects(board.fetchWithTables(resolve, date), /published tables changed/);
  assert.deepEqual(calls, ['https://arxiv.org/html/2510.02190v2']);
});
