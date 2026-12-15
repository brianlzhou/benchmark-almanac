import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import test from 'node:test';
import { paperChartRows, paperHtml } from './arxiv-throttled.ts';
import { publishedRows, publishedTables } from './published-arxiv.ts';

type Block = Parameters<typeof publishedRows>[1][number];

function figure(rows: string[][], id = 'S1.T1') {
  return `<figure class="ltx_table" id="${id}"><figcaption>Table 1. Test</figcaption><table>${rows.map((r) => '<tr>' + r.map((c) => '<td>' + c + '</td>').join('') + '</tr>').join('')}</table></figure>`;
}

function block(html: string): Block {
  const { anchor, digest, figureDigest } = publishedTables(html)[0];
  return { anchor, digest, figureDigest, model: 0, score: 1, rows: [1] };
}

const source = figure([
  ['Model', 'Mean', 'Aux'],
  ['GPT-4o<sup>1</sup>', '.25', '0'],
  ['B', '−4.5', '—'],
]);
const base = block(source);

test('checks anchors, captions, cells, and superscripts even when parsed rows have not changed', () => {
  for (const changed of [
    '',
    source + source,
    source.replace('S1.T1', 'S1.T2'),
    source.replace('Test', 'Revision'),
    source.replace('.25', '.26'),
    source.replace('1</sup>', '2</sup>'),
  ]) {
    assert.throws(() => publishedRows(changed, [base]), /changed or absent/);
  }
});

test('keeps zero distinct from unavailable metrics and avoids implicit snapshot assignment', () => {
  assert.deepEqual(publishedRows(source, [{ ...base, score: [1, 100], rows: [1, 2], metrics: { aux: 2 } }]), [
    { model: 'GPT-4o (snapshot unspecified)', score: 25, metrics: { aux: 0 } },
    { model: 'B', score: -450 },
  ]);
});

test('requires actual scores and labels with finite scales', () => {
  for (const value of ['', '-', 'n/a', '%', '0.1 or 2', '1..1', '70 ± 1..3', '41 [2.0, 3.4)', '80% (2/5)']) {
    const html = figure([
      ['Model', 'Mean'],
      ['A', value],
    ]);
    assert.throws(() => publishedRows(html, [block(html)]));
  }
  for (const scale of [0, -1, NaN, Infinity])
    assert.throws(() => publishedRows(source, [{ ...base, score: [1, scale] }]), /Invalid paper column/);
  assert.throws(() => publishedRows(source, [{ ...base, names: { 1: '   ' } }]), /Missing model/);
  assert.throws(() => publishedRows(source, [{ ...base, rows: [100] }]), /Absent paper row/);
});

test('guards offset intervals and does not add a score delta twice', () => {
  const html = figure([
    ['Model', 'Mean', 'Delta', 'Error', 'Percent'],
    ['A', '1230 -11,+19', '43.2 −3.1', '78 ± 0.9', '50% (2/4)'],
  ]);
  const b = block(html);
  const rows = publishedRows(html, [
    {
      ...b,
      score: [1, 1, 'center'],
      low: [1, 1, 'offsetLow'],
      high: [1, 1, 'offsetHigh'],
      metrics: {
        before: [2, 1, 'signedScore'],
        delta: [2, 1, 'delta'],
        stdDev: [3, 1, 'std'],
        rate: [4, 1, 'ratio'],
        n: [4, 1, 'denominator'],
      },
    },
  ]);
  assert.deepEqual(rows, [
    {
      model: 'A',
      score: 1230,
      low: 1219,
      high: 1249,
      metrics: { before: 43.2, delta: -3.1, stdDev: 0.9, rate: 50, n: 4 },
    },
  ]);
  assert.throws(() => publishedRows(source, [{ ...base, high: 2 }]), /outside reported bounds/);
});

test('allows repeated models only in distinct settings or harnesses', () => {
  assert.throws(() => publishedRows(source, [base, base]), /Repeated paper row/);
  assert.equal(
    publishedRows(source, [base, { ...base, setting: 'few-shot' }, { ...base, harness: 'Agent' }]).length,
    3,
  );
});

