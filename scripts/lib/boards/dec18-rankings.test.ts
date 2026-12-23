import assert from 'node:assert/strict';
import test from 'node:test';
import { readAgentDuel } from '../../leaderboards/agent-duel.ts';
import { readRealQuan } from '../../leaderboards/realquanbench.ts';
import { lumenfallTable } from './lumenfall-arena.ts';

const day = '2026-12-19';
const series = (n: number, render: (i: number) => string) => Array.from({ length: n }, (_, i) => render(i + 1)).join('');
const policy = 'Bradley–Terry. Ties count as ½ win. 95% posterior credible intervals. Battle-adjusted cost and time. ' +
  'Developer-cluster bootstrap with 1,000 replicates. Cost and time per task default to Typical. ' +
  'We fit by smooth Huber regression. Only completed pairs with positive values and no early vote or stop. ' +
  'At least 20 paired battles each for the model and reference. Median and Mean use least-squares adjustments for task difficulty.';
const model = (i: number) => 'Model ' + i;
const url = (i: number) => '/leaderboard/models/provider/m-' + i;
const anchor = (i: number) => '<a class="model-link" href="' + url(i) + '">' + model(i) + '</a>';
const range = (i: number) => (998 - i) + '–' + (1002 - i);
const board = '<h1>Agent Duel Leaderboard</h1><p class="generated-at">Generated <time datetime="2026-12-19T00:00:00.000Z"></time></p>' +
  '<figure class="board"><a id="exclude-early-votes" href="/leaderboard?excludeEarlyVotes=true">Exclude early voting , off</a>' +
  '<div role="table" aria-label="Elo ratings"><div class="ratings-head" role="row">Rank Model Elo ↓ 95% CI 95% interval 900 1000 1100 Elo Cost / task Time / task</div>' +
  series(15, i => '<div class="rating" role="row">' + i + anchor(i) + '<span class="org">Provider</span>' +
    (1000 - i) + ' +2/−2 95% interval ' + range(i) + ' $1.20 5.0 min</div>') +
  '<div class="rating" role="row">– ' + anchor(16) + '<span class="org">Provider</span><span class="rating-pending">Not enough votes</span> — —</div></div>' +
  series(15, () => '<div class="compact-metrics" role="group" aria-label="Typical cost and time per task">$1.20 · 5.0min</div>') + '</figure>';
const chances = '<section aria-labelledby="first-heading">Based on 1k bootstrap resamples ' +
  '<div aria-label="Bootstrap Elo distributions for each of the 15 ranked models."></div>' +
  series(15, i => '<div class="ridge-layer"><div class="tip-title">' + model(i) + '</div><div class="tip-line">Elo ' +
    (1000 - i) + ' +2/−2 · rank ' + i + '</div><div class="tip-note">Rank range 1–15 · approximate</div></div>') +
  series(15, i => '<div class="ridge-strip-head">' + anchor(i) + ' ~' + (i === 1 ? '100' : '0') + '% chance of ranking first</div>') + '</section>';
const comparison = '<figure class="pareto"><h2>Pareto frontier</h2>' + [['median cost', '$1.70'], ['mean cost', '$2.40'],
  ['median time', '5.8 min'], ['mean time', '7.1 min'], ['typical cost', '$1.20'], ['typical time', '5.0 min']].map(([measure, value]) =>
  '<div class="plot" role="group" aria-label="Elo against ' + measure + ' per task for 15 ranked models, 1 of them Pareto-optimal">' +
  series(15, i => '<a class="dot' + (i === 1 ? ' optimal' : '') + '" href="' + url(i) + '" aria-label="' + model(i) +
    ', rank ' + i + ': Elo ' + (1000 - i) + ', 95% interval ' + range(i) + ', ' + value + ' per task' +
    (i === 1 ? ', Pareto-optimal' : '') + '"></a>') + '</div>').join('') + '</figure>';
