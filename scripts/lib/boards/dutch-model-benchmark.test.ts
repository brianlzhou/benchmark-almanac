import { test } from 'node:test';
import assert from 'node:assert/strict';
import board, { dutchRows } from '../../leaderboards/dutch-model-benchmark.ts';

const labels = [
  'BERTje base', 'RobBERT v1 base', 'RobBERT v2 base', 'RobBERT 2022 base',
  'Tik-to-Tok base', 'Tik-to-Tok large', 'RobBERT 2023 base', 'RobBERT 2023 large',
  'mBERT cased base', 'XLM-R base', 'mDeBERTa v3 base', 'XLM-R large',
  'BERT base', 'RoBERTa base', 'DeBERTa v3 base', 'BERT large', 'RoBERTa large', 'DeBERTa v3 large',
];
const tasks = ['lassy-pos', 'sonar-ne', 'wicnl', 'dpr', 'copanl', 'sicknl-nli', 'dbrd', 'dalc', 'squadnl'];
function result(label: string, rer = 0) {
  const [name, ...suffix] = label.split(' ');
  return {
    name: name + '<sub>' + suffix.join('&nbsp;') + '</sub>',
    size: suffix.at(-1), lang: label.startsWith('mDeBERTa') ? 'multilingual' : 'english',
    model_id: name.includes('DeBERTa') ? 'microsoft/mdeberta-v3-base' : label,
    rer, tasks: Object.fromEntries(tasks.map(k => [k, { score: 0.8 + rer * 0.2, rer }])),
  };
}
const fixture = () => labels.map((s, i) => result(s, i === 0 ? 0 : i === 14 ? -2.039 : 0.1284));

test('DUMB keeps the paper names, two DeBERTa identities and signed percentages', () => {
  const rows = dutchRows([...fixture().reverse(), result('NewModel large', 0.2)]);
  assert.equal(rows.length, 19);
  assert.equal(rows.find(r => r.model === 'DeBERTaV3base')?.metrics?.saRer, -203.9);
  assert.equal(rows.find(r => r.model === 'mDeBERTaV3base')?.score, 12.8);
  assert.equal(rows.find(r => r.model === 'RobBERTV1')?.metrics?.wsd, 82.6);
  assert.equal(rows.find(r => r.model === 'BERTje')?.score, 0);
  assert.equal(rows.find(r => r.model === 'NewModel large')?.score, 20);
  assert.equal(Object.keys(board.parts!).length, 18);
  assert.ok(rows.every(r => Object.keys(r.metrics!).length === 18));
});

test('DUMB rejects missing models, duplicate identities and a changed reference language', () => {
  assert.throws(() => dutchRows(fixture().slice(1)), /incomplete/);
  assert.throws(() => dutchRows([...fixture().slice(1), result('NewModel base')]), /missing model/);
  assert.throws(() => dutchRows([...fixture(), fixture()[0]]), /duplicate/);
  const rows = fixture();
  rows[10].lang = 'english';
  assert.throws(() => dutchRows(rows), /identity/);
});

test('DUMB rejects missing tasks, swapped units and changed scoring rules', () => {
  for (const change of [
    (r: ReturnType<typeof result>) => { delete r.tasks.wicnl; },
    (r: ReturnType<typeof result>) => { r.tasks.wicnl.score = 75; },
    (r: ReturnType<typeof result>) => { r.tasks.dpr.rer = Number.NaN; },
    (r: ReturnType<typeof result>) => { r.tasks.dpr.rer = 0.3; },
    (r: ReturnType<typeof result>) => { r.rer = 0.2; },
  ]) {
    const rows = fixture();
    change(rows[3]);
    assert.throws(() => dutchRows(rows), /DUMB/);
  }
});
