import { test } from 'node:test';
import assert from 'node:assert/strict';
import { dataPath, readJson } from '../util.ts';
import { parsePicovoice, picovoiceId } from './picovoice.ts';
import type { MeasureTables } from '../../../src/lib/measure-tables.ts';

const saved = readJson<MeasureTables>(dataPath('measure-tables.json'))[picovoiceId]
  .filter((t) => t.source.includes('/README.md#') && !t.key.startsWith('historical-'));
const parse = (text: string) => parsePicovoice(text, '1'.repeat(40), '2026-12-16');

// Reconstruct a small source with all reviewed language/metric combinations.
let source = '# Speech-to-Text Benchmark\n[Picovoice](https://picovoice.ai)\n## Results\n';
let language = '';
for (const t of saved) {
  const [lang, topic] = t.title.split(' · ');
  if (language !== lang) source += '### ' + lang + '\n';
  language = lang;
  source += '#### ' + topic + '\n';
  source += '| Engine | ' + t.columns.map((c) => c.name).join(' | ') + ' |\n';
  source += '|' + ':--:|'.repeat(t.columns.length + 1) + '\n';
  for (const r of t.rows) {
    const values = r.values.map((v, i) => t.columns[i].unit === '%' ? v!.toFixed(1) + '%' : String(v));
    source += '| ' + r.label + ' | ' + values.join(' | ') + ' |\n';
  }
  source += '\n';
}

test('Picovoice preserves mode, language, units, checkpoints and published averages', () => {
  const result = parse(source.replaceAll('\n', '\r\n'));
  assert.equal(result.length, 27);
  assert.deepEqual(result.map((t) => t.rows), saved.map((t) => t.rows));
  assert.deepEqual(result.map((t) => t.columns), saved.map((t) => t.columns));
  assert.equal(result.find((t) => t.key === 'en-cpu-size')?.columns[0].unit, 'core-hours');
  assert.equal(result.find((t) => t.key === 'en-latency')?.columns[0].unit, 'ms');
  assert.equal(result.find((t) => t.key === 'en-memory')?.columns[0].unit, 'MB');
  assert.ok(result.find((t) => t.key === 'zh-stream-cer'));
  assert.ok(!result.some((t) => t.key === 'zh-stream-wer'));
});

test('Picovoice rejects missing sections, unit drift, duplicates and a changed corpus', () => {
  const first = source.match(/^\| [^|]+ \| [0-9.]+% .+$/m)![0];
  for (const bad of [
    source.split('### Mandarin')[0], source.replace('LibriSpeech test-other', 'Unreviewed'),
    source.replace('Average', 'Median'), source.replace('Latency (ms)', 'Latency (s)'),
    source.replace(first, first + '\n' + first), source.replace(first, first.replace('%', '')),
    source.replace(first, first.replace(/[\d.]+%/, 'invalid%')),
    source.replace(first, first.replace(/[\d.]+%/, '192.0%')),
    source.replace(first, first.replace(/[\d.]+% \|$/, '99.0% |')),
    source.replace('#### Streaming Engines Character Error Rate', '#### Streaming Engines Word Error Rate'),
    source + '\n### Unreviewed language', source.replace('## Results', '## Results pending'),
  ]) assert.throws(() => parse(bad));
  assert.throws(() => parsePicovoice(source, 'main', '2026-12-16'));
});
