import { test } from 'node:test';
import assert from 'node:assert/strict';
import { specterLate } from './specter-late.ts';

const sets = [
  'Abstractive descriptions', 'BELB', 'Citations', 'Citations (_out)', 'Long-query paper',
  'Long-query quote', 'Paper', 'Patent citations', 'Patent citations (_out)', 'PatentMatch',
  'QASPER', 'Quote', 'Quote, long context', 'S2AND', 'Search',
  'Search (_out)', 'Statement', 'BioASQ Synergy papers', 'BioASQ Synergy snippets', 'BioASQ answers',
  'CURE', 'HealthVer', 'MDCR', 'MeSH', 'MeSH (_out)',
  'MIR', 'ADHTEB (4 cohorts)', 'LitSearch', 'LR-Bench PC', 'LR-Bench RC',
  'NFCorpus', 'RELISH', 'SciDocs', 'TREC BioGen', 'TREC-COVID',
  'Effect → full', 'Effect → substance', 'Problem → full', 'Problem → solution', 'Retrieval (in)',
  'Retrieval (mixed)', 'Retrieval (out)', 'Title → full', 'Assignee patent match', 'Paper → citing patent',
  'Paper co-citation', 'Patent → cited patent', 'Patent co-citation', 'Patent → cited paper', 'Paper → disclosing patent',
  "Paper → author's patent", "Patent → inventor's paper", 'Same initial assignee', 'Same inventor',
];
const names = ['pplx-embed-v2-late-0.6B', 'pplx-embed-v1-late-0.6B', 'LateOn', 'SPECTER3-late', 'late-24L', 'late-v1'];
const row = (cells: string[]) => '<tr>' + cells.map(c => '<td>' + c + '</td>').join('') + '</tr>';
const html = '<section id="late"><table>' +
  row(['Model', 'Size', 'All (54)', 'Trained (17)', 'Held-out (9)', 'Test-only (28)', 'MRR all']) +
  row(['Late interaction']) +
  names.map(n => row([n, n === 'LateOn' ? '149M' : '0.6B', '.824 +.054', '.719', '.920', '.701', '.731 −.025'])).join('') +
  row(['SPECTER3 (final, single vector)']) + '</table><table>' +
  row(['Set', 'pplx-late', 'pplx-v1-late', ...names.slice(2), 'Other']) +
  sets.map(s => row([s, '.824', '.824', '.824', '.824 +.002', '.824 −.005', '.824', '.123'])).join('') +
  '</table></section>';
const read = (value: string) => specterLate(value, 'https://example.org/', '2026-12-18',
  name => name === 'SPECTER3-late' ? 'specter3-late' : undefined);

test('SPECTER-Bench C8 keeps six systems, published fractions and all 54 test sets', () => {
  const [main, details] = read(html);
  assert.equal(main.rows.length, 6);
  assert.equal(main.rows[3].model, 'specter3-late');
  assert.equal(main.rows[2].setting, '149M parameters');
  assert.deepEqual(main.rows[3].values, [.824, .719, .920, .701, .731]);
  assert.equal(details.columns.length, 54);
  assert.deepEqual(details.rows[4].values, Array(54).fill(.824));
});

test('SPECTER-Bench C8 refuses missing sections, moved baselines, scale and score changes', () => {
  for (const damaged of ['', html + html, html.replace('All (54)', 'All (50)'), html.replace('BELB', 'Other'),
    html.replace('pplx-v1-late', 'new-column'), html.replace('0.6B</td>', '2B</td>'),
    html.replace('SPECTER3 (final, single vector)', 'Late interaction'),
    html.replace('.824 +.054', '.894 +.054'), html.replace('.824 +.054', '82.4'),
    html.replace('.824 +.054', '.824 and .054'), html.replace('.824 +.002', '1.200 +.002')]) {
    assert.notEqual(damaged, html);
    assert.throws(() => read(damaged), /SPECTER-Bench C8/);
  }
});
