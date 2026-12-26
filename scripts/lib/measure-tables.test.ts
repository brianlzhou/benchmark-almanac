import { test } from 'node:test';
import assert from 'node:assert/strict';
import { checkHarnessComparison, checkMeasureTables, harnessForMeasure, measurePresentation, measureRowAnchor, parseMeasureTables, isScoredTable, matchesCatalogPaper, taskScoreSource, type MeasureTables } from '../../src/lib/measure-tables.ts';

test('a second benchmark key cannot hide an earlier set of tables', () => {
  const source = String.raw`{"demo":[{"key":"a"}], "d\u0065mo": [{"key":"b"}]}`;
  assert.throws(() => parseMeasureTables(source), /Duplicate benchmark.*demo/);
  assert.throws(() => parseMeasureTables('{"demo":[], "other":[], "demo":[]}'), /Duplicate benchmark/);
  assert.throws(() => parseMeasureTables('{"demo": [}'), SyntaxError);
  const table = { key: 'a', title: '}{ "demo": [ ]', rows: [{ label: 'A' }, { label: 'B' }] };
  const data = { demo: [table], another: [table] };
  assert.deepEqual(parseMeasureTables(JSON.stringify(data, null, 2)), data);
});

const ok: MeasureTables = {
  demo: [{
    key: 'part-a', title: 'Part A', condition: 'Same test', source: 'https://example.org/paper#T1',
    locator: 'Table 1', retrieved: '2026-01-26',
    columns: [
      { name: 'Accuracy', definition: 'Share correct', unit: '%', better: 'higher', kind: 'score' },
      { name: 'Cost', definition: 'Cost per task', unit: 'USD', better: 'lower', kind: 'stat' },
    ],
    rows: [
      { label: 'Example', model: 'demo', setting: 'One', values: [0, null] },
      { label: 'Example', model: 'demo', setting: 'Two', values: [90, 0] },
      { label: 'Unlisted', values: [50, 1] },
    ],
  }],
};
function check(data: unknown) {
  checkMeasureTables(data, new Set(['demo']), new Set(['demo']));
}

test('separate measures keep zero, null, repeat settings and unlisted labels distinct', () => {
  const d = structuredClone(ok);
  check(d);
  assert.deepEqual(d, ok);
});
test('links from an earlier table survive a split without shadowing current rows or tables', () => {
  const d = structuredClone(ok);
  const table = d.demo[0];
  table.previousAnchor = 'study-old';
  table.rows[1].previousAnchor = 'measure-old-row-1';
  check(d);
  for (const bad of ['study-old', 'measure-part-a-row-1', 'measure-old-row-1', 'measure-a-row-0', 'other']) {
    table.rows[0].previousAnchor = bad;
    assert.throws(() => check(d), /measure anchor/);
  }
  delete table.rows[0].previousAnchor;
  d.demo.push({ ...ok.demo[0], key: 'old' });
  assert.throws(() => check(d), /measure anchor/);
});
test('a table can reproduce published decimal places without changing the stored values', () => {
  const data = structuredClone(ok);
  const t = data.demo[0];
  t.displayDecimals = 1;
  t.rows[0].values[0] = 100 / 3;
  check(data);
  assert.equal(t.rows[0].values[0], 100 / 3);
  for (const invalid of [null, -1, 0.5, 16, NaN, '1']) {
    Object.assign(t, { displayDecimals: invalid });
    assert.throws(() => check(data), /display precision/);
  }
});
test('a harness can apply to one measure without claiming the rest of a row', () => {
  const data = structuredClone(ok);
  const row = data.demo[0].rows[0];
  row.harnessId = 'cli';
  assert.equal(harnessForMeasure(row, 'Cost'), 'cli');
  row.harnessMeasures = ['Accuracy'];
  check(data);
  assert.equal(harnessForMeasure(row, 'Accuracy'), 'cli');
  assert.equal(harnessForMeasure(row, 'Cost'), undefined);
  for (const invalid of [null, 'Accuracy', [], ['Accuracy', 'Accuracy'], ['Cost'], ['Unknown'], [1]]) {
    Object.assign(row, { harnessMeasures: invalid });
    assert.throws(() => check(data), /harnessMeasures/);
  }
  row.harnessMeasures = ['Accuracy'];
  delete row.harnessId;
  assert.throws(() => check(data), /harnessMeasures/);
});
test('table links use explicit registry IDs and keep the model, source values and duplicate key intact', () => {
  const tables = structuredClone(ok);
  const rows = tables.demo[0].rows;
  rows[0].harnessId = 'cli';
  rows[0].productId = 'app';
  rows[2].productId = 'app';
  const registries = { harnessIds: new Set(['cli']), productIds: new Set(['app']) };
  const ids = new Set(['demo']);
  const linked = structuredClone(tables);
  checkMeasureTables(tables, ids, ids, registries);
  assert.deepEqual(tables, linked);
  assert.equal(measureRowAnchor('part-a', 0), 'measure-part-a-row-1');
  assert.equal(measureRowAnchor('part-a', 2), 'measure-part-a-row-3');
  for (const field of ['harnessId', 'productId'] as const) {
    for (const value of [null, false, 0, {}, '', ' ', 'a b', ' bad', 'bad ', 'a/b', '../other']) {
      const invalid = structuredClone(tables);
      Object.assign(invalid.demo[0].rows[0], { [field]: value });
      assert.throws(() => check(invalid), new RegExp(field));
    }
    const wrong = structuredClone(tables);
    wrong.demo[0].rows[0][field] = field === 'productId' ? 'cli' : 'app';
    assert.throws(() => checkMeasureTables(wrong, ids, ids, registries), new RegExp(field));
  }
  rows.push({ ...rows[0], harnessId: undefined, productId: undefined });
  assert.throws(() => checkMeasureTables(tables, ids, ids, registries), /duplicate system/);
});

