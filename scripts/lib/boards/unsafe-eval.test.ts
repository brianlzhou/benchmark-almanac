import assert from 'node:assert/strict';
import test from 'node:test';
import board from '../../leaderboards/unsafe-eval-leaderboard.ts';

const sample = {
  Model: 'Sample `reasoning: medium`', 'Avg balanced acc': 0.871234,
  'Output tokens': 456789, Latency: 0.12521, Cost: 1.25,
};

async function read(rows: object[], languages = ['en']) {
  const previous = globalThis.fetch;
  globalThis.fetch = async () => Response.json({ rows, languages });
  try {
    return await board.fetch();
  } finally {
    globalThis.fetch = previous;
  }
}

const english = { ...sample, Language: 'en', Missing: { Cost: ['Aegis 2.0'] } };
const all = { ...sample, Language: 'all', Missing: { Cost: ['Aegis 2.0 [en]'] } };

test('unsafe-eval keeps one row per English run in the original setting and separates per-prompt and run units', async () => {
  const rows = await read([all, english]);
  assert.equal(rows.length, 1);
  const [r] = rows;
  assert.equal(r.model, 'Sample');
  assert.equal(r.setting, 'reasoning: medium');
  assert.equal(r.cost, 0.00125);
  assert.equal(r.tokens, undefined);
  assert.equal(r.metrics?.totalOutputTokens, 456789);
  assert.equal(r.metrics?.costPerThousand, 1.25);
  assert.equal(r.metrics?.latencySeconds, 0.12521);
  assert.equal(r.score, sample['Avg balanced acc'] * 100);
});

test('unsafe-eval keeps partial results out of the ranking', async () => {
  const partial = { Model: 'Partial', 'Avg balanced acc': null, 'Avg unsafe recall': 0.99 };
  assert.equal((await read([english, all, { ...partial, Language: 'en' }, { ...partial, Language: 'all' }])).length, 1);
});

test('unsafe-eval rejects a changed language scope, a mismatched copy, a missing column or a duplicate', async () => {
  await assert.rejects(read([english, all], ['en', 'de']), /language coverage/);
  await assert.rejects(read([english, { ...all, Language: 'xx' }]), /Unexpected/);
  await assert.rejects(read([english, all, all]), /duplicate/);
  await assert.rejects(read([english, { ...all, Cost: 3 }]), /results differ/);
  await assert.rejects(read([english]), /results differ/);
  await assert.rejects(read([english, all].map(r => ({ ...r, 'Avg balanced acc': undefined }))), /Invalid/);
});