test('joins by confirmed row labels, including transposed supplements', () => {
  const other = figure(
    [
      ['Model', 'A', 'B'],
      ['Cost', '1.1', '2.2'],
    ],
    'S1.T2',
  );
  const html = source + other;
  const extra = { ...block(other), transpose: true, rows: [1, 2], labels: { 'GPT-4o': 'A' }, metrics: { price: 1 } };
  const both = { ...base, rows: [1, 2], supplements: [extra] };
  assert.deepEqual(
    publishedRows(html, [both]).map((r) => r.metrics?.price),
    [1.1, 2.2],
  );
  assert.throws(() => publishedRows(source, [both]), /Changed supplement/);
  assert.throws(() => publishedRows(html, [{ ...both, supplements: [{ ...extra, rows: [2, 1] }] }]), /Model mismatch/);
  assert.throws(() => publishedRows(html, [{ ...both, metrics: { price: 2 } }]), /Repeated supplemental metric/);
});

test('serializes HTML and PDF retrieval and recovers from changed PDF data', async (t) => {
  let now = 1000000;
  const calls: number[] = [];
  t.mock.method(Date, 'now', () => now);
  t.mock.method(globalThis, 'setTimeout', (fn: () => void, delay: number) => {
    now += delay;
    queueMicrotask(fn);
  });
  t.mock.method(globalThis, 'fetch', async () => {
    calls.push(now);
    return new Response('paper');
  });
  const url = 'https://arxiv.org/pdf/2000.00000';
  const digest = createHash('sha256').update('paper').digest('hex');
  const attempts = await Promise.allSettled([
    paperHtml(url),
    paperChartRows(url, 'changed', []),
    paperChartRows(url, digest, [{ model: 'A', score: 0 }]),
  ]);
  assert.deepEqual(
    attempts.map((r) => r.status),
    ['fulfilled', 'rejected', 'fulfilled'],
  );
  assert.deepEqual(calls, [1000000, 1015100, 1030200]);
});

test('paper ranges require matching units and ordered endpoints', () => {
  function read(value: string) {
    const html = figure([
      ['Model', 'Mean', 'Range'],
      ['A', '42', value],
    ]);
    return publishedRows(html, [
      { ...block(html), metrics: { minimum: [2, 1, 'minimum'], maximum: [2, 1, 'maximum'] } },
    ])[0].metrics;
  }
  assert.deepEqual(read('37%-61%'), { minimum: 37, maximum: 61 });
  assert.deepEqual(read('37.5 % – 61.6 %'), { minimum: 37.5, maximum: 61.6 });
  assert.deepEqual(read('58.36-62.18'), { minimum: 58.36, maximum: 62.18 });
  for (const value of ['37%-61', '37-61%', '61%-37%', '37%%-61%%', '37%-61s', '37s-61s', '37%'])
    assert.throws(() => read(value), /Invalid range/);
});

test('reads confidence bands, explicit half-widths, and ordered triples', () => {
  const html = figure([
    ['Model', 'Mean', 'Runs', 'Band'],
    ['A', '76.5 ± 0.5 (+3.1)', '8 / 19.5 / 70', '49 (40-51)'],
  ]);
  const r = publishedRows(html, [
    {
      ...block(html),
      low: [1, 1, 'ciLow'],
      high: [1, 1, 'ciHigh'],
      metrics: {
        a: [2, 1, 'left'],
        b: [2, 1, 'middle'],
        c: [2, 1, 'right'],
        min: [3, 1, 'bandLow'],
        max: [3, 1, 'bandHigh'],
        point: [3, 1, 'bandCenter'],
      },
    },
  ]);
  assert.deepEqual(r, [
    { model: 'A', score: 76.5, low: 76, high: 77, metrics: { a: 8, b: 19.5, c: 70, min: 40, max: 51, point: 49 } },
  ]);
  const bad = html.replace('40-51', '40-48');
  assert.throws(() => publishedRows(bad, [{ ...block(bad), score: [3, 1, 'bandCenter'] }]), /Invalid confidence/);
});