test('bad collections and benchmark ids fail validation', () => {
  for (const data of [null, [], { demo: [] }, { missing: ok.demo }, { demo: [...ok.demo, ...ok.demo] }]) {
    assert.throws(() => check(data));
  }
});
test('tables require a specific source and unique, complete columns', () => {
  const t = ok.demo[0];
  for (const patch of [
    { key: '../' }, { title: ' ' }, { condition: null }, { retrieved: '2026-02-30' },
    { source: 'javascript:alert(0)' }, { source: 'https://secret@example.org' }, { locator: '' },
    { columns: [] }, { columns: [t.columns[0], t.columns[0]] }, { rows: [] },
  ]) assert.throws(() => check({ demo: [{ ...t, ...patch }] }));
  for (const patch of [{ name: '' }, { definition: '' }, { unit: '' }, { better: null }, { better: 'up' }, { kind: 'guess' }]) {
    assert.throws(() => check({ demo: [{ ...t, columns: [{ ...t.columns[0], ...patch }, t.columns[1]] }] }));
  }
});
test('rows need one score, a literal label, exact width and a known model if linked', () => {
  const t = ok.demo[0];
  for (const patch of [
    { label: '' }, { setting: '' }, { setting: 'Two' }, { model: 'missing' },
    ...[[0], [0, 0, 0], [null, 0], [NaN, 10], [10, Infinity], ['10', 1], [-1, null], [101, 1]].map((values) => ({ values })),
  ]) assert.throws(() => check({ demo: [{ ...t, rows: [{ ...t.rows[0], ...patch }, ...t.rows.slice(1)] }] }));
});

test('a separate descriptive table can accompany scores but never establishes coverage', () => {
  const s = ok.demo[0];
  const stats = { ...s, key: 'supplement', columns: [s.columns[1]], rows: [{ label: 'Example', values: [0] }] };
  check({ demo: [...ok.demo, stats] });
  assert.throws(() => check({ demo: [stats] }));
  assert.throws(() => check({ demo: [...ok.demo, { ...stats, rows: [{ label: 'Example', values: [null] }] }] }));
});

test('explicitly descriptive collections carry numbers but do not count as task scores', () => {
  const t = ok.demo[0];
  const example = { ...t, key: 'observed', descriptive: true as const,
    columns: [{ ...t.columns[1], better: null }], rows: [{ label: 'Observed', values: [0] }] };
  const other = { ...example, key: 'second' };
  check({ demo: [example, other] });
  assert.equal([].some(isScoredTable), false);
  assert.equal([example, other].some(isScoredTable), false);
  assert.equal(ok.demo.some(isScoredTable), true);
  for (const bad of [
    [example, t], [example, { ...other, descriptive: undefined }], [{ ...t, descriptive: true }],
    [{ ...example, columns: [t.columns[1]] }], [{ ...example, rows: [{ label: 'Empty', values: [null] }] }],
    ...[false, 1, 'true', null].map((descriptive) => [{ ...example, descriptive }]),
  ]) assert.throws(() => check({ demo: bad }));
});

