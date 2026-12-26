import assert from 'node:assert/strict';
import { test } from 'node:test';
import { phailBoards } from '../../../src/lib/phail.ts';
import { checkPhailHome, phailBoard, phailReader, phailRoster, preservePhail } from './phail.ts';

const p = phailBoards['phail-robolab'];
const root = 'https://phail.ai';
const benchmark = root + '/benchmark/robolab';
const link = root + '/model/Example%20A';
const setup = {
  defaultTime: 300, reliabilityUnit: '% subtask score', speedUnit: 'tasks/min', worldQuery: {},
  models: ['Example A', 'Example B', 'Human operator', 'Other board only'].map(name => ({
    name, label: name.split(' ')[1], baseline: name === 'Human operator',
    page: '/model/' + encodeURIComponent(name) + '?benchmark=robolab',
  })),
};
const recording = [
  { id: '1', model: 'Example A' }, { id: '2', model: 'Example B' },
  { id: '3', model: 'Human operator' }, { id: '4', model: 'Example B' },
];
const board = (rows = recording, config = setup) =>
  '<script>window.PHAIL_BENCHMARK = ' + JSON.stringify(config) + ';</script>' +
  '<positronic-replay data-benchmark="robolab"><script type="application/json">' +
  JSON.stringify({ rows }) + '</script></positronic-replay>';

function policy(label: string, score: number, count: number) {
  return '<h1 class="model-name">Example ' + label + '</h1><table class="episodes-table model-board">' +
    '<thead><tr><th>#</th><th>Benchmark</th><th>Reliability</th><th>Speed</th><th>Runs</th></tr></thead>' +
    '<tbody><tr class="" data-benchmark="robolab"><td>1–2<span>of 2</span></td>' +
    '<td><a class="board-name" href="/benchmark/robolab">RoboLab</a></td>' +
    '<td>' + score + ' &plusmn; 1.4 @5m % subtask score</td><td>1.2 ± 0.03 @5m tasks/min</td>' +
    '<td>' + count + '</td></tr></tbody></table>';
}
function homeRow(label: string, score: number, fade = false) {
  return (fade ? '<div class="rank-row rank-row--fade">' : '<li class="rank-row">') +
    '<span class="rank">1–2</span>' + (fade ? '' : '<a href="/model/Example%20' + label + '?benchmark=robolab"></a>') +
    '<span class="model-name">' + label + '</span><span class="model-maker">Example</span>' +
    '<span class="score-value">' + score + '</span><span class="speed-value">1.2</span>' +
    (fade ? '</div>' : '</li>');
}
const home = '<section><h2 id="b-robolab">RoboLab</h2><div data-world="charged">' +
  homeRow('A', 50) + homeRow('B', 40, true) + '</div><div id="b-robolab-free" data-world="free">' +
  homeRow('B', 80) + homeRow('A', 0, true) + '</div></section>';
const pages = new Map([
  [benchmark, board()], [root + '/', home], [link, policy('A', 50, 1)], [root + '/model/Example%20B', policy('B', 40, 2)],
]);
function reader(change = (s: string) => s) {
  return phailReader(async url => {
    const page = pages.get(url);
    assert.ok(page, 'unexpected URL ' + url);
    return change(page);
  });
}

test('PhAIL uses the benchmark roster, human-free ranks and both public clocks, including zero and the preview', async () => {
  const rows = await reader()('phail-robolab');
  assert.deepEqual(rows.map(r => [r.model, r.score, r.trials, r.metrics.freeScore]), [['A', 50, 1, 0], ['B', 40, 2, 80]]);
  assert.deepEqual(rows[0].metrics, { rankLow: 1, rankHigh: 2, scoreMargin: 1.4, speed: 1.2, speedMargin: 0.03, episodes: 1,
    freeRankLow: 1, freeRankHigh: 2, freeScore: 0, freeSpeed: 1.2 });
  assert.equal(rows[0].link, link);
  assert.equal(rows[0].low, undefined);
  assert.equal(phailBoard('phail-droid-everyday').aliases?.['Cosmos3 Nano'], 'cosmos3-nano-policy-droid');
  assert.equal(phailBoard('phail-robolab').aliases?.GR00T, undefined);
});

