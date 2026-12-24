import assert from 'node:assert/strict';
import test from 'node:test';
import raster, { publishedRows as rasterRows } from '../../leaderboards/raster-200k.ts';
import latent, { publishedRows as latentRows } from '../../leaderboards/latentrisk-ja.ts';
import finance, { publishedRows as financeRows } from '../../leaderboards/fincompute.ts';
import majstroj, { publishedRows as translationRows } from '../../leaderboards/majstroj.ts';
import twin, { publishedRows as intentRows } from '../../leaderboards/twintent-bench.ts';
import ner, { publishedRows as entityRows } from '../../leaderboards/myfinener.ts';

const papers = [
  [raster, rasterRows, '2612.38821v1', 15, 14, 114],
  [latent, latentRows, '2612.38683v1', 13, 13, 507],
  [finance, financeRows, '2612.38272v1', 113, 33, 436],
  [majstroj, translationRows, '2612.39538v1', 123, 83, 428],
  [twin, intentRows, '2612.39366v1', 32, 29, 521],
  [ner, entityRows, '2612.39351v1', 26, 6, 125],
] as const;

test('Each fixed comparison retains its complete runs and all paired measures', () => {
  for (const [board, read, version, count, matches, metrics] of papers) {
    const rows = read();
    assert.equal(board.static, 'paper');
    assert.equal(board.aliasesOnly, true);
    assert.equal(board.url, 'https://arxiv.org/abs/' + version);
    assert.equal(board.feed, 'https://arxiv.org/' + (board === ner ? 'pdf/' : 'html/') + version);
    assert.equal(rows.length, count);
    assert.equal(rows.filter(r => Object.hasOwn(board.aliases!, r.model)).length, matches);
    assert.equal(new Set(rows.map(r => JSON.stringify([board.aliases![r.model] ?? r.model, r.setting]))).size, count);
    const keys = rows.flatMap(r => Object.keys(r.metrics ?? {}));
    assert.equal(keys.length, metrics);
    assert.deepEqual(new Set(keys), new Set(Object.keys({ ...board.parts, ...board.stats })));
    assert(rows.every(r => Number.isFinite(r.score) && Object.values(r.metrics ?? {}).every(Number.isFinite)));
    for (const row of rows) {
      if (row.low !== undefined || row.high !== undefined) assert(row.low! <= row.score && row.score <= row.high!);
    }
    assert.notEqual(rows[0].metrics, read()[0].metrics);
  }
});

test('Changed HTML articles and changed PDF bytes block all six imports without network access', async t => {
  const mock = t.mock.method(globalThis, 'fetch', async (_url: string) => new Response('<article>changed data</article>'));
  // Advance the clock only in this mock test. The production fetcher always uses its normal crawl delay.
  let time = Date.now();
  t.mock.method(Date, 'now', () => time += 20_000);
  for (const [board] of papers) {
    await assert.rejects(board.fetch(), board === ner ? /chart changed/ : /changed arXiv article/);
  }
  assert.deepEqual(mock.mock.calls.map(c => c.arguments[0]), papers.map(([board]) => board.feed));
});

test('Raster excludes starred and uncertain cohorts and keeps the three paired text runs', () => {
  const rows = rasterRows();
  assert.equal(rows.filter(r => r.setting === 'Image only').length, 12);
  assert(!rows.some(r => /3\.8-Max|MP-OPD/.test(r.model)));
  assert.deepEqual(rows.filter(r => r.model === 'GPT-6-sol').map(r => r.score), [72.91, 89.04]);
  assert.equal(raster.aliases!['Qwen3-VL-8B'], 'qwen3-vl-8b-instruct');
  assert.equal(rows.at(-1)?.metrics?.chinese, undefined);
});

