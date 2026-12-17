import assert from 'node:assert/strict';
import test from 'node:test';
import { smallModelScores } from '../../leaderboards/aci-bench.ts';

function table(id: string, length: number, rows: Record<number, string[]>) {
  const body = Array.from({ length }, (_, i) => {
    const data = rows[i] ?? Array(6).fill('x');
    return '<tr><td>' + data.join('</td><td>') + '</td></tr>';
  }).join('');
  return '<table-wrap id="' + id + '"><table>' + body + '</table></table-wrap>';
}
const identity = '<record><identifier>oai:pubmedcentral.nih.gov:13267972</identifier><setSpec>pmc-open</setSpec>' +
  '<article-id pub-id-type="pmcid-ver">PMC13267972.1</article-id>' +
  '<article-id pub-id-type="doi">10.1038/s41591-025-04151-2</article-id>This file is available for text mining.';
const tasks = table('T2', 38, {
  0: ['a', 'b', 'Instances Evaluated', 'd', 'e', 'f'],
  14: ['Clinical Note Generation', 'ACI-Bench [ME31]', '120', 'd', 'e', 'f'],
});
const comparison = table('T4', 24, {
  0: ['a', 'b', 'c', 'Qwen-2.5-7B-instruct', 'Phi-3.5-mini-instruct', 'MedGemma-4b-it'],
  10: ['Clinical Note Generation', 'ACI-Bench', 'LLM Jury', '4.264', '4.055', '4.249'],
});
const xml = identity + tasks + comparison + '</record>';

test('ACI-Bench accepts only the reviewed manuscript, evaluation count and small-model scores', () => {
  const rows = smallModelScores(xml);
  assert.deepEqual(rows.map(r => r.score), [4.264, 4.055, 4.249]);
  assert(rows.every(r => r.metrics.eval === 120));
  for (const change of ['PMC13267972.1', '10.1038/s41591-025-04151-2', 'text mining', 'pmc-open']) {
    assert.throws(() => smallModelScores(xml.replace(change, 'other')), /article version/);
  }
  assert.throws(() => smallModelScores(xml.replace('120', '40')), /comparison/);
  assert.throws(() => smallModelScores(xml.replace('4.055', '5.055')), /comparison/);
  assert.throws(() => smallModelScores(xml.replace(comparison, '')), /T4/);
  assert.throws(() => smallModelScores(xml + comparison), /T4/);
});