test('PhAIL rejects a wrong protocol, a missing policy and a truncated or duplicated recording', async () => {
  for (const [from, to] of [
    ['"defaultTime":300', '"defaultTime":240'], ['"worldQuery":{}', '"worldQuery":{"thinking":"free"}'],
    ['"id":"2"', '"id":"1"'], ['"model":"Example A"', '"model":"Unknown"'], ['"page":"/model/', '"page":"https://other.example/'],
    ['class="model-name">Example A', 'class="model-name">Example B'], ['<th>Reliability', '<th>Accuracy'],
    ['@5m %', '@4m %'], ['% subtask score</td>', '% success</td>'], ['@5m tasks/min', '@5m items/min'],
    ['of 2', 'of 4'], ['1–2<span>', '2–1<span>'], ['<td>2</td>', '<td>3</td>'], ['50 &plusmn;', '51 &plusmn;'],
    ['class="model-maker">Example', 'class="model-maker">Other'], ['data-world="free"', 'data-world="charged"'],
  ]) {
    await assert.rejects(reader(s => s.replaceAll(from, to))('phail-robolab'), /PhAIL:/, from);
  }
  assert.throws(() => phailRoster(p, board([])), /roster/);
});

test('PhAIL never fills a missing tenth free result from the first nine', () => {
  const rows = Array.from({ length: 10 }, (_, i) => ({
    model: String(i), link: root + '/model/Example%20' + i, score: 50,
    metrics: { rankLow: 1, rankHigh: 2, speed: 1.2 } as Record<string, number>,
  }));
  const visible = rows.slice(0, 9).map(r => homeRow(r.model, 50)).join('');
  const page = '<section id="b-robolab"><div data-world="charged">' + visible +
    '</div><div id="b-robolab-free" data-world="free">' + visible + '</div></section>';
  checkPhailHome(p, page, rows);
  assert.equal(rows[8].metrics.freeScore, 50);
  assert.equal(rows[9].metrics.freeScore, undefined);
  assert.throws(() => checkPhailHome(p, page.replace(homeRow('7', 50), ''), rows), /incomplete/);
});

test('PhAIL retains asymmetric bounds only on a matching measurement', async () => {
  const id = 'phail-droid-everyday';
  const bounds = { ciLow: 48.7, ciHigh: 51.5, speedLow: 1.18, speedHigh: 1.24 };
  const old: Parameters<typeof preservePhail>[2] = [[id, 'a', null, null, 50, null, null, null,
    { ...bounds, episodes: 1, speed: 1.2 }, { low: 48.7, high: 51.5 }]];
  const rows = await reader()('phail-robolab');
  const run = (next: typeof rows) => preservePhail(id, next, old, label => label.toLowerCase());
  for (const key of ['trials', 'score', 'speed', 'speedMargin', 'scoreMargin']) {
    const changed = structuredClone(rows);
    if (key === 'trials' || key === 'score') changed[0][key] = 99;
    else changed[0].metrics[key] = 99;
    run(changed);
    assert.equal(changed[0].low, undefined);
    assert.equal(changed[0].metrics.speedLow, undefined);
  }
  assert.throws(() => run(rows.slice(1)), /missing policy/);
  run(rows);
  assert.equal(rows[0].low, 48.7);
  assert.equal(rows[0].high, 51.5);
  for (const [key, value] of Object.entries(bounds)) assert.equal(rows[0].metrics[key], value);
});

test('a versioned preview must match the roster title and the canonical model page', async () => {
  // Like GR00T N1.7, the display label has a version that the page name omits.
  const versioned = (title: string, maker = 'Example') => reader(s => s
    .replace('"label":"B"', '"label":"B v2","title":"' + title + '"')
    .replaceAll('class="model-name">B</span>', 'class="model-name">B v2</span>')
    .replace('B v2</span><span class="model-maker">Example', 'B v2</span><span class="model-maker">' + maker));
  const rows = await versioned('Example B v2')('phail-robolab');
  assert.equal(rows[1].model, 'B v2');
  assert.equal(rows[1].link, root + '/model/Example%20B');
  await assert.rejects(versioned('Example B v3')('phail-robolab'), /wrong preview model/);
  await assert.rejects(versioned('Other B v2', 'Other')('phail-robolab'), /wrong preview model/);
  await assert.rejects(versioned('Example B v2', 'Other')('phail-robolab'), /wrong preview model/);
});
