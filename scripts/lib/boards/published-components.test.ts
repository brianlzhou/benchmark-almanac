import assert from 'node:assert/strict';
import { test } from 'node:test';
import { popeRows } from '../../leaderboards/3d-pope.ts';
import { beyondValueRows } from '../../leaderboards/beyond-value-benchmarks.ts';

function table(rows: string[][]) {
  return '<table>' + rows.map(r => '<tr>' + r.map(c => '<td>' + c + '</td>').join('') + '</tr>').join('') + '</table>';
}

test('3D-POPE keeps split precision, recall, F1 and yes rate separate from accuracy', () => {
  const rows = [['3D-POPE', 'Model', 'Precision', 'Recall', 'F1 Score', 'Accuracy', 'Yes (%)']];
  for (const [i, split] of ['Random', 'Popular', 'Adversarial'].entries()) {
    rows.push([split, 'Random Baseline', '-', '-', '-', '-', '-']);
    for (const m of ['A', 'B', 'C', 'Ours zero-shot (Grounding)']) {
      rows.push([m, '21.5', '60', '31.66', String(41 + i), '50.12']);
    }
  }
  const html = table(rows).replace('<tr>', '<tr><!-- <td>Dataset</td> -->');
  const results = popeRows(html);
  assert.equal(results.length, 4);
  assert.equal(results[3].model, '3D-GRAND (zero-shot Grounding)');
  assert.equal(results[0].score, 42);
  assert.equal(results[0].metrics?.popular, 42);
  assert.equal(results[0].metrics?.randomPrecision, 21.5);
  assert.equal(results[0].metrics?.popularRecall, 60);
  assert.equal(results[0].metrics?.adversarialYes, 50.12);
  assert.equal(results[0].metrics?.meanF1, 31.66);
  assert.deepEqual(popeRows('<!--' + table(rows) + '-->' + html), results);
  assert.throws(() => popeRows(html + html));
  for (const [from, to] of [['Precision', 'Recall'], ['21.5', '101'], ['>B<', '>A<'], ['Adversarial', 'Random']]) {
    assert.throws(() => popeRows(html.replace(from, to)));
  }
});

test('Beyond Value joins by model and distinguishes rank stability from human alignment', () => {
  const names = ['Qwen3-32B', 'Qwen3-8B', 'Gemini-3-Flash-Preview', ...Array.from({ length: 9 }, (_, i) => 'Model ' + i)];
  const stable = [['Family', 'LLM', 'r stab , T = 0', 'ρ stab , T = 0', 'r stab , T = 0.7', 'ρ stab , T = 0.7']];
  const alignment = [['Family', 'LLM', 'ϕ T = 0', 'ρ T = 0', 'ϕ T = 0.7', 'ρ T = 0.7', 'Note']];
  names.forEach((model, i) => {
    stable.push(['Lab', model, '0.92', '0.94', '0.77', i === 2 ? '0.83' : '0.51']);
    alignment.push(['Lab', model, ...(i <= 2 ? ['-', '-'] : ['0.39', '-0.05']),
      ...(i < 2 ? ['-', '-'] : ['0.31', '0.24']), i <= 2 ? 'Degenerate' : 'OK']);
  });
  const figure = (caption: string, rows: string[][]) =>
    '<figure class="ltx_table"><figcaption>' + caption + '</figcaption>' + table(rows) + '</figure>';
  const html = figure('Table 1: Stability', [stable[0], ...stable.slice(1).reverse()]) +
    figure('Table 2: Human-LLM structural alignment', alignment);
  const results = beyondValueRows(html);
  assert.equal(results.length, 10);
  assert.equal(results[0].model, 'Gemini-3-Flash-Preview');
  assert.equal(results[0].metrics?.phiT0, undefined);
  assert.equal(results[0].metrics?.rsaT0, undefined);
  assert.equal(results[0].metrics?.stabilityT07, 0.77);
  assert.equal(results[0].metrics?.rankStabilityT07, 0.83);
  assert.equal(results[1].metrics?.rankStabilityT07, 0.51);
  assert.equal(results[1].metrics?.rsaT0, -0.05);
  assert.equal(results[1].metrics?.rsaT07, 0.24);
  assert.equal(results[1].score, 31);
  assert.throws(() => beyondValueRows(html + html));
  for (const [from, to] of [['0.83', '1.2'], ['Model 0', 'Model 1'], ['Model 0', 'Unknown'], ['LLM', 'Team'], ['Degenerate', 'OK']]) {
    assert.throws(() => beyondValueRows(html.replace(from, to)));
  }
});
