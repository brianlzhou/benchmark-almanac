import assert from 'node:assert/strict';
import test from 'node:test';
import { readSweArena, sweArena } from './swe-arena.ts';

const measures = {
  Rank: 1, 'Elo Score': 1002, 'Win Rate': 1, 'Conversation Efficiency Index': -1,
  'Conversation Consistency Index': null, 'Bradley-Terry Coefficient': 0,
  'Eigenvector Centrality Value': 0, 'Newman Modularity Score': -0.05, 'PageRank Score': 0.06,
};
function models(n = 23, first = 'MiMo-V2-Flash') {
  return Array.from({ length: n }, (_, i) => ({
    ...measures, Model: i === 0 ? first : i === 1 ? 'Gemini 2.5 Pro' : 'Model ' + i,
  }));
}
function agents() {
  return Array.from({ length: 8 }, (_, i) => ({
    ...measures, Agent: i === 0 ? 'Claude Code' : 'Agent ' + i,
    Provider: 'Anthropic', Website: 'https://github.com/anthropics/claude-code',
  }));
}

test('SWE-Arena reads only the named aggregate file for each independent ranking', () => {
  for (const pool of ['model', 'chatbot', 'agent'] as const) {
    const board = sweArena(pool);
    const root = 'https://huggingface.co/datasets/SWE-Arena/leaderboard_data/';
    assert.equal(board.url, root + 'blob/main/' + pool + '_arena.json');
    assert.equal(board.feed, root + 'resolve/main/' + pool + '_arena.json');
    assert.equal(board.retainParticipants, true);
  }
  assert.equal(sweArena('model').benchmark, 'swe-arena');
  assert.deepEqual(sweArena('model').reference, ['OpenCode']);
  assert.equal(sweArena('chatbot').reference, undefined);
  assert.equal(sweArena('agent').harnesses, 'system');
  assert.equal(sweArena('agent').aliasesOnly, true);
});

test('SWE-Arena keeps ties, zeros, negative values and missing indices distinct', () => {
  const rows = readSweArena(models(), 'model');
  assert.equal(rows.length, 23);
  assert.deepEqual(rows[0], { model: 'MiMo-V2-Flash', score: 1002, metrics: {
    rank: 1, winRate: 100, cei: -1, pageRank: 0.06, bradleyTerry: 0, eigenvector: 0, modularity: -0.05,
  } });
  assert.equal(rows[1].model, 'Gemini 2.5 Pro (snapshot unspecified)');
  const chat = models(37, 'Voxtral Small 24B 2507');
  Object.assign(chat[0], { 'Win Rate': 0, 'Conversation Efficiency Index': null, 'Conversation Consistency Index': 0 });
  chat[1].Model = 'o3 Mini High';
  const [first, mini] = readSweArena(chat, 'chatbot');
  assert.equal(mini.model, 'o3-mini');
  assert.equal(mini.setting, 'high');
  assert.equal(first.metrics?.winRate, 0);
  assert.equal(first.metrics?.consistency, 0);
  assert.equal(first.metrics?.cei, undefined);
});

test('SWE-Arena rejects swapped pools, missing participants, malformed numbers and duplicate labels', () => {
  assert.throws(() => readSweArena(models(37, 'Voxtral Small 24B 2507'), 'model'), /pool/);
  assert.throws(() => readSweArena(models(37), 'chatbot'), /pool/);
  assert.throws(() => readSweArena(agents(), 'model'), /pool/);
  assert.throws(() => readSweArena(models(22), 'model'), /at least 23/);
  assert.throws(() => readSweArena(agents().slice(0, 7), 'agent'), /at least 8/);
  for (const change of [
    { 'Win Rate': 50 }, { 'Rank': 1.5 }, { 'Elo Score': '1002' }, { 'PageRank Score': NaN },
    { 'Conversation Consistency Index': undefined }, { 'Conversation Efficiency Index': null },
    { 'Newman Modularity Score': Infinity }, { Model: '  ' }, { Model: 'Model 2' },
  ]) {
    const data = models();
    Object.assign(data[1], change);
    assert.throws(() => readSweArena(data, 'model'));
  }
});

test('SWE-Agent-Arena credits provider-specific systems without inferring underlying models', () => {
  const data = agents();
  Object.assign(data[1], {
    Agent: 'Grok CLI', Provider: 'Superagent', Website: 'https://github.com/superagent-ai/grok-cli',
  });
  const [claude, grok] = readSweArena(data, 'agent');
  assert.equal(claude.harness, 'Claude Code');
  assert.equal(grok.agentOrg, 'Superagent');
  assert.equal(grok.harness, 'Superagent Grok CLI');
  assert.equal(grok.model, grok.harness);
  data[1].Provider = 'xAI';
  assert.throws(() => readSweArena(data, 'agent'), /identity/);
  data[1].Agent = 'MiniMax CLI';
  assert.throws(() => readSweArena(data, 'agent'), /identity/);
});

test('SWE-Arena checks the provider before resolving a shortened Nemotron label', () => {
  const data = models();
  data[1].Model = 'Nemotron Nano 9B V2';
  assert.throws(() => readSweArena(data, 'model'), /identity/);
  Object.assign(data[1], { Organization: 'NVIDIA' });
  const name = readSweArena(data, 'model')[1].model;
  assert.equal(sweArena('model').aliases?.[name], 'nvidia-nemotron-nano-9b-v2');
  assert.equal(sweArena('chatbot').aliases?.[name], 'nvidia-nemotron-nano-9b-v2');
});
