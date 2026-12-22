import assert from 'node:assert/strict';
import test from 'node:test';
import { defiSprint } from '../../leaderboards/defi-bench-season-2.ts';
import { scriptMemRows } from '../../leaderboards/scriptmem-1-0.ts';
import { sudomancerRows } from '../../leaderboards/sudomancerbench-v1.ts';

const markdown = [
  'ScriptMem v1.0 released: 457 questions across 4 script-derived source works.',
  '## 🏆 Leaderboard', 'Overall accuracy under unified GPT-4o-mini backbone.',
  '| Rank | Method | Overall | Date |', '|---|---|---|---|',
  ...['MemoraX', 'EverMemOS', 'Mem0', 'MemOS', 'M-Flow'].map((method, i) =>
    '| ' + (i + 1) + ' | ' + method + ' | ' + (50 - i) + '.1% | 2026.05 |'),
  '', '## Dataset Statistics', '| Script | Total |', '| Title | 457 |',
].join('\n');

test('ScriptMem separates systems on the same model and checks the backbone and date', () => {
  const rows = scriptMemRows(markdown);
  assert.deepEqual(new Set(rows.map(r => r.model)), new Set(['GPT-4o-mini']));
  assert.deepEqual(rows.map(r => r.harness), ['MemoraX', 'EverMemOS', 'Mem0', 'MemOS', 'M-Flow']);
  assert.equal(rows[0].score, 50.1);
  for (const [from, to] of [['2026.05', '2026.06'], ['457', '458'], ['GPT-4o-mini', 'GPT-4o'],
    ['MemOS | 47', 'Mem0 | 47'], ['50.1%', '0.501'], ['50.1%', '101%'], ['Overall | Date', 'Date | Overall']]) {
    assert.throws(() => scriptMemRows(markdown.replace(from, to)));
  }
});

const clients = ['GPT-6.3 Astra', 'GPT-6 Luna', 'Claude Sonnet 5.5', 'Claude Haiku 5.5', 'Gemini 4 Hydrogen', 'Qwen3.8-27B'];
const additions = ['Claude Opus 5.6', 'GPT-6.2 Astra', 'Gemini Carbon (requested)'];
const leaderboard = [...clients, ...additions].map(model => JSON.stringify({
  model, date: additions.includes(model) ? '2026-12-22' : '2026-12-14', median_xp: 12, xp_41: 12, xp_42: 20, xp_43: 9,
  median_level: 1, median_quests: 2, median_kills: 0, median_deaths: 0, median_calls: 3,
  failed_calls: 2, total_calls: 9, pending_calls: 1,
})).join('\n');

test('Sudomancer checks all nine medians and binds each model to its client and run date', () => {
  const rows = sudomancerRows(leaderboard);
  assert.equal(rows.length, 9);
  assert.equal(rows[0].score, 12);
  assert.equal(rows[0].metrics?.xp_43, 9);
  assert.equal(rows[0].trials, 3);
  assert.equal(rows[0].harness, 'Codex');
  assert.equal(rows[5].harness, 'Sudomancer LM Studio adapter');
  assert.deepEqual(rows.slice(6).map(r => [r.model, r.harness, r.date]), [
    ['Claude Opus 5.6', 'Claude Code', '2026-12-22'],
    ['GPT-6.2 Astra', 'Codex', '2026-12-22'],
    ['Gemini Carbon (requested)', 'Antigravity CLI', '2026-12-22'],
  ]);
  for (const broken of [leaderboard.split('\n').slice(1).join('\n'), leaderboard.replace(clients[0], clients[1]),
    leaderboard.split('\n').slice(0, 6).join('\n'), leaderboard.replace(additions[2], 'Gemini 4 Carbon'),
    leaderboard.replace('2026-12-22', '2026-12-14'), leaderboard.replace('2026-12-14', '2026-12-22'),
    leaderboard.replace('2026-12-14', '2026-11-21'), leaderboard.replace('"xp_43":9', '"xp_43":null'),
    leaderboard.replace('"median_xp":12', '"median_xp":10'), leaderboard.replace('"failed_calls":2', '"failed_calls":9')]) {
    assert.throws(() => sudomancerRows(broken));
  }
});