test('only scored task tables determine who ran a benchmark', () => {
  const observation = { ...ok.demo[0], columns: [ok.demo[0].columns[1]] };
  const paper = 'https://arxiv.org/html/2501.12345#T1';
  const first = { ...ok.demo[0], source: paper };
  const second = { ...first, source: 'https://arxiv.org/pdf/2501.12345#page=8' };
  assert.equal(taskScoreSource([]), undefined);
  assert.equal(taskScoreSource([observation]), undefined);
  assert.deepEqual(taskScoreSource([observation, first, second]), { paper });
  assert.equal(taskScoreSource([first, { ...second, source: 'https://arxiv.org/pdf/2501.12345v2' }]), 'other');
  assert.equal(taskScoreSource([first, { ...second, source: 'https://arxiv.org/pdf/2501.54321' }]), 'other');
});

test('a project table or a separate leaderboard prevents a one-paper attribution', () => {
  const project = { ...ok.demo[0], source: 'https://example.org/leaderboard' };
  const paper = 'https://aclanthology.org/2022.emnlp-main.403.pdf#page=7';
  const printed = { ...project, source: paper };
  const board = { url: project.source, feed: project.source };
  assert.equal(taskScoreSource([project]), 'other');
  assert.equal(taskScoreSource([printed, project]), 'other');
  assert.equal(taskScoreSource([printed], board), 'other');
  assert.deepEqual(taskScoreSource([printed], { ...board, feed: paper.split('#')[0] }), { paper });
  assert.equal(taskScoreSource([{ ...printed, source: 'https://arxiv.org.example.com/pdf/2501.12345' }]), 'other');
});

test('target scores retain their sign and distinguish parity from a missing direction', () => {
  const t = ok.demo[0];
  const set = (patch: Record<string, unknown>, value = 5) => ({
    demo: [{ ...t, columns: [{ ...t.columns[0], better: null, ...patch }], rows: [{ label: 'A', values: [value] }] }],
  });
  check(set({ unit: 'percentage points', target: 0 }, -3));
  check(set({ target: 50 }, 43.5));
  for (const target of [undefined, null, NaN, Infinity, '0', -1, 101]) assert.throws(() => check(set({ target })));
  assert.throws(() => check(set({ better: 'lower', target: 0 })));
  assert.throws(() => check(set({ kind: 'stat', target: 50 })));
  assert.throws(() => check(set({ target: 50 }, -1)));
});

test('task scores keep a paper distinct from project assets and a second study', () => {
  const report = 'https://ai.meta.com/static-resource/movie-gen-research-paper';
  const cvpr = 'https://openaccess.thecvf.com/content/CVPR2026/papers/Example_CVPR_2026_paper.pdf';
  const nips = 'https://papers.nips.cc/paper_files/paper/2025/file/example-Paper-Datasets_and_Benchmarks_Track.pdf';
  const iclr = 'https://proceedings.iclr.cc/paper_files/paper/2026/file/example-Paper-Conference.pdf';
  for (const url of [report, cvpr, iclr, nips]) {
    const paper = url + '#page=1';
    const first = { ...ok.demo[0], source: paper };
    assert.deepEqual(taskScoreSource([first, { ...first, source: url + '#page=2' }]), { paper });
    assert.equal(taskScoreSource([first, { ...first, source: 'https://arxiv.org/pdf/2501.00001' }]), 'other');
    assert.equal(taskScoreSource([{ ...first, source: url + '?download=dataset' }]), 'other');
    assert.equal(taskScoreSource([{ ...first, source: url.replace('.com/', '.com.example/').replace('.cc/', '.cc.example/') }]), 'other');
  }
  assert.equal(taskScoreSource([{ ...ok.demo[0], source: 'https://ai.meta.com/static-resource/dataset.pdf' }]), 'other');
});

