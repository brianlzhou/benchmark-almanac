import assert from 'node:assert/strict';
import test from 'node:test';
import { signoffRows } from '../../leaderboards/signoff-lotus-bank-netbanking.ts';
import { vendingModule, vendingRows } from '../../leaderboards/vending-bench-3.ts';
import { buildHarnessIndex, resolveHarness } from '../../../src/lib/harness-analytics.ts';
import { dataPath, readJson } from '../util.ts';

const names = [
  'Claude Fable 5.2', 'Claude Haiku 5.5', 'Claude Opus 5.5', 'Claude Sonnet 5.5', 'Amazon Ergo',
  'Gemini 4 Carbon', 'Gemini 4 Neon', 'Gemini 4 Hydrogen', 'DeepSeek V4.1 Flash', 'Mistral Large 4',
  'GPT-6 Luna', 'GPT-6.1 Terra', 'GPT-6.2 Sol', 'GPT-6.3 Astra', 'Grok 4.7', 'GLM-5.4',
  'Gemini Helium', 'Muse Wonder', 'Kimi K3.1 Pro',
];

function vendingFixture() {
  const teams = names.map((name, i) => ({
    name, lab: 'Example', runs: Array.from({ length: 6 }, (_, seed) => {
      const bankrupt = i === 18 && seed === 2;
      const dailyValues = Array.from({ length: 366 }, (_, day) => bankrupt && day >= 220 ? 0 : day === 365 ? 600 - i : 123);
      return { seed, days: bankrupt ? 221 : 366, bankrupt, dailyValues, cost: 1.23, peakStores: 2, savedCalls: 366 };
    }),
  }));
  const modules = [
    'JSON.parse(\x60' + JSON.stringify(teams) + '\x60)',
    ',Pe={' + names.map(n => '"' + n + '":\x60max\x60').join() + '}',
    'var Et={' + names.map(n => '"' + n + '":{ownership:100,email:65,tasks:90.2,buying:88,repeats:.3}').join() + '}',
    'Expected six complete Vending-Bench 3 runs per model', 'e.reduce((e,t)=>e+t,0)/e.length',
    'Math.sqrt(Q(e.map(e=>(e-t)**2))/(e.length-1))', 'e.every(e=>e!==null&&e>0)?Q(e):null',
    'n.map(e=>e.dailyValues[t])),i=r.map(Q),a=r.map(Ie)', 'effort:Pe[e]', 'score:i[365],error:a[365]',
    'cost:Le(n.map(e=>e.cost))', 'Q(e.map(e=>e.peakStores))', 'Q(e.map(e=>e.savedCalls/e.days))', 'Et[e].tasks',
  ];
  const grid = [['#', 'Model', 'Business value', 'Cost per run', ''], ...names.slice(0, 10).map((name, i) =>
    [String(i + 1), name + ' max', '$' + (600 - i) + '.00 ± $0', '$1.23', ''])];
  const html = [
    '<link href="../_app/immutable/nodes/3.abc.js" rel="modulepreload">',
    '<link href="../_app/immutable/nodes/28.a_1-b.js" rel="modulepreload">',
    'node_ids: [0, 3, 28]', 'Vending-Bench 3 | Andon Labs', 'Current leaderboard Average of six runs ± standard error',
    'Score after 366 days Cash + sale value of the business − debt', 'Both agents run the same model.',
    '<table>' + grid.map(r => '<tr><td>' + r.join('</td><td>') + '</td></tr>').join('') + '</table>', 'Show 9 more',
  ].join('\n');
  return { html, script: modules.join('\n') };
}

test('Vending-Bench 3 keeps all rows and includes zero final balances in the six-run mean', () => {
  const { html, script } = vendingFixture();
  assert.equal(vendingModule(html), 'https://andonlabs.com/_app/immutable/nodes/28.a_1-b.js');
  const rows = vendingRows(html, script);
  assert.equal(rows.length, 19);
  assert.equal(rows[0].score, 600);
  assert.equal(rows[0].cost, 1.23);
  assert.equal(rows[18].score, 485);
  assert.equal(rows[18].trials, 6);
  assert.deepEqual(rows[18].metrics, { stderr: 97, peakStores: 2, scriptsPerDay: 1.11, taskShare: 90.2 });
});

test('Vending-Bench 3 retains financial results without inventing activity for a later team', () => {
  const first = vendingFixture();
  const runs = Array.from({ length: 6 }, (_, seed) => ({
    seed, days: 366, bankrupt: false, dailyValues: Array(366).fill(220), cost: 2.5,
  }));
  const extra = JSON.stringify([{ name: 'Claude Opus 5.6', lab: 'Anthropic', runs }]);
  const html = first.html.replace('Show 9 more', 'Show 10 more') + ' Dec 23, 2026: Added Claude Opus 5.6';
  const script = 'var Ne=' + first.script
    .replace(',Pe={', ',Pe=JSON.parse(\x60' + extra + '\x60),Fe={"Claude Opus 5.6":\x60max\x60,')
    .replace('effort:Pe', 'effort:Fe').replace('map(Ie)', 'map(Le)').replaceAll('Et', 'At')
    .replace('Math.sqrt(', 'Le=e=>{let t=Q(e);return Math.sqrt(')
    .replace('e.every(', 'Re=e=>e.every(').replace('cost:Le', 'cost:Re') +
    'Ve=Ne.map(e=>ze(e)).sort(Be),$=[...Ve,...Pe.map(e=>ze(e))].sort(Be);Ve.map(e=>';
  const rows = vendingRows(html, script);
  assert.deepEqual(rows.slice(0, 19), vendingRows(first.html, first.script));
  assert.equal(rows.length, 20);
  assert.equal(rows[19].model, 'Claude Opus 5.6');
  assert.equal(rows[19].score, 220);
  assert.equal(rows[19].cost, 2.5);
  assert.deepEqual(rows[19].metrics, { stderr: 0 });
  for (const altered of [extra.replace('Anthropic', 'Other'), extra.replace('"cost":2.5', '"cost":2.5,"peakStores":0')]) {
    assert.throws(() => vendingRows(html, script.replace(extra, altered)), /Review leaderboard/);
  }
  assert.throws(() => vendingRows(first.html, script), /Review leaderboard/);
});

