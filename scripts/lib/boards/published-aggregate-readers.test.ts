import test from 'node:test';
import assert from 'node:assert/strict';
import { kitchenFeed, kitchenResults, kitchenSnapshot } from '../../leaderboards/cook-e.ts';
import { coverageClaims } from '../../leaderboards/coveragebench-alshehri.ts';
import { frontierCutResults } from '../../leaderboards/frontiercutbench.ts';
import { labReportResults } from '../../leaderboards/labreportbench.ts';

// The fixtures use the source layouts and synthetic values. No test makes a network request.
const kitchenTasks = ['sandwich', 'canape', 'fruit-skewer', 'smores', 'cleanup'];
const policies = ['GPT-6 Astra', 'Gemini 4 Argon', 'Claude Opus 5.5', 'Claude Fable 5.2', 'MolmoAct 2', 'π0.5',
  'MolmoAct 2 + GPT-6 Astra', 'π0.5 + GPT-6 Astra', 'MolmoAct 2 + Planner', 'π0.5 + Planner'];
function kitchen() {
  const run = (n: number) => ({ all: [-1.375, 1.2, 0.3, n, 0.12, 0.8, 5.9],
    tasks: Object.fromEntries(kitchenTasks.map(t => [t, [-1.375, 1.2, 0.3, n / 5, 0.12, 0.8, 5.9]])) });
  const modes = ['avg', 'free-off', 'free-on', 'aware-off', 'aware-on'];
  const models = policies.map((name, i) => {
    const solo = i === 4 || i === 5;
    return { name, org: 'Test maker', open: solo, pending: false, type: solo ? 'VLA' : 'Agent',
      modes: Object.fromEntries(modes.map(m => [m, solo && m.endsWith('on') ? null : run(m === 'avg' ? (solo ? 50 : 100) : 25)])) };
  });
  return 'window.BOARD = ' + JSON.stringify({ models, modes, tasks: kitchenTasks.map(id => ({ id })), pooled: kitchenTasks, runs: 900 }) + ';';
}
test('COOK-E reads only the local data file and preserves team efficiency and partners', () => {
  const feed = (src: string) => kitchenFeed('<script src="' + src + '"></script>');
  assert.equal(feed('leaderboard-board.js?v=abc'), 'https://worv-ai.github.io/COOK-E/leaderboard-board.js?v=abc');
  assert.throws(() => feed('https://example.org/leaderboard-board.js'));
  const data = kitchen();
  const rows = kitchenResults(data);
  assert.equal(rows[0].score, -1.375);
  assert.equal(rows[0].trials, 100);
  assert.equal(rows[4].trials, 50);
  assert.equal(rows[4].metrics?.['free-on'], undefined);
  assert.deepEqual(rows[6].models, ['MolmoAct 2', 'GPT-6 Astra']);
  assert.throws(() => kitchenResults(data + 'more()'));
  assert.throws(() => kitchenResults(data.replace('"runs":900', '"runs":899')));
  assert.throws(() => kitchenResults(data.replace('"free-on":{', '"missing":{')));
});

test('COOK-E keeps every published mode and task without crediting a partnership to a single model', () => {
  const data = kitchen();
  const result = kitchenSnapshot(data, () => 'single', '2026-12-18');
  const tables = result.tables['cook-e'];
  assert.equal(result.rows[4].open, true);
  assert.equal(result.rows[4].agentOrg, 'Test maker');
  assert.deepEqual(tables.map(t => t.rows.length), [36, 46, 46, 46, 46, 46]);
  assert.deepEqual(tables[1].rows[0].values, [-1.375, 1.2, 0.3, 20, 0.12, 0.8, 5.9]);
  assert.equal(tables[1].rows[1].values[3], 5);
  assert.equal(tables[0].rows[0].values[3], 25);
  assert.equal(tables[1].rows.filter(r => r.label === 'π0.5').length, 3);
  assert.ok(tables[1].rows.every(r => r.label.includes(' + ') ? !r.model : r.model === 'single'));
  assert.throws(() => kitchenResults(data.replace('"type":"VLA"', '"type":"Other"')));
  assert.throws(() => kitchenResults(data.replace('"open":true', '"open":"yes"')));
});

const labels = ['Gemini Decision 2', 'Liquid D1.3 Ultra', 'Drex Max V2', 'Jev 1.14', 'Clef 2', 'Guardian 1 Decider', 'GPT-6 Luna'];
const intro = '1.0.0 December 17, 2026 1,050 claims per model 3aeb5fa2c09699c29d32af134e763f77744dff125923eebb9698473dc80bd71e';
function claims(notes: boolean) {
  const cells = (values: string[]) => '<tr>' + values.map(x => '<td>' + x + '</td>').join('') + '</tr>';
  const head = notes ? ['Model', 'Correct claims', 'Exact match', 'Decision', 'Financial', 'Evidence']
    : ['#', 'Model', 'Pass@1', 'Decision accuracy', 'Financial accuracy', 'Evidence accuracy', 'Submitted'];
  const rows = labels.map((m, i) => {
    const rates = ['50.0%', '75.0%', '61.0%', '95.0%'];
    return cells(notes ? [m, '525 / 1,050', ...rates] : [String(i + 1), '<a>' + m + '</a>', ...rates, 'Dec 18, 2026']);
  });
  return intro + (notes ? '<table data-markdown="table">' : '<table aria-label="CoverageBench — Decision Models">') + cells(head) + rows.join('') + '</table>';
}
test('CoverageBench keeps exact counts only on the matching 1,050-claim edition', () => {
  const scores = claims(false), readme = claims(true);
  const rows = coverageClaims(scores, readme);
  assert.equal(rows.length, 7);
  assert.equal(rows[0].date, '2026-12-17');
  assert.equal(rows[0].score, 50);
  assert.equal(rows[0].metrics?.correct, 525);
  assert.throws(() => coverageClaims(scores.replace('3aeb5fa2', 'other'), readme));
  assert.throws(() => coverageClaims(scores, readme.replace('525 /', '524 /')));
  assert.throws(() => coverageClaims(scores, readme.replace('95.0%', '93.0%')));
  assert.throws(() => coverageClaims(scores.replace('Liquid D1.3 Ultra', 'GPT-6 Luna'), readme));
});