test('reviewed papers keep their table fragments distinct from data files on the same host', () => {
  const papers = [
    'https://papers.neurips.cc/paper_files/paper/2025/file/96a9caf416c8951812a666eca742e050-Paper-Datasets_and_Benchmarks_Track.pdf',
    'https://pmc.ncbi.nlm.nih.gov/articles/PMC10272508/',
    'https://pmc.ncbi.nlm.nih.gov/articles/PMC12443230/',
    'https://pmc.ncbi.nlm.nih.gov/articles/PMC13458524/',
    'https://pmc.ncbi.nlm.nih.gov/articles/PMC2705260/',
    'https://pmc.ncbi.nlm.nih.gov/articles/PMC3168320/',
    'https://tac.nist.gov/publications/2017/additional.papers/TAC2017.ADR_overview.proceedings.pdf',
    'https://trec.nist.gov/pubs/trec33/papers/Overview_medvidqa.pdf',
    'https://zenodo.org/records/10104547/files/bc8_symptemist_overview.pdf',
    'https://openreview.net/pdf/169e86c1bdc876a59ba34260d0b19c704ae7d9aa.pdf',
    'https://openreview.net/pdf?id=uimrBBfDCH',
    'https://openreview.net/pdf?id=vsYt8UHGzI',
    'https://personales.upv.es/prosso/resources/LaiEtAl_NLDB18.pdf',
    'https://cdt.org/wp-content/uploads/2024/09/updated-508-Prep-CDT-Issue-Brief-Chatbot-Responses-on-Disability-Rights-and-Voting-FINAL.pdf',
    'https://openaccess.thecvf.com/content/ICCV2023/supplemental/Chen_FPR_False_Positive_Rectification_for_Weakly_Supervised_Semantic_Segmentation_ICCV_2023_supplemental.pdf',
    'https://openaccess.thecvf.com/content_cvpr_2018/CameraReady/0005.pdf',
    'https://orca.cardiff.ac.uk/id/eprint/188941/1/ShapeComplexity_SHREC2026.pdf',
    'https://raw.githubusercontent.com/XiaomiMiMo/MiMo-Audio/380cb0379276b2c57f0c4d59d02c7f3e441e417c/MiMo-Audio-Technical-Report.pdf',
    'https://www.mdpi.com/2073-8994/17/12/2060',
  ];
  for (const url of papers) {
    const first = { ...ok.demo[0], source: url + '#T1' };
    assert.deepEqual(taskScoreSource([first, { ...first, source: url + '#T2' }]), { paper: first.source });
    const data = { ...first, source: new URL('results.csv', url).href };
    assert.equal(taskScoreSource([data]), 'other');
    assert.equal(taskScoreSource([first, data]), 'other');
    assert.equal(taskScoreSource([{ ...first, source: url + '?other=1' }]), 'other');
  }
  assert.equal(taskScoreSource(papers.map(source => ({ ...ok.demo[0], source }))), 'other');
});

test('task results identify the benchmark authors only when the catalog names the same paper', () => {
  const independent = 'https://arxiv.org/pdf/2512.01113#page=16';
  assert.equal(matchesCatalogPaper(independent), false);
  assert.equal(matchesCatalogPaper(independent, 'https://arxiv.org/abs/2406.04229'), false);
  assert.equal(matchesCatalogPaper(independent, 'https://arxiv.org/abs/2512.01113'), true);
  assert.equal(matchesCatalogPaper('https://arxiv.org/pdf/2512.01113v2', 'https://arxiv.org/abs/2512.01113'), true);
  assert.equal(matchesCatalogPaper('https://arxiv.org/pdf/2512.01113v2', 'https://arxiv.org/abs/2512.01113v1'), false);
  const study = 'https://aclanthology.org/2026.smm4h-1.49.pdf#page=6';
  assert.equal(matchesCatalogPaper(study, 'https://aclanthology.org/2026.smm4h-1.49/'), true);
  assert.equal(matchesCatalogPaper(study, 'https://aclanthology.org/2026.smm4h-1.4/'), false);
  assert.equal(matchesCatalogPaper(study, 'https://aclanthology.org.example.com/2026.smm4h-1.49/'), false);
  const flowGen = 'https://openreview.net/pdf?id=uimrBBfDCH#page=7';
  assert.equal(matchesCatalogPaper(flowGen, 'https://openreview.net/forum?id=uimrBBfDCH'), true);
  assert.equal(matchesCatalogPaper(flowGen, 'https://openreview.net/pdf?id=vsYt8UHGzI'), false);
  assert.equal(matchesCatalogPaper(flowGen, 'https://openreview.net/forum?id=vsYt8UHGzI'), false);
});

