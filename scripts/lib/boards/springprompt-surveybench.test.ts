// Four aggregate records from Spring Prompt (springprompt.com), release 2026-12-26-4110ddf6f7d6.
// https://springprompt.com/data · https://springprompt.com/data/surveybench/results.json · https://creativecommons.org/licenses/by/4.0/
// The fixture shortens markup and groups metrics. It contains no survey tasks or model outputs.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { surveyRows } from '../../leaderboards/springprompt-surveybench.ts';

const fields = [
  ["rating", "analysis rating", "rating", "higher"],
  ["research_score", "research score", "points of 100", "higher"],
  ["sound_rate", "sound research", "% of tasks", "higher"],
  ["plan_score", "survey plan score", "points of 100", "higher"],
  ["analysis_score", "analysis score", "points of 100", "higher"],
  ["numeric_accuracy", "numbers right", "% of answers", "higher"],
  ["traps_handled", "traps handled", "% of traps", "higher"],
  ["win_rate", "head-to-head win rate", "% of comparisons", "higher"],
  ["cost_per_task", "cost per task", "US dollars", "lower"],
  ["seconds_per_task", "time per task", "seconds", "lower"],
  ["tokens_per_task", "output tokens per task", "tokens", "lower"],
  ["fail.plan.questions", "leading or double-barrelled questions", "% of tasks", "lower"],
  ["fail.plan.structure", "survey structure", "% of tasks", "lower"],
  ["fail.plan.objectives", "objectives unanswerable", "% of tasks", "lower"],
  ["fail.plan.hypothesis", "stakeholder's view presumed", "% of tasks", "lower"],
  ["fail.plan.precision", "precision ignored", "% of tasks", "lower"],
  ["fail.analysis.numbers", "wrong numbers", "% of tasks", "lower"],
  ["fail.analysis.traps", "traps missed", "% of tasks", "lower"],
  ["fail.analysis.unsupported", "unsupported findings", "% of tasks", "lower"],
  ["fail.analysis.recommendation", "wrong recommendation", "% of tasks", "lower"],
  ["fail.analysis.wrong_step", "mistaken next steps", "% of tasks", "lower"],
];
const header = ["#", "Model", "Analysis rating · 95% range rating, higher is better", "Research score points of 100", "Sound research % of tasks", "Traps handled % of traps", "Cost per task US dollars", "Cost per sound task US dollars"];
const examples: [string, string, string, string, number, number, (number | null)[], string[]][] = [
  ["anthropic-claude-fable-5-2", "Claude Fable 5.2", "Anthropic", "2026-11-10", 1595.9, 1850.8,
    [1696.5, 97.64, 44.44, 96.91, 97.95, 100.0, 98.55, 87.5, 1.51051, 337.1, 33902.0, 22.22, 11.11, 0.0, 0.0, 0.0, 0.0, 11.11, 11.11, 0.0, 0.0],
    ["1,697 1,596–1,851", "97.6", "44.4% 4 of 9", "98.6%", "$1.51", "$3.40"]],
  ["minimax-minimax-m3-1-flash", "MiniMax M3.1 Flash", "MiniMax", "2026-10-19", 329.0, 584.8,
    [484.3, 16.37, 0.0, 36.12, 7.9, 100.0, 75.0, 15.69, null, null, null, 77.78, 77.78, 66.67, 55.56, 66.67, 88.89, 100.0, 100.0, 100.0, 100.0],
    ["484 329–585", "16.4", "0.0% 0 of 9", "75.0%", "–", "–"]],
  ["minimax-minimax-m3-1-flash", "MiniMax M3.1 Flash", "MiniMax", "2026-11-04", 273.2, 619.0,
    [481.3, 28.28, 0.0, 62.5, 13.61, 90.91, 66.67, 22.39, 0.01977, 351.8, 63237.0, 44.44, 44.44, 44.44, 33.33, 44.44, 100.0, 88.89, 88.89, 88.89, 77.78],
    ["481 273–619", "28.3", "0.0% 0 of 9", "66.7%", "$0.0198", "–"]],
  ["minimax-minimax-m4", "MiniMax M4", "MiniMax", "2026-12-05", -155.0, 45.9,
    [-50.5, 12.08, 0.0, 40.28, 0.0, null, null, 0.0, null, null, null, 55.56, 66.67, 77.78, 55.56, 66.67, 100.0, 100.0, 100.0, 100.0, 100.0],
    ["-51 -155–46", "12.1", "0.0% 0 of 9", "–", "–", "–"]],
];
function fixture() {
  const html = '<table class="board"><tr><th>' + header.join('</th><th>') + '</th></tr>' +
    examples.map(([slug, name, , , , , , cells], i) => '<tr><td>' + i + '</td><td><a href="/models/' +
      slug + '">' + name + '</a></td><td>' + cells.join('</td><td>') + '</td></tr>').join('') + '</table>';
  const results = examples.flatMap(([model, name, developer, observed_on, low, high, values]) => fields.flatMap(([metric, label, unit, direction], i) =>
    values[i] === null ? [] : [{ model, model_name: name, developer, configuration: name, observed_on, benchmark: 'surveybench',
      metric, metric_name: 'SurveyBench: ' + label, unit, direction, value: values[i],
      ci_low: i ? null : low, ci_high: i ? null : high, tasks: '9', repeats: '', products: '',
      reasoning_effort: 'provider default', served_by: 'OpenRouter', judge: 'GPT-6.1 Sol, Claude Opus 5.5 and Gemini 3.1 Pro, by majority' }]));
  return { html, data: { licence: 'Creative Commons Attribution 4.0 International (CC BY 4.0)',
    licence_url: 'https://creativecommons.org/licenses/by/4.0/', attribution: 'Spring Prompt (springprompt.com)',
    source_url: 'https://springprompt.com/benchmarks/surveybench', release: '2026-12-26-4110ddf6f7d6', results } };
}