test('LatentRisk keeps achievement, uncertainty and safety rates separate', () => {
  const row = latentRows()[0];
  assert.deepEqual([row.score, row.low, row.high, row.metrics?.safe, row.metrics?.unsafe], [76.4, 72.5, 80.2, 59.6, 4.1]);
  assert.equal(row.metrics?.metA1, 88.9);
  assert.equal(row.metrics?.negativeA1, 1.7);
  assert.equal(row.metrics?.metG1, undefined);
  assert.equal(latent.stats?.unsafe.better, 'lower');
});

test('FinCompute keeps cost and uncertainty in source units and separates trained weights', () => {
  const rows = financeRows();
  assert.deepEqual([rows[0].score, rows[0].cost, rows[0].metrics?.fpb], [0.718, 0.000032, 0.82]);
  assert.equal(rows[0].metrics?.macroF1Sd, undefined);
  assert.equal(rows[6].metrics?.macroF1Sd, 0.003);
  assert.equal(rows.filter(r => r.cost !== undefined).length, 52);
  assert(rows.some(r => r.score === 0.897 && r.setting === 'Full fine-tuning' && r.cost === undefined));
  assert(!rows.some(r => / \+ |\(4-bit\)|\(8-bit\)/.test(r.model) && finance.aliases?.[r.model]));
  assert.deepEqual(rows.filter(r => r.model.startsWith('Mistral') && r.setting === '3-shot logit').map(r => r.score), [0.772]);
});

test('Majstroj uses test chrF++ without development scores, reference oracles or implicit model versions', () => {
  const rows = translationRows();
  assert.equal(rows.filter(r => r.low !== undefined).length, 49);
  assert.equal(rows.filter(r => r.models?.includes('GPT-OSS-120B')).length, 5);
  assert.equal(majstroj.aliases?.['Gemini Pro (latest)'], undefined);
  assert.equal(majstroj.aliases?.['DeepSeek-V4-Pro'], 'deepseek-v4-pro-0813');
  assert(!rows.some(r => /oracle/i.test(r.setting ?? '')));
  const top = rows.find(r => r.score === 40.9)!;
  assert.deepEqual([top.low, top.high, top.trials, top.metrics?.bleu], [40.1, 41.7, 3, 15.1]);
  assert.equal(majstroj.aliases?.[top.model], undefined);
  const full = rows.find(r => r.model === 'Qwen3-8B + Majstroj' && r.trials === 3)!;
  assert.deepEqual([full.score, full.metrics?.mozi, full.metrics?.xunzi], [37.4, 37.5, 35.2]);
  assert.equal(rows.find(r => r.model === 'GPT-OSS-120B' && r.setting === 'Induced rules')?.score, 30.9);
});

test('TwIntent keeps first decisions apart from task success and post-training apart from the base model', () => {
  const rows = intentRows();
  assert.deepEqual([rows[0].score, rows[0].metrics?.success, rows[0].metrics?.allIntent], [86.1, 89.3, 76.7]);
  assert.equal(rows.filter(r => r.setting === 'Reasoning on').length, 12);
  const sft = rows.find(r => r.score === 97.7)!;
  assert.equal(sft.metrics?.success, 94.9);
  assert.equal(twin.aliases?.[sft.model], undefined);
  assert(!rows.some(r => r.model === 'Qwen3.5-35B-A3B'));
});

test('myFineNER keeps combined micro F1, individual seeds and usable output coverage separate', () => {
  const rows = entityRows();
  const xlm = rows.filter(r => r.model === 'XLM-R Large POS+NER');
  assert.deepEqual(xlm.map(r => [r.score, r.trials]), [[0.8319, 5], [0.8459, 1]]);
  assert.equal(xlm[0].metrics?.microSd, 0.0087);
  assert.equal(xlm[1].metrics?.formal, 0.8307);
  assert.equal(xlm[1].metrics?.spoken, 0.8551);
  assert.equal(ner.aliases?.['Gemini-2.5-Flash'], undefined);
  assert.deepEqual(rows.filter(r => r.model === 'Gemini-2.5-Flash').map(r => [r.score, r.metrics?.usable]), [[0.7976, 99.73], [0.8036, 99.86]]);
});
