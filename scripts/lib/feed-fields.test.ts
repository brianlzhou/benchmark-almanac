// Tests for the field watch: run with `npm test`.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { begin, kindOf, noise, observe, review, storedNames } from './feed-fields.ts';

test('field names map to the kind of fact they hold', () => {
  assert.equal(kindOf('avgCostUsd'), 'cost');
  assert.equal(kindOf('ci_lower'), 'uncertainty');
  assert.equal(kindOf('trajectory_url'), 'link');
  assert.equal(kindOf('model_name'), undefined);
});

test('yes/no flags, metric notes and model page links are noise', () => {
  const none = new Set<string>();
  assert.equal(noise('hasAgentName', 'harness or agent', none), true);
  assert.equal(noise('lower_is_better', 'uncertainty', none), true);
  assert.equal(noise('canonicalUrl', 'link', none), true);
  assert.equal(noise('trajectory_url', 'link', none), false);
  assert.equal(noise('is_open', 'open weights, license or size', none), false);
});

test("an organization is the model's maker on a board of bare models, and the agent's maker on an agent board", () => {
  assert.equal(noise('organization', 'submitter or agent maker', new Set()), true);
  assert.equal(noise('organization', 'submitter or agent maker', new Set(['harness or agent'])), false);
  assert.equal(noise('submitter', 'submitter or agent maker', new Set()), false);
});

test('review flags a cost the rows do not store, and skips noise', () => {
  begin();
  const records = [1, 2, 3].map((i) => ({ model: `m${i}`, score: i, avgCostUsd: i / 10, hasAgentName: false, url: `https://x.test/m${i}` }));
  observe('https://x.test/feed.json', JSON.stringify(records));
  const { flags } = review([{ model: 'm1', score: 1 }], undefined, new Set());
  assert.deepEqual(
    flags.map((f) => f.field),
    ['avgCostUsd'],
  );
});

const fields = (rows: Parameters<typeof review>[0], known?: string[]) => review(rows, known, new Set()).flags.map((f) => f.field);

test('a measure is read by what it holds, not only by its name', () => {
  // flageval-llm-2023's "evalTime" and compassbench-1-1's "time" hold dates, not latencies
  assert.equal(kindOf('evalTime', '2025-03-25'), 'run date');
  assert.equal(kindOf('update_time', '2024/1/29'), 'run date');
  assert.equal(kindOf('duration_per_task', 78.62), 'time, latency or steps');
  // big-bench-lite's score_dict.log_likelihood is a measure, not a log file
  assert.equal(kindOf('score_dict.log_likelihood', -27.4), undefined);
  assert.equal(kindOf('weighted_log_probabilities', -13.01), undefined);
  // alem's team_total holds a score; salart-vqa's scores.artifact_q1 holds a percentage
  assert.equal(kindOf('team_total', 6.1), undefined);
  assert.equal(kindOf('scores.artifact_q1', 99.37), undefined);
  // linglanmedbench's moe_active_bil is a parameter count, not a margin of error
  assert.equal(kindOf('model.moe_active_bil', 37), 'open weights, license or size');
});

test('a row the importer renamed is still stored', () => {
  // salart-vqa keeps scores.artifact_q1 as artifactQ1; fer2013 keeps submissionCount as submissions
  const names = storedNames([{ model: 'm', score: 1, metrics: { artifactQ1: 99.37, submissions: 1 } }]);
  assert.ok(names.has('artifact q1'));
  assert.ok(names.has('submission'));
  begin();
  const records = [1, 2, 3].map((i) => ({ model: `m${i}`, score: i, submissionCount: i, 'scores.artifact_q1': i }));
  observe('https://x.test/feed.json', JSON.stringify(records));
  assert.deepEqual(fields([{ model: 'm1', score: 1, metrics: { submissions: 1, artifactQ1: 99.37 } }]), []);
});

test('a placeholder is not a published value', () => {
  // cogbench-bloom publishes "—" for model_params and macagentbench "Hidden" for params
  begin();
  const records = [1, 2, 3].map((i) => ({ model: `m${i}`, score: i, model_params: '—', params: 'Hidden' }));
  observe('https://x.test/feed.json', JSON.stringify(records));
  assert.deepEqual(fields([{ model: 'm1', score: 1 }]), []);
});