test('parameter counts accept an explicit B unit and reject other magnitudes', () => {
  function read(label: string) {
    const html = figure([
      ['Model', 'Mean', 'Size'],
      ['A', '42', label],
    ]);
    return publishedRows(html, [{ ...block(html), params: [2, 1, 'billions'] }])[0].params;
  }
  assert.equal(read('4.1B †'), 4.1);
  assert.equal(read('70 B'), 70);
  for (const label of ['0B', '10B/1B', '67', '$4B', '2M', '7B tokens'])
    assert.throws(() => read(label), /Invalid billions/);
});

test('underline detail is opt-in and rejects other marks', () => {
  function read(label: string) {
    const html = figure([
      ['Model', 'Mean'],
      ['A', label],
    ]);
    return publishedRows(html, [{ ...block(html), score: [1, 1, 'underline'] }])[0].score;
  }
  assert.equal(read('70.4 ¯'), 70.4);
  assert.equal(read('70.4'), 70.4);
  for (const label of ['70.4¯', '70.4 ¯ 80', '¯ 70.4', '70.4 5'])
    assert.throws(() => read(label), /Invalid underlined/);
});

test('seconds, signed arrow changes, arrow annotations and slash-separated quartets are explicit', () => {
  const html = figure([
    ['Model', 'Mean', 'Time', 'Accuracy', 'Delta', 'Four fields'],
    ['A', '47.5', '34.5s', '0.04 →', '22 ↓ 1.25', '0.1/0.25/0.37/0.95'],
  ]);
  const cfg: Block = {
    ...block(html),
    metrics: {
      seconds: [2, 1, 'seconds'],
      marked: [3, 1, 'directional'],
      point: [4, 1, 'arrowScore'],
      change: [4, 1, 'arrowChange'],
      a: [5, 100, 'quad1'],
      b: [5, 100, 'quad2'],
      c: [5, 1, 'quad3'],
      d: [5, 1, 'quad4'],
    },
  };
  function read(s: string) {
    return publishedRows(s, [{ ...block(s), metrics: { ...cfg.metrics } }])[0].metrics;
  }
  assert.deepEqual(read(html), {
    seconds: 34.5,
    marked: 0.04,
    point: 22,
    change: -1.25,
    a: 10,
    b: 25,
    c: 0.37,
    d: 0.95,
  });
  assert.equal(read(html.replace('↓ 1.25', '- 0.0'))?.change, 0);
  assert.equal(read(html.replace('↓ 1.25', '↑ 1.25'))?.change, 1.25);
  assert.equal(read(html.replace('↓ 1.25', '↓1.25%'))?.change, -1.25);
  for (const bad of ['- 1.25', '↓ -0.5', '↑ 2.3s', '↓ 1.25%%'])
    assert.throws(() => read(html.replace('↓ 1.25', bad)), /Invalid change/);
  assert.throws(() => read(html.replace('34.5s', '34.5ms')), /Invalid seconds/);
  assert.throws(() => read(html.replace('0.04 →', '0.04 → 1')), /Invalid directional/);
  assert.throws(() => read(html.replace('/0.95', '')), /Ambiguous numeric quartet/);
});

test('half-widths use the preceding estimate and require a plus-minus sign', () => {
  function read(x: string, y: string) {
    const html = figure([
      ['Model', 'Score', '95% CI'],
      ['A', x, y],
    ]);
    return publishedRows(html, [{ ...block(html), low: [2, 1, 'halfWidthLow'], high: [2, 1, 'halfWidthHigh'] }])[0];
  }
  assert.deepEqual(read('7.5', '±2.5'), { model: 'A', score: 7.5, low: 5, high: 10 });
  assert.equal(read('7.5', '±0').low, 7.5);
  for (const value of ['-1.0', '2.5', '±-3', '±4%']) assert.throws(() => read('7.5', value), /Invalid half-width/);
});

test('a separated decimal point is accepted only for an explicit zero prefix', () => {
  function read(x: string) {
    const html = figure([
      ['Model', 'Score'],
      ['A', x],
    ]);
    return publishedRows(html, [{ ...block(html), score: [1, 1, 'spacedFraction'] }])[0].score;
  }
  assert.equal(read('0 .8448'), 0.8448);
  for (const value of ['2 .7', '0.7', '0 .4 .5', '0 .4%']) assert.throws(() => read(value), /Invalid spaced fraction/);
});