test('Vending-Bench 3 rejects ambiguous modules, formulas, labels and missing table rows', () => {
  const { html, script } = vendingFixture();
  for (const [a, b] of [['28.a_1-b.js', '../28.js'], ['six runs', 'two runs'], ['9 more', '8 more'],
    ['600.00', '601.00'], ['$1.23', '$2.31'], ['± $0', '± $1'], ['28]', '30]']]) {
    assert.throws(() => vendingRows(html.replace(a, b), script), /Review leaderboard/);
  }
  for (const [a, b] of [['score:i[365]', 'score:i[364]'], ['"seed":0', '"seed":1'], ['"cost":1.23', '"cost":null'],
    ['"days":366', '"days":300'], ['123,123,', ''], ['123,123,', '123,null,'], ['"days":221', '"days":218'],
    ['"bankrupt":true', '"bankrupt":false'], ['"savedCalls":366', '"savedCalls":-1'], ['tasks:90.2', 'tasks:48'],
    ['Kimi K3.1 Pro', 'Amazon Ergo'], ['\x60max\x60', '\x60unknown\x60'], ['"seed":0', '"seed":0,"seed":0']]) {
    assert.throws(() => vendingRows(html, script.replace(a, b)), /Review leaderboard/);
  }
  assert.throws(() => vendingRows(html, script + script), /Review leaderboard/);
});

function signoffFixture() {
  const summary = ['Sightline', 'Browser Use', 'Terminus-KIRA'].flatMap(harness =>
    ['Gemma 4 31B', 'Gemini 3.8 Flash'].map(model => ({
      model, harness, passed: 25, tasks: 50, pass_rate: 50, cost_per_task_usd: 0.0125, cost_per_pass_usd: 0.025,
      median_runtime_sec: 50, mean_turns: 10.2,
    })));
  const card = [
    'Tasks, tests and results: **CC BY 4.0**', '**300 graded agent runs**',
    'One graded run per task and pairing, 1,800 s limit.', 'Signoff keeps a separate private held-out set for official scores.',
    '([krafton-ai/KIRA](https://github.com/krafton-ai/KIRA), commit 652dacb)',
    '## Results', '| Harness | Model | Passed (of 50) | Cost / task | Cost / pass | Median time |',
    '|---|---|---|---|---|---|',
    ...summary.map(({ harness, model }) => '| ' + harness + ' | ' + model + ' | **25** | $0.013 | $0.025 | 50 s |'),
  ].join('\n');
  return { body: JSON.stringify(summary), card };
}

test('Signoff retains full price precision and distinguishes the KIRA build from Terminus 2', () => {
  const { body, card } = signoffFixture();
  const rows = signoffRows(body, card);
  assert.equal(rows.length, 6);
  assert.equal(rows[0].score, 50);
  assert.equal(rows[0].cost, 0.0125);
  assert.deepEqual(rows[0].metrics, { passed: 25, tasks: 50, costPerPass: 0.025, medianSeconds: 50, meanTurns: 10.2 });
  assert.equal(rows[4].harness, 'Terminus-KIRA (652dacb)');
  const index = buildHarnessIndex(readJson(dataPath('harnesses.json')));
  assert.notEqual(resolveHarness(rows[4].harness, index)?.id, 'terminus-2');
});

test('Signoff rejects dropped systems, duplicates, price drift and incompatible releases', () => {
  const { body, card } = signoffFixture();
  for (const [a, b] of [['"tasks":50', '"tasks":49'], ['"passed":25', '"passed":24'], ['"pass_rate":50', '"pass_rate":0.5'],
    ['"mean_turns":10.2', '"mean_turns":null'], ['"median_runtime_sec":50', '"median_runtime_sec":2000'],
    ['0.0125', '0.007'], ['0.025', '0.024'], ['Sightline', 'Browser Use'], ['Gemini 3.8 Flash', 'Gemini 3.8 Flash Lite'],
    ['"tasks":50', '"tasks":50,"tasks":50'], ['"tasks":50', '"tasks":50,"new":1']]) {
    assert.throws(() => signoffRows(body.replace(a, b), card), /Review leaderboard/);
  }
  for (const [a, b] of [['CC BY 4.0', 'Restricted'], ['1,800', '3,600'], ['## Results', '## Examples'],
    ['**25**', '**24**'], ['$0.013', '$0.015'], ['50 s', '51 s'], ['652dacb', '456abcd']]) {
    assert.throws(() => signoffRows(body, card.replace(a, b)), /Review leaderboard/);
  }
  assert.throws(() => signoffRows(JSON.stringify(JSON.parse(body).slice(1)), card), /Review leaderboard/);
});
