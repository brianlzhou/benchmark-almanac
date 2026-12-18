import { test } from 'node:test';
import assert from 'node:assert/strict';
import board from '../../leaderboards/compression-bench.ts';

function fixture(key: string, checkpoint = 'DeepSeek-V4.1-Flash-1214') {
  const main = key === 'all corpora';
  const series = Array.from({ length: 18 }, (_, i) => ({
    model: i === 0 ? checkpoint : i === 1 ? 'Kimi-K3.1-Pro' : 'Version-' + i,
    name: i === 0 ? 'DeepSeek V4.1 Flash' : i === 1 ? 'Kimi K3.1 Pro' : 'Version ' + i,
    score: 2, curve: [[12, main ? 10 : 1, 3]],
  }));
  return 'mini-SWE-agent with 12h acting limit · harmonic mean over all 10 corpora ' +
    Object.keys(board.parts!).map(k => '<a href="corpora/' + k + '.html"></a>').join('') +
    '<script id="chart-data" type="application/json">' + JSON.stringify({ name: key, series }) + '</script>' +
    series.map(s => {
      const path = (main ? '' : '../') + 'models/' + s.model + '.html';
      const fields = ['<a href="' + path + '">' + s.name + (main ? ' (default)' : '') + '</a>', '2.000×',
        ...(main ? ['10M'] : ['2 MB', '2', '1', '2', '2', '3', '1M', '2 s'])];
      return '<tr data-href="' + path + '">' + fields.map(cell => '<td>' + cell + '</td>').join('') + '</tr>';
    }).join('');
}

test('Compression Bench keeps the dated checkpoint and validates final ratios separately from peaks', async t => {
  let change = (s: string) => s;
  t.mock.method(globalThis, 'fetch', async (url: string) => {
    const corpus = url.match(/corpora\/([\w-]+)\.html$/)?.[1] ?? 'all corpora';
    return new Response(corpus === 'all corpora' ? change(fixture(corpus)) : fixture(corpus));
  });
  const rows = await board.fetch();
  assert.equal(rows.length, 18);
  assert.equal(rows[0].model, 'DeepSeek V4.1 Flash-1214');
  assert.equal(rows[0].metrics?.peak, 3);
  assert.equal(rows[0].metrics?.harmonicMean, 2);
  assert.equal(rows[1].link, board.url + 'models/Kimi-K3.1-Pro.html');
  for (const bad of ['../model', '.name', 'two..dots', 'model?x=1', 'model%20name']) {
    change = () => fixture('all corpora', bad);
    await assert.rejects(board.fetch(), /Mismatched chart/);
  }
  change = s => s.replace('<a href="models/DeepSeek', '<a href="models/Wrong');
  await assert.rejects(board.fetch(), /model link/);
  change = s => s.replace('<a href="models/DeepSeek', '<a href="models/Other.html"></a><a href="models/DeepSeek');
  await assert.rejects(board.fetch(), /model link/);
  change = s => s.replace('Flash (default)', 'Pro (default)');
  await assert.rejects(board.fetch(), /label/);
  change = s => s.replace('"score":2', '"score":2.0001');
  await assert.rejects(board.fetch(), /mean changed/);
});

test('Compression Bench rejects a mixed cohort and missing context details', async t => {
  const protocol = ' thinking level, context strategy. <b>Truncation</b> <b>Compaction</b>';
  const total = '<label for="view-all">All runs <span class="count">30</span></label>';
  let current = fixture('all corpora') + protocol + total;
  t.mock.method(globalThis, 'fetch', async () => new Response(current));
  await assert.rejects(board.fetch(), /cohort/);
  current = current.replace('<b>Compaction</b>', '');
  await assert.rejects(board.fetch(), /context strategies/);
  current = fixture('all corpora') + '<tr data-href="models/one..two.html"></tr>';
  await assert.rejects(board.fetch(), /Mismatched chart/);
});
