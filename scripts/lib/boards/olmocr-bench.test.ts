import test from 'node:test';
import assert from 'node:assert/strict';
import { parseOlmOCR } from '../../leaderboards/olmocr-bench.ts';

const labels = [
  'Mistral OCR API', 'Marker 1.10.1', 'MinerU 2.5.4*', 'DeepSeek-OCR',
  'Nanonets-OCR2-3B', 'PaddleOCR-VL*', 'Infinity-Parser 7B*', 'Chandra OCR 0.1.0*',
];
const versions = [
  'olmOCR (first release)', 'v0.1.60 + Dynamic temp scaling', 'v0.1.68 + Better prompting',
  'v0.2.0 + New trainer, YAML, img resize, Qwen 2.5 VL', 'v0.3.0 + Handle blank pages',
  'v0.4.0 + Synth data, RLVR, souping',
];
const header = ['', 'ArXiv', 'Old<br>scans<br>math', 'Tables', 'Old scans', 'Headers &amp; footers',
  'Multi column', 'Long tiny text', 'Base', 'Overall'];
const row = (cells: string[]) => '<tr>' + cells.map(s => '<td>' + s + '</td>').join('') + '</tr>';
function table(extra: string[]) {
  return '<p>Results marked with *, which are reported by model authors.</p><table>' + row(header) +
    [...labels, '', ...extra].map(label => label
      ? row([label, ...Array(8).fill('80.0'), label.includes('Infinity') ? '80.0±?' : '80.0±1.0'])
      : row([''])).join('') + '</table>';
}
const root = table(['olmOCR v0.4.0']);
const history = table(versions);

test('keeps root identities and adds only the five earlier releases', () => {
  const rows = parseOlmOCR(root, history);
  assert.equal(rows.length, 14);
  assert.deepEqual(rows.slice(0, 9).map(r => r.model), [...labels.map(s => s.replace('*', '')), 'olmOCR v0.4.0']);
  assert.ok(rows.slice(0, 9).every(r => !r.source && !r.setting));
  assert.ok(rows.slice(9).every(r => r.source === 'releases' && Object.keys(r.metrics!).length === 8));
  assert.equal(rows[6].low, undefined);
  assert.equal(rows[6].high, undefined);
  assert.equal(rows[10].model, 'olmOCR v0.1.60');
  assert.equal(rows[10].setting, 'Dynamic temp scaling');
  assert.equal(rows[10].low, 79);
  assert.equal(rows[10].high, 81);
});
test('rejects missing, duplicate, renamed and conflicting rows', () => {
  for (const other of [
    table(versions.slice(1)), table([...versions, versions[0]]), history + history,
    history.replace('v0.3.0', 'v0.3.1'), history.replace('80.0±1.0', '80.0±1.1'),
    history.replace('80.0</td>', '80.1</td>'), history.replace('PaddleOCR-VL*', 'PaddleOCR-VL'),
    history.replace('reported by', 'edited by'),
  ]) assert.throws(() => parseOlmOCR(root, other), /olmocr-bench/);
});
test('rejects missing cells, malformed values, unsupported unknown intervals and shifted headers', () => {
  for (const other of [
    history.replace('ArXiv', 'Base'), history.replace('<td>80.0</td>', ''),
    history.replace('80.0', '80.0*'), history.replace('80.0', '104.0'),
    history.replace('80.0±1.0', '80.0±?'), history.replace('80.0±1.0', '80.0±'),
    history.replaceAll('80.0±1.0', '82.0±1.0'),
  ]) assert.throws(() => parseOlmOCR(root, other), /olmocr-bench/);
  assert.throws(() => parseOlmOCR('', history), /olmocr-bench/);
});