test('all-settings rows retain precise signed scores, ranges, zeros, task counts and optional prices', () => {
  const { data, html } = fixture();
  const rows = surveyRows(data, html);
  assert.deepEqual(surveyRows({ ...data, results: data.results.toReversed() }, html), rows);
  assert.deepEqual(rows.map(r => [r.date, r.score, r.low, r.high, r.cost, r.setting]), [
    ['2026-11-10', 1696.5, 1595.9, 1850.8, 1.51051, undefined],
    ['2026-10-19', 484.3, 329, 584.8, undefined, 'Observed 2026-10-19'],
    ['2026-11-04', 481.3, 273.2, 619, 0.01977, undefined],
    ['2026-12-05', -50.5, -155, 45.9, undefined, undefined],
  ]);
  assert.ok(rows.every(r => r.preserveSourceNumbers && r.preserveCostPrecision));
  assert.equal(rows[0].metrics?.costPerSoundTask, 3.4);
  assert.equal(rows[0].metrics?.soundTasks, 4);
  assert.equal(rows[2].tokens, 63237);
  assert.equal(rows[2].metrics?.researchScore, 28.28);
  assert.equal(rows[2].metrics?.trapsHandled, 66.67);
  assert.equal(rows[2].metrics?.costPerSoundTask, undefined);
  assert.equal(rows[3].metrics?.soundResearch, 0);
  assert.equal(rows[3].metrics?.analysisScore, 0);
  assert.equal(rows[3].metrics?.trapsHandled, undefined);
});

test('a refit changes the best MiniMax result without moving the earlier unqualified key', () => {
  const { data, html } = fixture();
  const flash = data.results.filter(r => r.metric === 'rating' && r.model_name === 'MiniMax M3.1 Flash');
  // December 19 pinned release, https://springprompt.com/data/releases/2026-12-19-610ac770ae32/surveybench/results.json
  Object.assign(flash[0], { value: 462, ci_low: 292.2, ci_high: 568.3 });
  Object.assign(flash[1], { value: 466.7, ci_low: 262.8, ci_high: 600.1 });
  const rows = surveyRows(data, html.replace('484 329–585', '462 292–568').replace('481 273–619', '467 263–600'));
  assert.deepEqual(rows.slice(1, 3).map(r => [r.score, r.setting, r.cost]), [[462, 'Observed 2026-10-19', undefined], [466.7, undefined, 0.01977]]);
});

test('a changed source, duplicate measure, missing data, invalid range or incompatible HTML stops the read', () => {
  const { data, html } = fixture();
  const [rating, ...rest] = data.results;
  for (const change of [{ ci_high: 0 }, { ci_low: null }, { value: NaN }, { direction: 'lower' }, { unit: '%' },
    { observed_on: '2026-02-30' }, { observed_on: '2027-01-01' }, { metric: 'other' }, { configuration: 'another' },
    { served_by: 'other' }, { tasks: '8' }, { reasoning_effort: 'high' }]) {
    assert.throws(() => surveyRows({ ...data, results: [{ ...rating, ...change }, ...rest] }, html), /SurveyBench/);
  }
  assert.throws(() => surveyRows({ ...data, licence_url: 'other' }, html), /licence/);
  assert.throws(() => surveyRows({ ...data, results: [rating, ...data.results] }, html), /ambiguous/);
  for (const omit of ['rating', 'fail.plan.precision', 'tokens_per_task', 'cost_per_task', 'numeric_accuracy']) {
    assert.throws(() => surveyRows({ ...data, results: data.results.filter(r => r.metric !== omit) }, html), /SurveyBench/);
  }
  for (const [a, b] of [['95%', '90%'], ['4 of 9', '3 of 9'], ['484 329–585', '481 273–619'],
    ['$0.0198', '–'], ['$3.40', 'unknown'], ['$3.40', '–'], ['-51 -155–46', '51 155–46']]) {
    assert.throws(() => surveyRows(data, html.replace(a, b)), /SurveyBench/);
  }
});

test('the two formats cannot silently lose entire groups of measurements together', () => {
  const { data, html } = fixture();
  const remove = (...fields: string[]) => ({
    ...data,
    results: data.results.filter(r => r.observed_on !== '2026-11-04' || !fields.includes(r.metric)),
  });
  assert.throws(() => surveyRows(remove('cost_per_task', 'seconds_per_task', 'tokens_per_task'),
    html.replace('$0.0198', '–')), /lost task cost/);
  assert.throws(() => surveyRows(remove('numeric_accuracy', 'traps_handled'),
    html.replace('66.7%', '–')), /lost accuracy/);
  assert.throws(() => surveyRows(data, html.replace('1,697', '16,97')), /unmatched/);
});