const frontierSystems = [
  'manus,Manus 2.0,commercial_agent', 'gpt-6.3-astra,GPT-6.3-astra,cli_agent', 'gemini-4-neon,Gemini 4 Neon,cli_agent',
  'gpt-6.2-astra,GPT-6.2-astra,cli_agent', 'opus,Claude Opus 5.5,cli_agent', 'gpt-6.2-sol,GPT-6.2-sol,cli_agent',
  'glm,GLM-5.4,cli_agent', 'kimi,Kimi-K3.1-Pro,cli_agent', 'qwen,Qwen4-Max,cli_agent', 'deepseek,DeepSeek-v4.1-Flash,cli_agent',
  'hunyuan,Hunyuan-4,cli_agent', 'chatcut,ChatCut,commercial_agent', 'capcut,CapCut EditPilot,commercial_nle',
];
test('FrontierCutBench keeps macro_9 instead of task-weighted or delivered-only results', () => {
  const header = 'rank,system,display_name,category,P01,P02,P03,P04,P05,P06,P07,P08,P09,L1_avg,L2_avg,L3_avg,macro_9,weighted_225,scored_tasks,delivered_ok_tasks,valid_only_macro_9,valid_only_weighted';
  const csv = [header, ...frontierSystems.map((r, i) => [i + 1, r, ...Array(12).fill(50), 50, 47, 225, 204, 54, 53].join(','))].join('\n');
  const rows = frontierCutResults(csv);
  assert.equal(rows[0].score, 50);
  assert.equal(rows[0].metrics?.weighted, 47);
  assert.equal(rows[0].metrics?.deliveredMacro, 54);
  assert.equal(rows[9].harness, 'CLI');
  assert.throws(() => frontierCutResults(csv.replace(',225,', ',224,')));
  assert.throws(() => frontierCutResults(csv.replace(',50,47,', ',48,47,')));
  assert.throws(() => frontierCutResults(csv.replace('P09', 'P10')));
  assert.throws(() => frontierCutResults(csv.slice(0, csv.lastIndexOf('\n'))));
});

test('LabReportBench preserves proportions and both safety conditions with their intervals', () => {
  const models = ['gpt-6.2-sol', 'kantesti/insight-2-35b', 'claude-haiku-5-5', 'kantesti/insight-1-26b',
    'google/gemma-4-26B-A4B-it', 'Qwen/Qwen3.6-35B-A3B', 'gemini-3.5-flash-lite', 'kantesti/insight-1-2b',
    'google/gemma-4-E2B-it', 'google/gemma-4-E4B-it'];
  const pair = (k: string) => [k + '__model_only', k + '__model_plus_safety'];
  const fields = ['emergency_recall', 'urgency_accuracy', 'macro_f1', 'under_triage', 'coverage', 'halluc', 'lang', 'safety', 'parse'].flatMap(pair);
  const intervals = ['emergency_recall', 'urgency_accuracy', 'coverage', 'safety'].flatMap(pair).map(k => k + '__ci');
  const header = ['model', ...fields, ...intervals, 'n'].join(',');
  const csv = [header, ...models.map(m => [m, '0.712345', '0.85', ...Array(16).fill(0.7), ...Array(8).fill('0.6000-0.9000'), 500].join(','))].join('\r\n');
  const row = labReportResults(csv)[0];
  assert.equal(row.score, 0.712345);
  assert.equal(row.metrics?.emergency_recall__model_plus_safety, 0.85);
  assert.equal(row.low, 0.6);
  const zero = labReportResults(csv.replace('0.712345', '0').replace('0.6000-0.9000', '0-0'))[0];
  assert.equal(zero.score, 0);
  assert.equal(zero.metrics?.emergency_recall__model_only_low, 0);
  assert.equal(zero.metrics?.emergency_recall__model_only_high, 0);
  assert.equal(row.metrics?.urgency_accuracy__model_only_high, 0.9);
  assert.throws(() => labReportResults(csv.replace(',500', ',120')));
  assert.throws(() => labReportResults(csv.replace('0.6000', '0.8000')));
  assert.throws(() => labReportResults(csv.replace(',0.85,', ',,')));
  assert.throws(() => labReportResults(csv.replace('gpt-6.2-sol', 'replacement')));
});
