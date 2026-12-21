import test from 'node:test';
import assert from 'node:assert/strict';
import board from '../../leaderboards/judgebench.ts';

test('JudgeBench refuses a different release or missing output files during an app outage', async t => {
  const repo = {
    id: 'ScalerLab/JudgeBench', sha: 'other', private: false, gated: false, disabled: false,
    runtime: { stage: 'RUNTIME_ERROR' }, siblings: [{ rfilename: 'nemotron_results.csv' }],
  };
  const net = t.mock.method(globalThis, 'fetch', async () => Response.json(repo));
  await assert.rejects(board.fetch(), /changed JudgeBench release/);
  repo.sha = 'e9b5194cdab30ce598701d0a65671f7506d6ea3a';
  await assert.rejects(board.fetch(), /changed JudgeBench release/);
  assert.equal(net.mock.callCount(), 2);
});
