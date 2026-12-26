import assert from 'node:assert/strict';
import test from 'node:test';
import board, { reportOnly, stagehandSetting } from '../../leaderboards/stagehand-model-scorecard.ts';

const placeholder = '<table></table>';
const sample = '<main>' + placeholder.repeat(6) + '<table><tr><th>Title</th></tr>' +
  '<tr><th>#1</th><td>omitted</td><td>900</td><td>31 of 41</td></tr>'.repeat(12) +
  '</table>' + placeholder + '<section id="tasks">excluded</section>';
test('only aggregate cells enter the field watch', () => {
  const result = reportOnly(sample);
  assert.doesNotMatch(result, /omitted|excluded|id="tasks"/);
  assert.equal(result.match(/31 of 41/g)?.length, 12);
});
for (const [name, original, changed] of [
  ['missing appendix boundary', 'id="tasks"', 'id="unknown"'], ['missing report', '<main>', ''],
  ['unknown table', '<main>', '<main>' + placeholder], ['missing table', placeholder, ''],
  ['unknown title field', '>Title<', '>Name<'], ['missing task', '</th><td>omitted</td>', '</th>'],
  ['inline script', '<main>', '<main><script></script>'],
]) test('rejects ' + name, () => assert.throws(() => reportOnly(sample.replace(original, changed)), /review/));

test('an eight-table shell is insufficient to accept a different edition', async t => {
  t.mock.method(globalThis, 'fetch', async () => new Response(sample, { headers: { 'content-type': 'text/html' } }));
  await assert.rejects(board.fetch(), /changed report/);
});
test('a refusal cannot become an empty leaderboard', async t => {
  t.mock.method(globalThis, 'fetch', async () => new Response('', { status: 403 }));
  await assert.rejects(board.fetch(), /403/);
});
test('versioned model, reference harness and comparison policy', () => {
  assert.equal(board.aliasesOnly, true);
  assert.equal(board.aliases?.['DeepSeek V4.1 Flash'], 'deepseek-v4-1-flash');
  assert.equal(board.aliases?.['DeepSeek V4.1 Flash 1017'], undefined);
  assert.equal(board.harnesses, 'system');
  assert.deepEqual(board.reference, ['tokenspend-mini v1']);
  assert.match(board.headline!, /percentages of 12/);
  assert.equal(board.stats?.costPerResolvedTask.unit, 'usd');
});
test('profiles distinguish Cursor costs and model variants', () => {
  const cursor = 'Cursor 2026.09.28-64d2043';
  assert.match(stagehandSetting(cursor, 'Opus 5.5'), /estimated cost, medium effort, 300K context/);
  assert.match(stagehandSetting(cursor, 'Kimi K3'), /estimated cost, max effort/);
  assert.doesNotMatch(stagehandSetting(cursor, 'Grok 4.7'), /effort/);
});
test('profiles preserve actual turn limits and reasoning controls', () => {
  const model = 'GLM 5.3';
  assert.match(stagehandSetting('tokenspend-mini v1', model), /60 turns, 12,000 tokens per reply, spend cap/);
  assert.match(stagehandSetting('mini-swe-agent 2.4.6', model), /60 turns/);
  assert.match(stagehandSetting('Claude Code 2.1.286', model), /60 turns, extended thinking off/);
  assert.doesNotMatch(stagehandSetting('Claude Code 2.1.286', 'Opus 5.5'), /thinking off/);
  assert.match(stagehandSetting('Codex 0.159.3', 'GPT-6 Astra'), /no turn limit, standard Responses/);
  assert.match(stagehandSetting('Pi 0.99.2', model), /no turn limit/);
  assert.match(stagehandSetting('Hermes main-612d8e4', model), /no turn limit, medium reasoning effort, no output limit/);
  assert.throws(() => stagehandSetting('Hermes main-other', model), /review version/);
});