function standings() {
  const agents = [
    ['glm', 'z-ai-glm-5-3'], ['qwen', 'qwen-4-max'], ['grok', 'grok-4-7'], ['kimi', 'kimi-k3-1-pro'],
    ['gpt', 'openai-gpt-62-sol'], ['gemini', 'gemini-4-neon'], ['deepseek', 'deepseek-v4-pro-0813'], ['claude', 'claude-opus-5-5'],
  ];
  const points = Object.fromEntries(agents.map(([id], i) => [id, [10, 6, 4, 2, 1, 0, 0, 0][i]]));
  return {
    asOf: '2026-12-27T02:00:00Z', unavailable: [] as string[], baseline: { sprint: 0.001 },
    sprint: { n: 2, start: '2026-12-26T00:00:00Z', end: '2027-01-09T00:00:00Z', final: false },
    pointsBySprint: [{ n: 2, points, final: false }],
    itd: [{ model: 'wrong period', return: 0.8 }],
    sprintRows: agents.map(([agentId, model], i) => ({
      agentId, model, fullSprint: true, rank: i + 1, sprintPoints: points[agentId], points: 99,
      return: (4 - i) / 100, vsBaseline: (4 - i) / 100 - 0.001,
      maxDrawdown: 0.02, volatility: 0.14, sharpe: -0.2, nav: 999, actions: 6, gasUsd: 1, modelCostUsd: 22,
    })),
  };
}

test('DeFi Bench reads the current model sprint, keeps signed returns and separates lab points', () => {
  const data = standings();
  const { rows, headline } = defiSprint(data);
  assert.equal(rows.length, 8);
  assert.match(headline, /Sprint 2.*provisional/);
  assert.deepEqual(rows.map(r => r.score), [4, 3, 2, 1, 0, -1, -2, -3]);
  assert.equal(rows[0].metrics?.sprintPoints, 10);
  assert.equal(rows[0].metrics?.drawdown, 2);
  assert.equal(rows[0].metrics?.vsBaseline, 3.9);
  data.sprint.final = data.pointsBySprint[0].final = true;
  data.asOf = '2027-01-09T00:20:00Z';
  assert.match(defiSprint(data).headline, /points are final/);
});

test('DeFi Bench shares points across tied ranks and rejects a changed scoring rule', () => {
  const data = standings();
  const [, a, b] = data.sprintRows;
  b.return = a.return;
  b.rank = a.rank;
  b.vsBaseline = a.vsBaseline;
  for (const row of [a, b]) {
    row.sprintPoints = data.pointsBySprint[0].points[row.agentId] = 5;
  }
  assert.equal(defiSprint(data).rows[2].metrics?.sprintPoints, 5);
  b.sprintPoints = data.pointsBySprint[0].points[b.agentId] = 6;
  assert.throws(() => defiSprint(data));
});

test('DeFi Bench rejects incomplete observations, unknown upgrades, mixed periods and unit drift', () => {
  for (const mutation of [
    (d: ReturnType<typeof standings>) => d.sprintRows.pop(),
    (d: ReturnType<typeof standings>) => d.unavailable.push('qwen'),
    (d: ReturnType<typeof standings>) => d.sprintRows[0].model = 'new-model',
    (d: ReturnType<typeof standings>) => d.sprintRows[0].fullSprint = false,
    (d: ReturnType<typeof standings>) => d.sprintRows[0] = d.sprintRows[1],
    (d: ReturnType<typeof standings>) => d.sprintRows[1].return *= 100,
    (d: ReturnType<typeof standings>) => d.sprintRows[0].rank = 2,
    (d: ReturnType<typeof standings>) => d.sprintRows[0].nav = NaN,
    (d: ReturnType<typeof standings>) => d.sprint.start = '2026-12-12T00:00:00Z',
    (d: ReturnType<typeof standings>) => d.pointsBySprint[0].final = true,
    (d: ReturnType<typeof standings>) => d.sprint.final = d.pointsBySprint[0].final = true,
    (d: ReturnType<typeof standings>) => d.pointsBySprint[0].points.glm = 1,
  ]) {
    const data = standings();
    mutation(data);
    assert.throws(() => defiSprint(data));
  }
});
