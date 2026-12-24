import test from 'node:test';
import { strict as assert } from 'node:assert';
import { apprenticeAssets, apprenticeRows } from './leaderboards/apprenticebench.ts';

const ui = 'import{q as w}from"./changelog-Test.js";let [s,t]=(0,r.useState)(`cua`),i=X[s],o=w[s];{dateTime:w.asOf}';
const runs = Array.from({ length: 38 }, (_, i) =>
  '{modelId:`id-' + i + '`,model:`Model ' + i + '`,harness:`Claude Code`,effort:`max`,passed:' + (90-i) +
  ',n:100,cost:.9834,costLowerBound:!0,tokens:32629e3}');
const data = 'var previous={asOf:`2026-11-16`,cua:[{modelId:`wrong`}],api:[]};' +
  'var v={asOf:`2026-11-16`,cua:[' + runs.join(',') + '],api:[{modelId:`api`}]};' +
  'var changes=[{changed:{cua:[`id-2`]}}];export{v as q,previous as p,changes as c}';
const html = '<link rel="modulepreload" href="/assets/ResultsSection-Test.js"/>' +
  '<link rel="modulepreload" href="/assets/changelog-Test.js"/>' +
  '<button role="tab" aria-selected="true">CUA</button> Every run below completed all 100 tasks. ' +
  'Last updated <time dateTime="2026-11-16">November 16</time> Top 15 in cumulative success rate' +
  '<table><tr><th>Rank</th><th>Model</th><th>Harness</th><th>Reasoning effort</th><th>Cumulative success rate</th><th>Cost per task</th></tr>' +
  runs.slice(0,15).map((_,i) => '<tr><td>' + (i+1) + '</td><td>Model ' + i + '<sup>*</sup><sup>†</sup></td>' +
    '<td>Claude Code</td><td>max</td><td>' + (90-i) + '%</td><td>$0.98<sup>†</sup></td></tr>').join('') + '</table>';

test('ApprenticeBench follows the CUA tab import past other snapshots and reads beyond the preview', () => {
  assert.deepEqual(apprenticeAssets(html), { results: '/assets/ResultsSection-Test.js', changes: '/assets/changelog-Test.js' });
  const rows = apprenticeRows(html,ui,data);
  assert.equal(rows.length,38);
  assert.deepEqual(rows[37], { model: 'Model 37', setting: 'max', harness: 'Claude Code', score: 53,
    cost: 0.9834, preserveSourceNumbers: true, preserveCostPrecision: true, metrics: { totalTokens: 32629000, costLowerBoundUsd: 0.9834 } });
});

test('ApprenticeBench rejects ambiguous modules, a different UI selection and stale data', () => {
  assert.throws(() => apprenticeAssets(html + html));
  assert.throws(() => apprenticeAssets(html.replace('/assets/changelog-', 'https://example.com/assets/changelog-')));
  for (const changed of [ui.replace('Test.js','Other.js'), ui.replace('`cua`','`api`'), ui.replace('q as w','p as w')])
    assert.throws(() => apprenticeRows(html,changed,data));
  for (const changed of [html.replace('11-16','11-17'), html.replace('90%','89%'), html.replace('$0.98','$1.01')])
    assert.throws(() => apprenticeRows(changed,ui,data));
});

test('ApprenticeBench rejects missing or corrupt runs beyond the displayed 15', () => {
  for (const change of ['',runs[36],runs[37].replace('n:100','n:99'),runs[37].replace('passed:53','passed:101'),
    runs[37].replace('32629e3','0'),runs[37].replace('.9834','getCost()'),runs[37].replace('`max`','``')]) {
    const corrupted = change ? data.replace(runs[37], change) : data.replace(',' + runs[37], '');
    assert.throws(() => apprenticeRows(html,ui,corrupted));
  }
});

test('ApprenticeBench preserves list prices and marks only published lower bounds', () => {
  const [first, second] = apprenticeRows(html, ui, data.replace('costLowerBound:!0', 'costLowerBound:!1'));
  assert.equal(first.cost, second.cost);
  assert.equal(first.metrics?.costLowerBoundUsd, undefined);
  assert.equal(second.metrics?.costLowerBoundUsd, second.cost);
  assert.throws(() => apprenticeRows(html, ui, data.replace('costLowerBound:!0', 'costLowerBound:1')));
});