test('a PMLR paper matches only the PDF with the same volume and article ID', () => {
  const article = 'https://proceedings.mlr.press/v306/lee26bj.html';
  const pdf = 'https://raw.githubusercontent.com/mlresearch/v306/main/assets/lee26bj/lee26bj.pdf#page=43';
  assert.equal(matchesCatalogPaper(pdf, article), true);
  assert.equal(matchesCatalogPaper(pdf, article.replace('/v306/', '/v305/')), false);
  assert.equal(matchesCatalogPaper(pdf, article.replace('lee26bj', 'lee26bk')), false);
  assert.equal(matchesCatalogPaper(pdf.replace('lee26bj.pdf', 'supplement.pdf'), article), false);
  assert.equal(matchesCatalogPaper(pdf.replace('mlresearch', 'fork'), article), false);
});

test('paper attribution does not equate unrelated papers, hosts, or items in one repository', () => {
  assert.equal(matchesCatalogPaper('https://arxiv.org/html/2508.10104v1#S6.T12', 'https://arxiv.org/abs/1702.04405'), false);
  assert.equal(matchesCatalogPaper('https://openreview.net/forum?id=AB', 'https://openreview.net/forum?id=Ab'), false);
  assert.equal(matchesCatalogPaper('https://arxiv.org.example.org/abs/2508.10104', 'https://arxiv.org/abs/2508.10104'), false);
  assert.equal(matchesCatalogPaper('https://example.org/papers?id=12', 'https://example.org/papers?id=13'), false);
  assert.equal(matchesCatalogPaper('https://example.org/papers/1#table', 'https://example.org/papers/1'), true);
  assert.equal(matchesCatalogPaper('https://github.com/x/y/blob/main/results.md', 'https://github.com/x/y'), false);
  assert.equal(matchesCatalogPaper('https://aclanthology.org/2026.smm4h-1.49/', 'https://aclanthology.org/2026.smm4h-1.49.pdf'), true);
  assert.equal(matchesCatalogPaper('https://arxiv.org/abs/2406.04229', 'https://arxiv.org/pdf/2406.04229v2'), false);
});

test('named harness participants require a descriptive comparison with distinct registered IDs', () => {
  const record = { id: 'demo', harnessScope: 'agent-harness', descriptiveHarnesses: ['a', 'b'] };
  const ids = new Set(['a', 'b']);
  const tables: MeasureTables = { demo: [{
    ...ok.demo[0], descriptive: true,
    columns: [{ name: 'Steps saved', definition: 'Relative reduction', unit: '%', better: null, kind: 'stat' }],
    rows: [{ label: 'Compared', values: [7] }],
  }] };
  checkMeasureTables(tables, new Set(['demo']), new Set());
  checkHarnessComparison(record, tables, ids, false);
  for (const v of [[], ['a'], ['a', 'a'], ['a', 'x'], 'a', null]) {
    assert.throws(() => checkHarnessComparison({ ...record, descriptiveHarnesses: v }, tables, ids, false), /distinct registered/);
  }
  for (const wrong of [{}, { demo: [] }, ok]) {
    assert.throws(() => checkHarnessComparison(record, wrong, ids, false), /descriptive harness/);
  }
  assert.throws(() => checkHarnessComparison({ ...record, harnessScope: 'eval-framework' }, tables, ids, false));
  assert.throws(() => checkHarnessComparison(record, tables, ids, true));
  tables.demo[0].rows[0].model = 'demo';
  assert.throws(() => checkHarnessComparison(record, tables, ids, false));
});

test('a linked score note survives export and marks percentages and selected statistics', () => {
  const t = structuredClone(ok.demo[0]);
  t.note = 'One run. * ' + t.source;
  const before = structuredClone(t);
  assert.deepEqual(measurePresentation(t), { note: 'One run.', locator: '* Table 1', suffixes: ['%*', ''] });
  assert.deepEqual(t, before);
  t.note = '* ' + t.source;
  t.locator = '* Table 1';
  t.columns[1].name += '*';
  assert.deepEqual(measurePresentation(t), { note: '', locator: '* Table 1', suffixes: ['%*', '*'] });
});
test('unmarked tables and notes about another source retain their ordinary display', () => {
  const t = ok.demo[0];
  for (const note of [undefined, 'No change.', '* ' + t.source + '0', 'See ' + t.source]) {
    assert.deepEqual(measurePresentation({ ...t, note }), { note, locator: t.locator, suffixes: ['%', ''] });
  }
});
