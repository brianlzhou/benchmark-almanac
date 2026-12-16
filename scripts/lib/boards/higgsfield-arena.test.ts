import assert from 'node:assert/strict';
import test from 'node:test';
import board from '../../leaderboards/higgsfield-arena.ts';

const row = {
  id: '1', name: 'Example 1.0', rating: 1008.75, votes: 27, win_rate: 0.5,
  credits_per_generation: 12.5, price_settings: { resolution: '1080p', duration: '5' },
  week_ago: { rating: 999.4, win_rate: 0.45, rank: 4 },
};

async function read(candidate: object, fields: object = {}) {
  const fetch = globalThis.fetch;
  globalThis.fetch = async () => Response.json({
    category: 'video', pricing: { unit: 'credits' },
    models: [candidate, { ...row, name: 'Hidden', hidden: true }], ...fields,
  });
  try {
    return await board.fetch();
  } finally {
    globalThis.fetch = fetch;
  }
}

test('Higgsfield keeps credit quotes and last week’s measurements separate from costs and current Elo', async () => {
  const rows = await read(row);
  assert.equal(rows.length, 1);
  assert.equal(rows[0].score, 1008.75);
  assert.equal(rows[0].trials, 27);
  assert.equal(rows[0].cost, undefined);
  assert.deepEqual(rows[0].metrics, {
    winRate: 50, creditsPerGeneration: 12.5, priceHeight: 1080, priceSeconds: 5,
    priorElo: 999.4, priorWinRate: 45, priorRank: 4,
  });
  const [unpriced] = await read({ ...row, week_ago: null, credits_per_generation: null });
  assert.deepEqual(unpriced.metrics, { winRate: 50 });
  const [free] = await read({ ...row, week_ago: null, credits_per_generation: 0, price_settings: null });
  assert.deepEqual(free.metrics, { winRate: 50, creditsPerGeneration: 0 });
});

test('Higgsfield rejects ambiguous price settings and invalid historical figures', async () => {
  for (const change of [
    { credits_per_generation: -1 },
    { price_settings: { resolution: '4K' } },
    { price_settings: { duration: '5 s' } },
    { price_settings: { duration: '0' } },
    { week_ago: { ...row.week_ago, rank: 0 } },
    { week_ago: { ...row.week_ago, win_rate: 45 } },
  ]) await assert.rejects(read({ ...row, ...change }), /Higgsfield/);
});

test('Higgsfield checks the video category and the price unit before recording values', async () => {
  for (const fields of [
    { category: 'image' }, { pricing: { unit: 'usd' } }, { pricing: null },
    { models: [row, row] }, { models: [{ ...row, hidden: true }] },
  ]) await assert.rejects(read(row, fields), /Higgsfield/);
  const [unpriced] = await read({ ...row, credits_per_generation: null }, { pricing: null });
  assert.equal(unpriced.score, 1008.75);
});
