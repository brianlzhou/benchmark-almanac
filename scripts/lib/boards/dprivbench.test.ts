import assert from 'node:assert/strict';
import { test } from 'node:test';
import board from '../../leaderboards/dprivbench.ts';

function paper(caption: string, names: string[], header = 'Task-Avg') {
  const row = (...cells: string[]) => '<tr>' + cells.map(c => '<td>' + c + '</td>').join('') + '</tr>';
  const table = (name: string, body: string) => '<figure class="ltx_table"><figcaption>' + name + '</figcaption><table>' + body + '</table></figure>';
  return table('Table 2: ' + caption, row('', header, 'Lap.') + names.map(n => row(n, n === 'System-1' ? '0.923' : '0.741', '1.000')).join('') + row('Model-Avg', '-', '0.966')) +
    table('Table 3: Category 2', row('Model', 'F1 Score', 'Precision', 'Recall') +
      Array.from({ length: 14 }, (_, i) => row('System-' + i, '0.614 ± 0.050', '0.657 ± 0.034', '0.576 ± 0.029')).join(''));
}

test('DPrivBench joins both Category 1 captions and rejects lost measurements', async t => {
  const names = Array.from({ length: 11 }, (_, i) => 'System-' + i).reverse();
  let html = '';
  t.mock.method(globalThis, 'fetch', async () => new Response(html));
  for (const caption of ['Category 1', 'Cate-1']) {
    html = paper(caption, names);
    const rows = await board.fetch();
    assert.equal(rows.length, 14);
    assert.equal(rows.filter(r => r.metrics?.cat1Accuracy !== undefined).length, 11);
    assert.equal(rows[0].metrics?.cat1Accuracy, 74.1);
    assert.equal(rows[1].metrics?.cat1Accuracy, 92.3);
    assert.equal(rows[0].score, 61.4);
    assert.equal(rows[0].low, 56.4);
    assert.equal(rows[0].high, 66.4);
    assert.equal(rows[0].metrics?.precision, 65.7);
    assert.equal(rows[0].metrics?.recall, 57.6);
    assert.equal(rows[11].metrics?.cat1Accuracy, undefined);
  }
  const full = paper('Cate-1', names);
  html = full.replaceAll('System-1<', 'Gemini-3-Pro-High<').replace('System-13<', 'Gemini-3.1-Pro-High<');
  const gemini = (await board.fetch()).filter(r => r.model.startsWith('Gemini'));
  assert.deepEqual(gemini.map(r => [r.model, r.setting, r.metrics?.cat1Accuracy]), [
    ['Gemini 3 Pro', 'high', 92.3], ['Gemini 3.1 Pro', 'high', undefined],
  ]);
  html = full.replace('0.923', '0');
  assert.equal((await board.fetch())[1].metrics?.cat1Accuracy, 0);
  for (html of [
    full.replace('Category 2', 'Category 20'), full.replace('Precision', 'Other'),
    full.replace('0.657 ± 0.034', 'unreported'), full.replace('0.576 ± 0.029', '1.001 ± 0.029'),
    full.replace('0.614 ± 0.050', '0.614'), full + full.slice(full.indexOf('<figure', 1)),
    paper('Category 10', names), paper('Cate-1', names, 'Lap.'),
    paper('Cate-1', names.slice(1)), paper('Cate-1', [...names, names[0]]),
    paper('Cate-1', ['Different model', ...names.slice(1)]),
    paper('Cate-1', names).replace('0.741', 'unreported'),
    paper('Cate-1', names).replace('0.741', '1.001'),
    paper('Cate-1', names).replace('System-13', 'System-12'),
    paper('Cate-1', names) + paper('Category 1', names)
  ]) await assert.rejects(() => board.fetch(), /DPrivBench/);
});
