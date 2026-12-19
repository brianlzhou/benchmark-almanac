import test from 'node:test';
import assert from 'node:assert/strict';
import board, { camActRows } from '../../leaderboards/camact.ts';
import { scoreValues } from '../score-precision.ts';
import { dedicatedHarnessSystem, entryDedupKey } from '../../../src/lib/board-entries.ts';

function fixture() {
  const counts = {
    users: 20, albums: 20, images: 15606, tasks: 400, checks: 2424,
    settings: ['Single-turn', 'History-dependent', 'Multi-turn'].map((label, i) => ({ label, count: i ? 133 : 134 })),
    categories: [
      'Direct photo sharing', 'Contextual reply', 'Photo publishing', 'Cross-event storytelling',
      'Album organization', 'Experience archiving', 'Preparation', 'Scheduling', 'Service planning',
    ].map((name, i) => ({ name, count: [49, 39, 43, 42, 45, 52, 47, 44, 39][i] })),
  };
  const methods = [
    'Self-RAG', 'HippoRAG2', 'LightMem', 'Mem0', 'Claude Code', 'Codex', 'Deepseek Hermes', 'OpenClaw', 'CamRoll', 'CamAct-CLAR',
  ].map((name, i) => ({
    name, family: i < 2 ? 'Retrieval-augmented generation' : i < 4 ? 'Memory layer' : 'Agent harness',
    pass: { Overall: 0, 'Single-turn': 0, 'History-dependent': 0, 'Multi-turn': 0 },
    stepReward: 14.05, tokensM: 8.236711, requests: 100101, logoTitle: 'A: "{name: 1}"',
  }));
  const data = { model: 'DeepSeek-V4.1-Flash', methods };
  const benchmark = () => 'window.CamActBenchmark = ' + JSON.stringify(counts) + ';';
  const results = () => '// Test data\nwindow.CamActResults = ' + JSON.stringify(data).replace('"model":', 'model:') + ';';
  return { data, counts, methods, benchmark, results, read: () => camActRows(benchmark(), results()) };
}

test('CamAct keeps a separate system per method with precise full-run measurements', () => {
  const { read, methods } = fixture();
  const rows = read();
  assert.equal(rows.length, 10);
  assert.equal(board.harnesses, 'system');
  const benchmark = { id: board.benchmark, harnessScope: 'agent-harness' as const };
  const keys = rows.map((r, i) => {
    assert.equal(r.model, 'DeepSeek-V4.1-Flash');
    assert.equal(r.harness, methods[i].name);
    assert.equal(r.score, 0);
    assert.equal(r.tokens, undefined);
    assert.equal(r.trials, undefined);
    assert.deepEqual(scoreValues(r, false).metrics,
      { singleTurn: 0, historyDependent: 0, multiTurn: 0, stepReward: 14.05, tokensM: 8.236711, requests: 100101 });
    const system = dedicatedHarnessSystem(benchmark, r.harness, [r.model]);
    return entryDedupKey({ model: r.model, harness: r.harness, system }, benchmark);
  });
  assert.equal(new Set(keys).size, 10);
});

test('CamAct reads published aliases and preserves LightMem percentages without recomputing them', () => {
  const { data, methods, read } = fixture();
  data.model = 'DeepSeek V4.1 Flash';
  methods[9].name = 'CAMACT-CLAR';
  methods[2].stepReward = 61.19;
  methods[2].pass = { Overall: 46.75, 'Single-turn': 57.46, 'History-dependent': 46.61, 'Multi-turn': 36.10 };
  methods.reverse();
  const rows = read();
  assert.equal(rows[0].harness, 'CamAct-CLAR');
  assert.equal(rows[7].metrics?.historyDependent, 46.61);
  assert.equal(rows[7].metrics?.multiTurn, 36.10);
  assert.equal(rows[7].score, 46.75);
});

test('CamAct rejects roster drift, incomplete results and inconsistent units', () => {
  const edits: Array<(f: ReturnType<typeof fixture>) => unknown> = [
    f => f.counts.tasks++, f => f.counts.settings[0].count--, f => f.counts.categories.pop(),
    f => f.methods.pop(), f => f.data.model = 'DeepSeek-V4.1', f => f.methods[4].name = 'Codex',
    f => f.methods[3].family = 'Other', f => f.methods[4].requests = 1.2, f => f.methods[3].stepReward = 101,
    f => f.methods[0].pass = { Overall: 100, 'Single-turn': 100, 'History-dependent': 100, 'Multi-turn': 100 },
    f => f.methods[6].tokensM = -1, f => f.methods[0].pass.Overall = 0.6925, f => f.methods[0].pass.Overall = 99,
    f => Object.assign(f.methods[1].pass, { Overall: null }), f => Object.assign(f.methods[1], { tokensM: null }),
    f => Reflect.deleteProperty(f.methods[0].pass, 'Single-turn'), f => Object.assign(f.methods[1], { score: 0 }),
  ];
  for (const edit of edits) {
    const data = fixture();
    edit(data);
    assert.throws(data.read, /CamAct/);
  }
});

test('CamAct accepts only the expected data literal and rejects duplicate keys', () => {
  const { results, benchmark } = fixture();
  for (const invalid of [
    results().replace('model:', 'model:"other",model:'), results().replace('"Overall":0', '"Overall":2,"Overall":0'),
    results().replace('8.236711', '8.23671100000000001'), results() + ' extra();', results().replace('8.236711', '1 + 2'),
  ]) assert.throws(() => camActRows(benchmark(), invalid));
});