test('a share comes from one record set and never exceeds 1', () => {
  // adherence-bench read 7.54 for raw.ci and big-bench-lite 93.05 for score_dict.weighted_log_probabilities, because
  // n summed over every set in the body while total took the largest set's size
  begin();
  const results = [1, 2, 3].map((i) => ({ model: `m${i}`, score: i, seconds: i }));
  const catalogue = Array.from({ length: 300 }, (_, i) => ({ id: `cat${i}`, label: `l${i}` }));
  observe('https://x.test/feed.json', JSON.stringify({ results, catalogue }));
  const flags = review([{ model: 'm1', score: 1 }], undefined, new Set()).flags;
  const seconds = flags.find((f) => f.field === 'seconds');
  assert.ok(seconds, 'the per-entry seconds column is still flagged');
  assert.equal(seconds!.share, 1);
  assert.ok(flags.every((f) => (f.share ?? 1) <= 1));
});

test('a paper’s other tables are not the board’s fields', () => {
  // finmtm: the importer reads Table 3; its 9 flags came from Table 4's "Turn 1".."Turn 4" and Table 9's dataset
  // statistics ("Input length distribution (tokens)", "Median / mean tokens")
  const results = `<table><tr><th>Model</th><th>Objective Single-Choice</th></tr>
    <tr><th>Qwen3.5-27B</th><td>61.2</td></tr><tr><th>GPT-4o</th><td>58.4</td></tr><tr><th>GLM-4.5V</th><td>55.1</td></tr></table>`;
  const stats = `<table><tr><th>Property</th><th>Input length distribution (tokens)</th><th>Avg./Max. turns</th></tr>
    <tr><th>Train</th><td>512</td><td>3.2</td></tr><tr><th>Test</th><td>640</td><td>4.1</td></tr><tr><th>All</th><td>580</td><td>3.6</td></tr></table>`;
  begin();
  observe('https://arxiv.org/html/2602.03130', `<html><body>${results}${stats}</body></html>`);
  const rows = [
    { model: 'Qwen3.5-27B', score: 61.2 },
    { model: 'GPT-4o', score: 58.4 },
    { model: 'GLM-4.5V', score: 55.1 },
  ];
  assert.deepEqual(fields(rows), []);
});

test('a column of the table the importer read is still flagged', () => {
  // the same paper shape, with a cost column in the results table: the watch must keep reporting that
  const results = `<table><tr><th>Model</th><th>Score</th><th>Cost (USD)</th></tr>
    <tr><th>Qwen3.5-27B</th><td>61.2</td><td>1.40</td></tr><tr><th>GPT-4o</th><td>58.4</td><td>2.10</td></tr>
    <tr><th>GLM-4.5V</th><td>55.1</td><td>0.90</td></tr></table>`;
  begin();
  observe('https://arxiv.org/html/2602.03130', `<html><body>${results}</body></html>`);
  const rows = [
    { model: 'Qwen3.5-27B', score: 61.2 },
    { model: 'GPT-4o', score: 58.4 },
    { model: 'GLM-4.5V', score: 55.1 },
  ];
  assert.deepEqual(fields(rows), ['Cost (USD)']);
});

test('a model name in a row label is not a field name', () => {
  // edit-compass-and-editreward-compass: 15 of its 15 flags were model names and citations from <th> row labels,
  // such as "Qwen3.5-27B (Qwen Team, 2026a)", read as a submitter because of the word "Team"
  const t = `<table><tr><th>Method</th><th>Score</th></tr>
    <tr><th>Qwen3.5-27B (Qwen Team, 2026a)</th><td>61.2</td></tr>
    <tr><th>Gemma 3 12B (Team et al., 2025a)</th><td>58.4</td></tr>
    <tr><th>Kimi-K2.5 (Team et al., 2026)</th><td>55.1</td></tr></table>`;
  begin();
  observe('https://arxiv.org/html/2602.00001', t);
  const rows = [
    { model: 'Qwen3.5-27B', score: 61.2 },
    { model: 'Gemma 3 12B', score: 58.4 },
    { model: 'Kimi K2.5', score: 55.1 },
  ];
  assert.deepEqual(fields(rows), []);
});

