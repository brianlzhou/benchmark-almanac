import assert from 'node:assert/strict';
import test from 'node:test';
import { originalOcrRows } from '../../leaderboards/ocrbench-v2.ts';
import { ocr22Tables } from './ocrbench-v22.ts';

const en = ['Recognition', 'Referring', 'Spotting', 'Extraction', 'Parsing', 'Calculation', 'Understanding', 'Reasoning'];
const cn = ['Recognition', 'Extraction', 'Parsing', 'Understanding', 'Reasoning'];
const names = (n: number) => Array.from({ length: n }, (_, i) => 'Model-' + i);

function archive() {
  const row = (cells: (string | number)[]) => '<tr>' + cells.map(x => '<td>' + x + '</td>').join('') + '</tr>';
  function table(models: string[], columns: string[]) {
    const header = row(['Rank', 'Method', 'Venue', 'Open-source', 'LLM Size', 'Average', ...columns]);
    return '<table>' + header + models.map((model, i) => row([
      i + 1, model, '-', 'Yes', '8B', i, ...columns.map(() => i),
    ])).join('') + '</table>';
  }
  return 'Archived Legacy OCRBench v2' + ['2026-09', '2026-06', '2026-03', '2025-09', '2025-06']
    .map((date, i) => '<div id="leaderboard-' + date + '">' + (i ? '' : table(names(26), en) +
      table(['MiniCPM-o-4.5', 'Claude Opus 4.6', 'MiniCPM-V-4.5-8B', ...names(21).reverse()], cn)) + '</div>').join('');
}

test('OCRBench v2 retains all English results and pairs Chinese scores by name, including zero', () => {
  const rows = originalOcrRows(archive());
  assert.equal(rows.length, 26);
  assert.equal(rows[0].score, 0);
  assert.equal(rows[0].metrics?.Spotting, 0);
  assert.equal(rows[0].metrics?.chinese, 23);
  assert.equal(rows[20].metrics?.['chinese:Extraction'], 3);
  assert.equal(rows[21].metrics?.chinese, undefined);
  assert.equal(rows[0].params, 8);
  assert.equal(rows[0].date, '2026-09-28');
  assert.equal(rows.some(r => r.model === 'Claude Opus 4.6'), false);
});

test('OCRBench v2 rejects a new round, missing or duplicate models and altered columns or numbers', () => {
  const source = archive();
  for (const changed of [
    source.replace('2026-09', '2026-12'), source.replace('Model-1<', 'Model-0<'),
    source.replace(/<tr><td>1<\/td>.*?<\/tr>/, ''), source.replace('Claude Opus 4.6', 'different'),
    source.replace('Spotting', 'Speed'), source.replace('8B</td><td>0', '8B</td><td>3'),
    source.replace('8B</td><td>0', '8B</td><td>0*'), source.replace('8B</td><td>0', '8B</td><td>101'),
  ]) assert.throws(() => originalOcrRows(changed), /OCRBench/);
});

function release() {
  const rows = (keys: string[]) => names(14).map((model, i) => ({
    model, displayName: model, average: i,
    scores: Object.fromEntries(keys.map(k => [k, keys === cn && k === 'Understanding' ? null : i])),
  }));
  const split = { key: 'private', sampleInfo: '422 hard samples (297 EN + 125 CN)', en: rows(en), cn: rows(cn).reverse() };
  const period = { meta: {
    id: '2026.12', isDefault: true,
    note: 'OCRBench v2.2 (2026.12 Release) — Evaluated with updated hard-sample GT & v2.2 metrics (Qwen3.8-27B LLM-as-a-Judge + Tectonic CDM).',
  }, splits: { private: split } };
  const data = { benchmarkVersion: 'OCRBench v2.2', scoreDecimals: 1, defaultPeriod: '2026.12', periodsOrder: ['2026.12'],
    defaultSplit: 'private', visibleSplits: ['private'], enColumns: [...en], cnColumns: [...cn], periods: { '2026.12': period } };
  return { data, split, period, script: () => '// export\r\nwindow.OCRBENCH_V22_DATA = ' + JSON.stringify(data) + ';\r\n' };
}
const parse = (script: string, resolve: (s: string) => string | undefined = s => s.toLowerCase()) =>
  ocr22Tables(script, '2026-12-24', resolve);

test('OCRBench v2.2 isolates the two private splits and distinguishes absent scores from zero', () => {
  const [english, chinese] = parse(release().script());
  assert.deepEqual([english.key, chinese.key], ['private-en-2026-12', 'private-cn-2026-12']);
  assert.equal(english.rows.length, 14);
  assert.equal(chinese.rows.length, 14);
  assert.equal(chinese.rows[13].model, english.rows[0].model);
  assert.deepEqual(chinese.rows[13].values, [0, 0, 0, 0, null, 0]);
  assert.deepEqual(english.rows[0].values, Array(9).fill(0));
});

test('OCRBench v2.2 accepts one data assignment only and checks model identities', () => {
  const s = release().script();
  for (const invalid of [s + 'alert(1)', s + s, 'var x = {};', s.replace('window.', 'globalThis.')])
    assert.throws(() => parse(invalid));
  assert.throws(() => parse(s, () => undefined), /identity/);
  assert.throws(() => parse(s, () => 'one'), /repeated/);
});

test('OCRBench v2.2 stops on protocol changes, unsupported settings or changed language coverage', () => {
  const changes: ((v: ReturnType<typeof release>) => void)[] = [
    v => { v.data.benchmarkVersion = 'OCRBench v2'; },
    v => { v.data.periodsOrder.push('2027.03'); },
    v => { v.period.meta.note = 'new grader'; },
    v => { v.split.sampleInfo = '440 samples'; },
    v => { v.data.visibleSplits.push('public'); },
    v => { Object.assign(v.period.splits, { public: v.split }); },
    v => { Object.assign(v.split.en[0], { setting: 'high' }); },
    v => { v.data.enColumns.reverse(); },
    v => { v.split.en.pop(); },
    v => { v.split.cn[2] = v.split.cn[0]; },
    v => { v.split.cn[0].model = v.split.cn[0].displayName = 'Unknown'; },
    v => { v.split.cn[0].scores.Understanding = 0; },
    v => { delete v.split.cn[0].scores.Understanding; },
    v => { v.split.en[0].scores.Spotting = null; },
    v => { v.split.en[0].scores.Recognition = 103; },
    v => { v.split.cn[0].average = -1; },
    v => { v.split.en[0].average = 42; },
  ];
  for (const change of changes) {
    const v = release();
    change(v);
    assert.throws(() => parse(v.script()), /OCRBench/);
  }
});