const duel = board + chances + comparison;
test('Agent Duel separates posterior bounds, bootstrap ranks, typical estimates, means and medians', () => {
  const { rows, tables } = readAgentDuel(duel, policy, day);
  assert.equal(rows.length, 15);
  assert.equal(rows[0].cost, 2.4);
  assert.equal(rows[0].metrics?.medianCost, 1.7);
  assert.equal(rows[0].metrics?.typicalCost, 1.2);
  assert.equal(rows[0].metrics?.typicalTime, 5);
  assert.equal(rows[1].metrics?.firstPct, 0);
  assert.deepEqual(tables['agent-duel'][0].rows[0].values, [999, 997, 1001, 1.7, 5.8, 2.4, 7.1, 1, 100, 1, 15, 2, 2, 1.2, 5]);
});
test('Agent Duel rejects a stale or ambiguous definition of typical cost', () => {
  for (const method of [policy.replace('Huber', 'linear'), policy.replace('1,000', '100'),
    policy.replace('20 paired', '10 paired'), policy.replace('to Typical', 'to Median'),
    policy.replace('smooth Huber regression', '<script>smooth Huber regression</script>')]) {
    assert.throws(() => readAgentDuel(duel, method, day), /methodology/);
  }
  for (const page of [duel.replace('Typical cost', 'Median cost'), duel.replace('typical time', 'median time'),
    duel.replace('$1.20 per task', '$1.70 per task'), duel.replace('5.0 min per task', '5.8 min per task')])
    assert.throws(() => readAgentDuel(page, policy, day), /Agent Duel/);
});
test('Agent Duel rejects filter changes, missing plots, incomplete rows and conflicting evidence', () => {
  for (const page of [duel.replace(', off', ', on'), duel.replace('997–1001', '999–1001'),
    duel.replace('Model 1<', 'Model 2<'), duel.replace('Not enough votes', '0'), duel.replace('$1.20 ·', '$3.00 ·'),
    duel.replace('mean time per task', 'median time per task'), duel.replace('15 ranked models.', '14 ranked models.'),
    duel.replace('~100%', '~101%'), duel.replace('2026-12-19T', '2026-12-20T'), board + chances]) {
    assert.throws(() => readAgentDuel(page, policy, day), /Agent Duel/);
  }
  assert.throws(() => readAgentDuel(duel, policy.replace('posterior', 'bootstrap'), day), /methodology/);
});

const id = (i: number) => i === 2 ? 'T02' : 'C' + String(i).padStart(2, '0');
const label = (i: number) => i === 2 ? 'Hy4' : model(i);
const card = '## Leaderboard\n\n**14 model configurations**, ranked by equal-weighted overall score **R** across the 20 core workflows ' +
  '(scale ' + String.fromCharCode(96) + '0–1' + String.fromCharCode(96) + ', higher is better; displayed to 4 decimal places using full-precision calculations).\n\n' +
  '| # | ID | Model | Harness | Score R (20 tasks) | Mean (22 configs) | Full Credit |\n|' + '---|'.repeat(7) + '\n' +
  series(14, i => '| ' + i + ' | ' + id(i) + ' | ' + label(i) + ' | Claude Code | **0.5251** | 0.4310 | 4/20 |\n') +
  '\nOverall score **R** averages equally over the 20 core workflows. **Mean (22 configs)** weights all three MQCal conditions individually.\n' +
  '- T02 uses Hy4 in Claude Code with high reasoning effort.\n\nDomain Breakdown (7 Quantum Science Domains)\n' +
  'Workflows within each domain are equally weighted; Processor Calibration averages B1 and K1 equally.\n\n' +
  '| ID | Model | Quantum Modeling | Algorithm Synthesis | Native Compilation | Quantum Error Correction | Instrument Control | Hardware Inference | Processor Calibration |\n|' +
  '---|'.repeat(9) + '\n' + series(14, i => '| ' + id(15 - i) + ' | ' + label(15 - i) + ' |' + ' 0.2222 |'.repeat(6) +
    (i === 14 ? ' 0.1234 |\n' : ' 0.9999 |\n')) + '\n## Benchmark Tasks\n';
