import test from 'node:test';
import assert from 'node:assert/strict';
import board from '../../leaderboards/llm-jp-eval.ts';

test('llm-jp-eval rejects a substituted document even with matching captions and column names', async t => {
  const text = 'v1.2.0 4-shots 表 2 llm-jp-eval AVR NLI QA RC MC EL FA MR STS';
  t.mock.method(globalThis, 'fetch', async () => new Response('%PDF-1.7\n' + text));
  await assert.rejects(board.fetch(), /llm-jp-eval paper/);
});
