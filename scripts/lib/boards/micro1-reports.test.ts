import assert from 'node:assert/strict';
import { test } from 'node:test';
import { financeRows, medicalRows, reportCard } from './micro1-reports.ts';

function finance() {
  const best = Array.from({ length: 17 }, (_, i) => ({ name: 'M ' + i + ' (high)', score: 30 + i }));
  const mean = best.map(x => ({ ...x, score: x.score - 5 })).reverse();
  return { defaultTab: 'best-at-3', tabs: [{ id: 'mean', rows: mean }, { id: 'best-at-3', rows: best }] };
}

function medical() {
  const rows = Array.from({ length: 14 }, (_, i) => ({ name: 'M ' + i, score: 70.1, benchmarks: { pathologybench: 69, pharmabench: 71.1 } }));
  return { defaultTab: 'overall', tabs: [{ id: 'scores', overall: { id: 'overall', metric: 'Composite' },
    benchmarks: [{ id: 'pathologybench' }, { id: 'pharmabench' }], rows }] };
}

test('The document, series and data assignment must all match', () => {
  const url = 'https://www.micro1.ai/benchmark/medical-index';
  const markup = '<link href="' + url + '" rel="canonical"/><div data-benchmark-id="medical-index"></div>';
  const card = 'window.benchmarks_data["medical-index"] = {"ok":1};';
  const parse = (s: string, at: number) => JSON.parse(s.slice(at, s.indexOf(';', at)));
  const read = (s: string) => reportCard(s, url, 'medical-index', parse);
  assert.deepEqual(read(markup + card + card), { ok: 1 });
  for (const page of [
    markup, markup + card + card.replace('1', '2'), markup.replace(url, 'https://www.micro1.ai/research') + card,
    markup.replace('id="medical-index"', 'id="other"') + card, markup + card.replace('medical-index', 'other'),
    markup + card.replace('{"ok":1}', 'functionCall()'), markup + markup + card,
    markup + card + card.replace('{"ok":1}', '[]'),
  ]) assert.throws(() => read(page), /micro1/);
});

test('Finance joins Best@3 and mean by complete name and effort, independent of tab and row order', () => {
  const chart = finance();
  assert.deepEqual(financeRows(chart)[0], { model: 'M 0', setting: 'high', score: 30, trials: 3, metrics: { meanScore: 25 } });
  const changes: Array<(c: ReturnType<typeof finance>) => void> = [
    c => { c.defaultTab = 'mean'; }, c => { c.tabs.push(c.tabs[0]); }, c => { c.tabs[0].rows.pop(); },
    c => { c.tabs.forEach(x => x.rows.pop()); }, c => { c.tabs[1].rows[0].score = NaN; },
    c => { c.tabs[1].rows[0].score = 110; }, c => { c.tabs[0].rows[0].score = 99; },
    c => { c.tabs[0].rows[0].name = 'M 16 (low)'; }, c => { c.tabs[1].rows[0].name = c.tabs[1].rows[1].name; },
    c => { c.tabs[0].rows.push({ name: 'Other', score: 3 }); },
  ];
  for (const change of changes) {
    const c = finance();
    change(c);
    assert.throws(() => financeRows(c), /micro1/, String(change));
  }
});

test('Medical Index requires the matching composite and both retained components in every row', () => {
  assert.deepEqual(medicalRows(medical())[0], { model: 'M 0', score: 70.1, metrics: { pathologybench: 69, pharmabench: 71.1 } });
  const edits: Array<(c: ReturnType<typeof medical>) => void> = [
    c => { c.tabs[0].rows.pop(); }, c => { c.tabs[0].rows[0].score = 32; }, c => { c.defaultTab = 'pharmabench'; },
    c => { c.tabs[0].overall.metric = 'Mean'; }, c => { c.tabs[0].benchmarks.push({ id: 'wellnessbench' }); },
    c => { c.tabs[0].benchmarks.pop(); }, c => { c.tabs[0].id = 'parts'; }, c => { c.tabs.push(c.tabs[0]); },
    c => { c.tabs[0].rows[0].benchmarks.pharmabench = NaN; }, c => { c.tabs[0].rows[0].name = 'M 1'; },
    c => { Object.assign(c.tabs[0].rows[0].benchmarks, { wellnessbench: 70 }); },
  ];
  for (const change of edits) {
    const c = medical();
    change(c);
    assert.throws(() => medicalRows(c), /micro1/, String(change));
  }
});