test('RealQuanBench joins shuffled domain results by ID and keeps the two reported aggregates', () => {
  const { rows } = readRealQuan(card, day);
  assert.equal(rows.length, 14);
  assert.equal(rows[0].score, 0.5251);
  assert.equal(rows[0].metrics?.configurationMean, 0.431);
  assert.equal(rows[0].metrics?.calibration, 0.1234);
  assert.equal(rows[1].setting, 'T02 · High reasoning effort');
});
test('RealQuanBench links both tables by the published harness even when the model is unchanged', () => {
  const cases = [
    ['Claude Code', 'claude-code'], ['Codex', 'codex'], ['Antigravity CLI', 'antigravity'],
    ['DeepSeek Harness', 'deepseek-harness'], ['Qwen Code', 'qwen-code'],
    ['Grok Build', 'grok-build'], ['MiniMax Code', 'minimax-code'],
  ];
  for (const [launcher, id] of cases) {
    const input = card.replace('| Claude Code |', '| ' + launcher + ' |');
    const { rows, tables } = readRealQuan(input, day, () => 'same-model');
    assert.equal(rows[0].harness, launcher);
    for (const t of tables.realquanbench) {
      assert.equal(t.rows[0].harnessId, id);
      assert.equal(t.rows[0].model, 'same-model');
      assert.equal(t.rows[1].harnessId, 'claude-code');
      assert.equal(t.rows[0].productId, undefined);
    }
  }
  for (const label of ['Claude', 'Codex Extra', 'claude code', 'Other']) {
    assert.throws(() => readRealQuan(card.replace('| Claude Code |', '| ' + label + ' |'), day), /harness identity/);
  }
});

test('RealQuanBench rejects shifts in effort, coverage, IDs, denominators, units and precision', () => {
  for (const [before, after] of [['high reasoning', 'low reasoning'], ['14 model', '15 model'], ['C01', 'T02'],
    ['4/20', '4/22'], ['0.5251', '0.525'], ['0.2222', '1.2000'], ['0.4310', '43.10%'],
    ['Quantum Modeling', 'Missing'], ['| C14 | Model 14 | 0.', '| C14 | Model 13 | 0.']]) {
    assert.throws(() => readRealQuan(card.replace(before, after), day), /RealQuanBench/);
  }
});

const points = Array.from({ length: 3 }, (_, i) => ({ name: model(i), slug: 'model-' + i, score: 1000 - i, cost: 0.03625, speed_ms: null }));
const bars = points.map(p => ({ name: p.name, slug: p.slug, url: '/arena/models/' + p.slug,
  elo: p.score, win_rate: 40, battles: 10, creator_org: 'Example' }));
const encode = (v: unknown) => JSON.stringify(v).replaceAll('"', '&quot;');
const category = '<h1>Image-to-Video leaderboard</h1><a class="arena-nav__cat--active" href="/arena/image-to-video">All</a>' +
  '<span class="lb-meta">3 models ranked · Last update: December 18, 2026 11:44 PM</span>' +
  "fastest provider's average generation time over 30 days. Starting cost per image from the cheapest provider." +
  '<table><tr><th>#</th><th>Model</th><th>Price</th><th>¢/img</th><th>Speed</th><th>Elo</th><th></th></tr>' +
  points.map((p, i) => '<tr><td>' + (i + 1) + '</td><td><a href="/arena/models/' + p.slug + '"><span class="lb-model-name">' + p.name +
    '</span><span class="lb-model-org">Example</span></a></td><td><span title="$0.0363/img">$$</span></td>' +
    '<td>3.6 ¢</td><td><span title="12.5s avg"></span></td><td>' + p.score + '</td><td></td></tr>').join('') +
  '</table><div data-bar-chart-mode-value="elo" data-bar-chart-data-value="' + encode(bars) + '"></div>' +
  '<div data-scatter-chart-x-key-value="cost" data-scatter-chart-y-key-value="score" data-scatter-chart-y-label-value="Elo" ' +
  'data-scatter-chart-x-label-value="Cost ($/image)" data-scatter-chart-chart-title-value="Best Image-to-Video Models by Price" ' +
  'data-scatter-chart-points-value="' + encode(points) + '"></div>';
test('Lumenfall keeps table and chart prices separate and never assigns a missing speed', () => {
  assert.deepEqual(lumenfallTable('image-to-video', category, day).rows[0].values, [1000, 1, 40, 10, 0.0363, 3.6, 12.5, 0.03625, null]);
});
test('Lumenfall rejects mixed categories, truncated coverage and disagreement across presentations', () => {
  for (const page of [category.replace('3 models', '4 models'), category.replace('All', 'Skill'), category.replace('12.5s avg', '12.5ms avg'),
    category.replace('3.6 ¢', '36 ¢'), category.replace('>1000<', '>1001<'), category.replace('Cost ($/image)', 'Cost ($/minute)'),
    category.replace('model-1', 'model-0'), category.replace(encode(points), encode([...points, points[0]]))]) {
    assert.throws(() => lumenfallTable('image-to-video', page, day), /Lumenfall/);
  }
});