test('a parenthesized standard deviation needs an explicit plus-minus sign', () => {
  function read(x: string) {
    const html = figure([
      ['Model', 'Score', 'Token counts'],
      ['A', '1', x],
    ]);
    return publishedRows(html, [
      { ...block(html), metrics: { mean: [2, 1, 'meanBracketSd'], dev: [2, 1, 'bracketSd'] } },
    ])[0].metrics;
  }
  assert.deepEqual(read('124.5 ( ± 5.1)'), { mean: 124.5, dev: 5.1 });
  for (const value of ['124.5 (5.1)', '124.5 ± 5.1', '± 1', '124.5 (±-5.1)'])
    assert.throws(() => read(value), /Invalid parenthesized deviation/);
});

test('later FeedbackEval rounds may carry a standalone improvement arrow', () => {
  function read(x: string) {
    const html = figure([
      ['Model', 'Score'],
      ['A', x],
    ]);
    return publishedRows(html, [{ ...block(html), score: [1, 1, 'upOrPlain'] }])[0].score;
  }
  assert.equal(read('12.8 ↑'), 12.8);
  assert.equal(read('88'), 88);
  for (const value of ['17.9 ↓', '12.8 ↑ 2', '2 3', '↑'])
    assert.throws(() => read(value), /Invalid improvement marker/);
});

test('MinorBench percentages must include units for both endpoints', () => {
  function read(x: string) {
    const html = figure([
      ['Model', 'Score'],
      ['A', x],
    ]);
    const row = publishedRows(html, [
      { ...block(html), score: [1, 1, 'bandCenter'], low: [1, 1, 'bandLow'], high: [1, 1, 'bandHigh'] },
    ])[0];
    return [row.score, row.low, row.high];
  }
  assert.deepEqual(read('2.0% (0.0% - 6.0%)'), [2, 0, 6]);
  assert.deepEqual(read('72% (70%-90%)'), [72, 70, 90]);
  for (const value of ['4% (1-9%)', '4 (1%-9%)', '6% (8%-9%)', '93% (88%-101%)'])
    assert.throws(() => read(value), /Invalid confidence limits/);
});
test('Browse times use minutes and two-digit seconds', () => {
  function read(x: string) {
    const html = figure([
      ['Model', 'Score'],
      ['A', x],
    ]);
    return publishedRows(html, [{ ...block(html), score: [1, 1, 'minutesSeconds'] }])[0].score;
  }
  assert.equal(read('2:09'), 129);
  assert.equal(read('25:55'), 1555);
  for (const value of ['1:60', '1.26', '-1:09', '12:02:50', '2:3'])
    assert.throws(() => read(value), /Invalid minutes and seconds/);
});
test('A separated zero in a printed percentage requires the explicit percent sign', () => {
  function read(x: string) {
    const html = figure([
      ['Model', 'Score'],
      ['A', x],
    ]);
    return publishedRows(html, [{ ...block(html), score: [1, 1, 'spacedPercent'] }])[0].score;
  }
  assert.equal(read('0. 0%'), 0);
  assert.equal(read('0. 395%'), 0.395);
  for (const value of ['0. 1', '0. 3 4%', '9. 2%', '12 2%'])
    assert.throws(() => read(value), /Invalid spaced percentage/);
});

test('table panels verify the original panel and explicitly linked columns', () => {
  const panel = figure([
    ['Model', 'Main', 'FPS'],
    ['A', '0.7', '24fps'],
  ])
    .replace('ltx_table', 'ltx_figure ltx_figure_panel')
    .replace('<figcaption>Table 1. Test</figcaption>', '');
  const html = '<figure class="ltx_figure">' + panel + '</figure>';
  const link: Block = { ...block(html), metrics: { frameRate: [2, 1, 'fps'] } };
  assert.equal(publishedTables(html).length, 1);
  assert.deepEqual(publishedRows(html, [link])[0].metrics, { frameRate: 24 });
  assert.throws(() => publishedRows(html.replace('ltx_figure_panel', 'ltx_table'), [link]), /changed or absent/);
  const invalid = html.replace('24fps', '24ms');
  assert.throws(() => publishedRows(invalid, [{ ...link, ...block(invalid) }]), /Invalid frames per second/);
  assert.deepEqual(publishedTables(html.replace('<table>', '<img><table>')), []);
});
