import assert from 'node:assert/strict';
import { test } from 'node:test';
import { litCovidRows } from '../../leaderboards/biocreative-vii-litcovid.ts';

const teams = ['Bioformer', 'CLaC', 'CUNI-NU', 'DonutNLP', 'DUT914', 'FSU2021', 'ITTC', 'KnowLab',
  'Opscidia', 'polyu_cbsnlp', 'robert-nlp', 'TCSR'];
const table = [
  'Multi-label classification for biomedical literature: an overview of the BioCreative',
  'VII LitCovid Track', 'Table 5. Systems and performance.', 'Team Run Micro F1   Macro F1   Instance F1',
  ...[...teams, 'unknown', 'constructor'].map(t => t + ' run 0.9000 0.8000 0.7000'),
  'Results and discussions', 'TCSR another table 0.1000 0.2000 0.3000',
].join('\n');

test('LitCovid reads the three F1 columns for all named submissions and stops at the section boundary', () => {
  const rows = litCovidRows(table);
  assert.deepEqual(rows.map(r => r.submitter), teams);
  assert.equal(rows[0].score, 0.9);
  assert.deepEqual(rows[0].metrics, { macroF1: 0.8, instanceF1: 0.7 });
  assert.deepEqual(rows[0].models, ['BioBERT', 'PubMedBERT', 'Bioformer']);
});

test('LitCovid rejects changed papers, headings, duplicates, truncated values and missing teams', () => {
  for (const [from, to] of [['BioCreative', 'Other'], ['Table 5.', 'Table 6.'], ['Results and discussions', ''],
    ['Macro F1', 'Accuracy'], ['CUNI-NU', 'FSU2021'], ['0.9000', '0.900'], ['polyu_cbsnlp', 'unlisted']]) {
    assert.throws(() => litCovidRows(table.replace(from, to)));
  }
  assert.throws(() => litCovidRows(table + table));
});
