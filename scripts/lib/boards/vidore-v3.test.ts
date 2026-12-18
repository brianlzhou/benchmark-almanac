import { test } from 'node:test';
import assert from 'node:assert/strict';
import board from '../../leaderboards/vidore-v3.ts';

test('ViDoRe v3 keeps settings stable across key reordering and preserves array order', async t => {
  const experiments = [
    { model_type: 'embed', vector_type: 'dense' },
    { vector_type: 'dense', model_type: 'embed' },
    { token_pooling_args: { z: 2, a: [3, 1] }, token_pooling: 'mean', embed_dim: 768 },
    { embed_dim: 768, token_pooling: 'mean', token_pooling_args: { a: [3, 1], z: 2 } },
    { embed_dim: 768, token_pooling: 'mean', token_pooling_args: { a: [1, 3], z: 2 } },
  ];
  const data = { rows: experiments.map((exp, i) => ({
    model: { name: 'Model ' + i }, experiments: exp, meanTask: 0.45, scoresByTask: { Vidore3EnergyRetrieval: 0.34 },
  })) };
  t.mock.method(globalThis, 'fetch', async () => Response.json(data));
  const rows = await board.fetch();
  assert.equal(rows.length, 5);
  assert.equal(rows[0].setting, 'NDCG@10, {"vector_type":"dense","model_type":"embed"}');
  assert.equal(rows[0].setting, rows[1].setting);
  assert.equal(rows[2].setting, rows[3].setting);
  assert.notEqual(rows[2].setting, rows[4].setting);
  assert.ok(rows.every(r => r.score === 0.45 && r.metrics?.Vidore3EnergyRetrieval === 0.34));
});