test('a new field of a kind the rows already store is not news', () => {
  // atlas-finance: all 13 of its flags were "new", and its importer keeps every one of them. 51 of the 78 "new"
  // flags in the sweep were kind "setting or effort", which storedKinds always holds.
  begin();
  const records = [1, 2, 3].map((i) => ({ model: `m${i}`, score: i, reasoningEffort: 'High', 'metrics.cost_usd_per_task': i }));
  observe('https://joinhandshake.com/api/benchmark-version', JSON.stringify(records));
  assert.deepEqual(fields([{ model: 'm1', score: 1, setting: 'high', cost: 11.84 }], ['model', 'score']), []);
});

test('a fixed cost still matters, and a missing value does not count', () => {
  begin();
  observe('feed', JSON.stringify([{ cost: null }, { cost: 20 }, { cost: 20 }]));
  assert.deepEqual(review([], [], new Set()).flags, [
    { field: 'cost', kind: 'cost', why: 'not stored', share: 0.67, sample: '20' },
  ]);
});

test('a Markdown table can have rank before the name and share a header with an unrelated table', () => {
  begin();
  observe('feed', '| Rank | Model | Price |\n|---|---|---|\n|1|One|4|\n|2|Two|5|\n\n|Item|Price|Tokens|\n|---|---|---|\n|Train|1|9|');
  const r = review([{ model: 'One', score: 2 }, { model: 'Two', score: 3 }], undefined, new Set());
  assert.deepEqual(r.fields, ['Model', 'Price', 'Rank']);
  assert.deepEqual(r.flags.map((f) => f.field), ['Price']);
});

test('a nested key and a dotted column in the same JSON record count once', () => {
  begin();
  observe('feed', JSON.stringify([1, 2, 3].map((cost) => ({ raw: { cost }, 'raw.cost': cost }))));
  assert.equal(review([], undefined, new Set()).flags[0]?.share, 1);
});

test('a quoted CSV field can include commas and empty costs', () => {
  begin();
  observe('a.csv', 'name,"Cost, USD"\n"x, y",3\nz,\n');
  const r = review([{ model: 'x, y', score: 4 }], undefined, new Set());
  assert.equal(r.flags[0]?.field, 'Cost, USD');
  assert.equal(r.flags[0]?.share, 0.5);
});

test('the watch handles placeholders in a new column and zero dollars', () => {
  begin();
  observe('feed', JSON.stringify([0, 0, 0].map((price) => ({ price, time: '—' }))));
  assert.deepEqual(fields([], []), ['price']);
});

test('a single reported run can identify the right table', () => {
  begin();
  observe('feed', '<table><tr><th>Model</th><th>Cost</th></tr><tr><td>One</td><td>4</td></tr></table>' +
    '<table><tr><th>Set</th><th>Tokens</th></tr><tr><td>Train</td><td>99</td></tr></table>');
  assert.deepEqual(fields([{ model: 'One', score: 1 }]), ['Cost']);
});

test('the field watch skips sample tables inside scripts, comments and templates', () => {
  const mock = '<table><tr><th>Model</th><th>Cost</th></tr><tr><td>A</td><td>4</td></tr></table>';
  begin();
  observe('feed', '<!--' + mock + '--><script type="text/html">' + mock +
    '</script><template>' + mock + '</template>' + mock.replace('Cost', 'Tokens'));
  assert.deepEqual(fields([{ model: 'A', score: 1 }]), ['Tokens']);
});

test('unknown model spellings do not silently dismiss all candidate columns', () => {
  begin();
  observe('feed', '<table><tr><th>Model</th><th>Latency</th></tr><tr><td>Z</td><td>5</td></tr></table>' +
    '<table><tr><th>Model</th><th>Cost</th></tr><tr><td>Y</td><td>4</td></tr></table>');
  assert.deepEqual(fields([{ model: 'Unmapped', score: 1 }]).sort(), ['Cost', 'Latency']);
});
