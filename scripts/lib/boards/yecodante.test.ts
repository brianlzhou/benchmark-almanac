import { test } from 'node:test';
import assert from 'node:assert/strict';
import { measurePresentation, type MeasureTable } from '../../../src/lib/measure-tables.ts';
import { yecoTables } from './yecodante.ts';

// Synthetic aggregate tables, without any test questions.
const names = ['Gemini 4 Helium', 'Qwen 3.7 Plus', 'Grok 4.7', 'GLM-5.4', 'Qwen3.5-2B', 'Qwen3.5-0.8B',
  'Minerva-7B-instruct', 'Mario-1', 'DeepSeek V4 Flash'];
const categories = ['Concordanze', 'Congiuntivo e consecutio', 'Dialetti', 'Morfologia', 'Norma e uso',
  'Ortografia', 'Periodo ipotetico e modi indefiniti', 'Preposizioni, reggenze e ausiliari', 'Pronomi',
  'Punteggiatura', 'Registro e lessico', 'Sintassi'];
const row = (cells: string[]) => '| ' + cells.join(' | ') + ' |';
const fixture = (labels = names) => [
  '# YecoDante', '1.000: domande', 'zero-shot', 'teniamo il migliore dei due punteggi',
  'GLM-5.4 è valutato via API con ragionamento ridotto', 'Qwen 3.7 Plus (senza ragionamento)',
  "una chat nuova per ciascuno, un asterisco, Vietato l'uso per training",
  row(['', '%', 'A lettera', 'Verosimiglianza']),
  ...labels.map(n => row([n, '100', ...(n === 'Mario-1' ? ['0,0%', '100,0%'] : ['100,0%', '–'])])),
  '', row(['Categoria', ...labels.slice().reverse()]),
  ...categories.map(c => row([c, ...labels.map(() => '100,0%')])),
  '', row(['Modello', '1', '2', '3']),
  ...labels.map(n => row([n, '100,0%', '100,0%', '100,0%'])),
].join('\n');
const empty: MeasureTable[] = ['zero-shot', 'categories', 'difficulty'].map(key => ({
  key, title: 'Fixture', source: 'https://example.org/', retrieved: '2026-12-25', condition: 'Test', locator: 'Test',
  columns: [], rows: [],
}));
const day = '2026-12-26';

test('YecoDante keeps the required credit, true zero and missing method', () => {
  const data = yecoTables(fixture(), day, empty);
  assert.deepEqual(data.map(t => t.columns.length), [3, 12, 3]);
  for (const t of data) {
    assert.equal(t.source, 'https://yecoai.com/it/benchmarks/yecodante');
    assert.ok(t.title.includes('YecoDante*') && t.locator.startsWith('* ') && t.note?.endsWith('* ' + t.source));
    assert.ok(measurePresentation(t).suffixes.every(v => v === '%*'));
    assert.equal(t.rows.filter(r => r.model).length, 6);
  }
  assert.deepEqual(data[0].rows.find(r => r.label === 'Mario-1')?.values, [100, 0, 100]);
  assert.deepEqual(data[0].rows[0].values, [100, 100, null]);
  assert.equal(data[0].rows[0].model, 'gemini-helium');
  assert.equal(data[0].rows.at(-1)?.model, undefined);
});

test('a new unlisted participant must have all three tables and cannot displace an existing link', () => {
  const old = yecoTables(fixture(), day, empty);
  const incoming = fixture(['Extra', ...names.slice().reverse()]);
  const revised = yecoTables(incoming, day, old);
  for (const [i, t] of revised.entries()) {
    assert.deepEqual(t.rows.slice(0, -1), old[i].rows);
    assert.equal(t.rows.at(-1)?.label, 'Extra');
    assert.equal(t.rows.at(-1)?.model, undefined);
  }
  assert.throws(() => yecoTables(fixture(), day, revised), /review changed observation/);
  assert.throws(() => yecoTables(incoming.replace('| Extra | 100 |', '| Unknown | 100 |'), day, old), /participant mismatch/);
});

test('YecoDante rejects changed terms, identities, historical values and inconsistent percentages', () => {
  const input = fixture(), old = yecoTables(input, day, empty);
  for (const [before, after] of [
    ['un asterisco', ''], ['ragionamento ridotto', ''], ['A lettera', 'Other'], ['100 | 100,0%', '100 | 99,9%'],
    ['Concordanze', 'Missing'], ['100,0%', '100,1%'], ['100,0%', '100.0%'], ['100,0% | –', '100,0% | 0,0%'],
    ['| 1 | 2 | 3 |', '| 1 | 2 | 4 |'], ['Concordanze | 100,0%', 'Concordanze | 0,0%'],
    ['| Mario-1 | 100 |', '| Grok 4.7 | 100 |'],
  ]) {
    const changed = input.replace(before, after);
    assert.notEqual(input, changed);
    assert.throws(() => yecoTables(changed, day, old), /YecoDante/, before);
  }
  assert.throws(() => yecoTables(fixture(names.slice(1)), day, old), /lost a participant/);
});
