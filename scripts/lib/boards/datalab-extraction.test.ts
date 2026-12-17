import test from 'node:test';
import assert from 'node:assert/strict';
import { extractionBoard, extractionRows } from './datalab-extraction.ts';

const omni = 'omni-extract-bench';
const flat = 'extractbench-pro-flat';
const scope = 'OmniExtractBench v1.1 (620 documents, 20,001 pages)';
const names = [
  'Datalab | Lumen Extract accurate | $11.25 ($15 list)',
  'Datalab | Lumen Extract balanced | $5.625 ($7.50 list)',
  'Codex | GPT-6.2 Sol (medium) | $6.37',
  'Codex | GPT-6 Luna (medium) | $1.12',
  'Claude Code | Opus 5.5 | $11.35',
  'Claude Code | Sonnet 5.5 | $4.33',
  'Claude Code | Haiku 5.5 | $1.68',
  'Reducto | Deep Extract v3 | $40.00',
  'Reducto | Extract v4 | $20.00',
  'Extend | Operator (parse 2.5.0) | $60.00',
  'LlamaExtract | Agentic Plus | $89.28',
  'LlamaExtract | Agentic | $37.50',
];
function card(entries = names) {
  return [
    '## Results',
    'Every system on ' + scope + ', run with citations enabled and scored with `field_matching`.',
    'failed documents count as 0. 25% data-sharing rate alongside list price per 1,000 answered pages.',
    '| system | setting | USD / 1k pages | accuracy | coverage | misread | unfound | fabricated | invented item | invented field |',
    '| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |',
    ...entries.map(name => '| ' + name + ' | 94.98 | 99.7% | 2.23 | 1.68 | 0.54 | 0.57 | 0.00 |'),
    '', '1,800 s per-document timeout', '## License', '| suite | documents |',
  ].join('\n');
}
test('Datalab retains the two prices, product tier and zero error rates', () => {
  const rows = extractionRows(omni, card());
  assert.equal(rows.length, 12);
  assert.deepEqual(rows[1], { model: 'Datalab Lumen Extract balanced', score: 94.98, metrics: {
    usdPer1kPages: 5.625, listUsdPer1kPages: 7.5, coverage: 99.7, misread: 2.23,
    unfound: 1.68, fabricated: 0.54, inventedItem: 0.57, inventedField: 0,
  } });
  assert.equal(rows[2].metrics?.listUsdPer1kPages, undefined);
  assert.ok(rows.every(row => row.cost === undefined));
  assert.equal(extractionBoard(omni).chart?.x.key, 'usdPer1kPages');
});
test('Datalab distinguishes harness runs from API products and recognizes complete additions', () => {
  const rows = extractionRows(omni, card([...names, 'Codex | GPT-6 Luna (high) | $2.27']));
  assert.equal(extractionBoard(omni).harnesses, 'system');
  assert.equal(extractionBoard(flat).harnesses, 'system');
  assert.equal(rows.filter(r => r.harness === 'Codex').length, 3);
  assert.equal(rows.filter(r => r.harness === 'Claude Code').length, 3);
  assert.equal(rows.at(-1)?.setting, 'high effort');
  assert.equal(rows[4].model, 'Claude Opus 5.5');
  assert.equal(rows[0].harness, undefined);
});
test('Datalab rejects an edition swap, missing systems, price and schema drift', () => {
  const raw = card(), other = raw.replace(scope, 'ExtractBenchPro-Flat (100 documents, 2,622 pages)');
  assert.equal(extractionRows(flat, other).length, 12);
  assert.throws(() => extractionRows(flat, raw));
  for (const v of [other, card(names.slice(1)), card([...names, names[1]]), raw.replace('1.1 (620', '1.2 (620'),
    raw.replace('1,800 s', '900 s'), raw.replace('field_matching', 'llm_judge'),
    raw.replace('USD / 1k pages', 'USD / doc'), raw.replace('unfound | fabricated', 'fabricated | unfound'),
    raw.replace('$7.50 list', '$8.00 list'), raw.replace(' ($7.50 list)', ''),
    raw.replace('99.7%', '0.997'), raw.replace('94.98', '95.98'), raw.replace('0.00 |', '- |'),
    raw.replace('2.23 |', '2.23 ms |'), raw.replace('(medium)', ''),
  ]) assert.throws(() => extractionRows(omni, v));
});
