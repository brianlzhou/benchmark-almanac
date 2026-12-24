import assert from 'node:assert/strict';
import test from 'node:test';
import { readPolymath, type PolymathReport } from '../../leaderboards/polymath-rsi-eval.ts';

// Public configuration names with synthetic, centered ratings and win rates.
// No benchmark tasks, model trajectories or publisher JavaScript are needed.
const roster = [
  ['GPT-6.3 Astra', 'Codex', 'Max'], ['Gemini 4 Neon', 'Antigravity', 'Xhigh'],
  ['GPT-6.2 Sol', 'Codex', 'Max'], ['Claude Opus 5.5', 'Claude Code', 'Max'],
  ['Claude Fable 5.2', 'Claude Code', 'Max'], ['Gemini 4 Carbon', 'Antigravity', 'High'],
  ['DeepSeek V4.1 Flash', 'Claude Code', 'Max'], ['GLM-5.4', 'Claude Code', 'Max'],
  ['MiniMax M4', 'Claude Code', 'Max'], ['Kimi K3.1 Pro', 'Kimi Code', 'Max'],
];
const stages: [string, string, number][] = [['pretraining', 'Pre-training', 5],
  ['posttraining', 'Post-training', 8], ['inference', 'Model inference', 12]];
function fixture(): PolymathReport {
  const panels = [['overall', 'Overall', 25] as const, ...stages].map(([key, , size], k) => {
    const ranking: string[] = [], chart: string[] = [];
    for (let i = 0; i < 10; i++) {
      const [model, harness, effort] = roster[(i + k) % 10];
      const score = 1545 - 10 * i, cost = '$' + (i + 1) + '.24';
      const ci = k ? '' : ', 95% interval ' + (score - 8) + ' to ' + (score + 10);
      ranking.push('Rank ' + (i + 1) + ', ' + model + ', ' + harness + ', ' + effort + ' effort, ' +
        score + ' Elo' + ci + ', ' + cost + ' per trial. Trace model.');
      chart.push(model + ', ' + score + ' Elo, ' + cost + ' per trial' + (i === 0 ? ', Pareto frontier' : ''));
    }
    return { key, notes: ['Elo', '1500 = average model', k ? 'Too few tasks for intervals' : '95% interval', size + ' tasks'],
      ranking, chart: chart.reverse() };
  });
  const capabilities = roster.map(([name], i) => name + stages.map(([, title], j) => {
    const rank = (i - j + 9) % 10;
    return title + ' rank ' + (rank + 1) + ', Elo ' + (1545 - 10 * rank);
  }).join('. '));
  const groups = stages.map(([key, title, size]) => ({
    key, label: 'Average win rate in ' + title,
    rates: roster.map(([model]) => ({ model, mean: model + ': 50%',
      tasks: Array.from({ length: size }, (_, j) => model + ', ' + key + ' sample ' + j + ': 50%') })),
  }));
  const opponents = roster.map(([name], i) => ({
    name: 'Elo for ' + name, elo: String(1545 - 10 * i),
    rates: roster.filter(([n]) => name !== n).map(([n]) => n + ', 50%'),
  }));
  return { panels, capabilities, groups, opponents };
}

test('Polymath keeps the displayed overall Elo distinct from category ratings and opponent percentages', () => {
  const f = fixture();
  f.panels.reverse();
  f.opponents.reverse();
  f.groups.reverse();
  const { rows, parts, stats } = readPolymath(f);
  assert.equal(rows.length, 10);
  assert.equal(Object.keys(parts).length, 28);
  assert.equal(Object.keys(stats).length, 21);
  const r = rows[0], m = r.metrics!;
  assert.deepEqual([r.model, r.harness, r.setting, r.score, r.low, r.high], ['GPT-6.3 Astra', 'Codex', 'max', 1545, 1537, 1555]);
  assert.equal(rows[1].setting, 'xhigh');
  assert.deepEqual([m.pretraining, m.pretrainingRank, m.pretrainingCost, m.costPerTrial], [1455, 10, 10.24, 1.24]);
  assert.equal(m['vs-gpt-6-3-astra'], undefined);
  assert.equal(m['vs-gemini-4-neon'], 50);
  assert.equal(m['task-inference-sample-1'], 50);
  assert.equal(parts.pretraining.unit, 'elo');
  assert.equal(parts['task-inference-sample-1'].unit, '%');
  assert.ok(rows.every(r => !r.date && !r.trials && !r.cost && Object.keys(r.metrics!).length === 48));
});

test('Polymath rejects incomplete panels, mixed settings, incompatible costs and inconsistent comparisons', () => {
  const edits: ((s: PolymathReport) => unknown)[] = [
    s => s.panels.pop(), s => s.panels[0].ranking.pop(), s => s.panels[1].notes.pop(),
    s => s.panels[0].ranking[1] = s.panels[0].ranking[0],
    s => s.panels[0].ranking[0] = s.panels[0].ranking[0].replace('Codex', 'Claude Code'),
    s => s.panels[1].ranking[0] = s.panels[1].ranking[0].replace('Xhigh', 'High'),
    s => s.panels[0].ranking[0] = s.panels[0].ranking[0].replace(/95% interval [^,]+, /, ''),
    s => s.panels[0].ranking[0] = s.panels[0].ranking[0].replace('1537', '1556'),
    s => s.panels[0].chart[0] = s.panels[0].chart[0].replace('.24', '.20'),
    s => s.panels[3].notes[3] = '13 tasks', s => s.capabilities[1] = s.capabilities[0],
    s => s.groups[1].rates[0].tasks.pop(), s => s.groups[0].rates[0].mean = 'GPT-6.3 Astra: 151%',
    s => s.groups[1].rates[2].tasks[0] = s.groups[1].rates[2].tasks[1],
    s => s.groups[1].rates[0].mean = 'GPT-6.3 Astra: 65%',
    s => s.opponents.pop(), s => s.opponents[0].rates.pop(), s => s.opponents[1].elo = '0',
    s => s.opponents[0].rates[0] = 'Gemini 4 Neon, 37%',
    s => { s.panels[0].ranking[0] = s.panels[0].ranking[0].replace('1545', '1554');
      s.panels[0].chart[9] = s.panels[0].chart[9].replace('1545', '1554'); },
  ];
  for (const edit of edits) {
    const f = fixture();
    edit(f);
    assert.throws(() => readPolymath(f), /Polymath RSI-Eval/, String(edit));
  }
});
