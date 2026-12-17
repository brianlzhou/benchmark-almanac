import assert from 'node:assert/strict';
import test from 'node:test';
import { buildProductIndex, productForRow } from '../../../src/lib/product-analytics.ts';
import type { Product } from '../../../src/lib/types.ts';
import board, { longArrayRows } from '../../leaderboards/longarray-extract.ts';
import { dataPath, readJson } from '../util.ts';

const systems: [string, number, number][] = [
  ['Extend MAX', 99.2, 301], ['LandingAI Parse + Extract', 99.04, 457], ['Reducto Deep Extract', 97.4, 846],
  ['Claude Opus 4.7', 83.1, 532], ['Reducto Standard', 80.9, 201], ['Pulse Effort', 68.8, 324],
  ['Pulse Auto', 64.5, 219], ['Gemini 3.1 Pro', 47.3, 332], ['LlamaParse Standard', 47.2, 88],
  ['LlamaParse Agentic', 34.7, 149], ['GPT-5.5', 31.6, 128], ['Gemini 3.5 Flash', 31.1, 186],
];

function figure(rows = systems) {
  const desc = rows.map(([n, v, s]) => n + ' ' + v + '% at ' + s + 's').join('; ');
  const points = [...rows].reverse().map(([n, v, s]) => '<circle><title>' + n + ': ' + v + '% at ' + s + 's</title></circle>');
  return '<desc id="d">Scatter of 12 systems, mean wall-clock seconds per document against mean per-document accuracy: ' +
    desc + '.</desc><circle r="6"/><circle r="5"/>' + points.join('');
}

test('LongArray-Extract pairs titles with times and keeps LandingAI cost on the full run', () => {
  const rows = longArrayRows(figure());
  assert.deepEqual(rows.map(r => [r.model, r.score, r.metrics?.seconds]), systems);
  assert.deepEqual(rows.filter(r => r.metrics?.completed).map(r => r.model),
    ['LandingAI Parse + Extract', 'Claude Opus 4.7', 'Gemini 3.1 Pro', 'GPT-5.5', 'Gemini 3.5 Flash']);
  assert.equal(board.costPer, 'run');
  assert.deepEqual(rows.filter(r => r.cost || r.date).map(r => [r.model, r.date, r.cost]),
    [['LandingAI Parse + Extract', '2026-11-23', 150.84]]);
  assert.equal(board.chart?.frontier, false);
});

test('LongArray-Extract rejects missing, duplicated, relabeled and conflicting entries', () => {
  assert.throws(() => longArrayRows(figure(systems.slice(1))), /scope/);
  assert.throws(() => longArrayRows(figure().replaceAll('Extend MAX', 'Pulse Auto')), /point/);
  assert.throws(() => longArrayRows(figure().replaceAll('Reducto Deep Extract', 'Unnamed peer')), /point/);
  assert.throws(() => longArrayRows(figure().replace('301s', '302s')), /disagree/);
  assert.throws(() => longArrayRows(figure().replaceAll('99.04%', '99.26%')), /LandingAI run/);
  assert.throws(() => longArrayRows(figure().replaceAll('301s', '0s')), /point/);
  assert.throws(() => longArrayRows(figure().replaceAll('99.2%', '109.2%')), /point/);
});

test('LongArray-Extract identifies eight product tiers and keeps Pulse speech entries separate', () => {
  const index = buildProductIndex(readJson<Product[]>(dataPath('products.json')));
  const match = (name: string, benchmark = board.benchmark, harness: string | null = null) =>
    productForRow(index, { benchmark, name, model: '', harness })?.id;
  assert.deepEqual(systems.map(([name]) => match(name)), [
    'extend', 'landingai-ade', 'reducto', undefined, 'reducto', 'pulse-document-extraction',
    'pulse-document-extraction', undefined, 'llamacloud', 'llamacloud', undefined, undefined,
  ]);
  assert.equal(match('Pulse', 'mistt-bench'), undefined);
  assert.equal(match('Pulse Auto', 'mistt-bench'), undefined);
  assert.equal(match('Pulse Effort', 'extractbench-pro', 'pulse_schema_effort'), 'pulse-document-extraction');
  assert.equal(match('LandingAI Agentic Document Extraction (DPT-3 Pro)', 'extractbench', 'landingai_ade_v2_extract'), 'landingai-ade');
});
