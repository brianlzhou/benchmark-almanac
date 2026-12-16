import assert from 'node:assert/strict';
import test from 'node:test';
import board from '../../leaderboards/vectorbench.ts';

// Aggregate results quoted from VectorBench, https://vectorbench.ai/api/leaderboard, 2026-12-15.
// ID, label, reasoning settings, published rank, rating, 95% low/high, votes, wins, losses, ties.
const standings: [string, string, string[], number, number, number, number, number, number, number, number][] = [
  ['cherry', 'Cherry', ['max'], 1, 1422.7, 1355.2, 1530.4, 191, 171, 16, 4],
  ['gpt-6.3-astra', 'GPT-6.3 Astra', ['max'], 1, 1337.6, 1275, 1417.3, 224, 191, 31, 2],
  ['gpt-6.2-astra', 'GPT-6.2 Astra', ['max'], 3, 1195.5, 1149.5, 1249.3, 213, 144, 58, 11],
  ['claude-fable-5-2', 'Claude Fable 5.2', ['max'], 3, 1148.5, 1101.2, 1200.7, 222, 140, 69, 13],
  ['gemini-4-carbon', 'Gemini 4 Carbon', ['high'], 4, 1089.5, 1043.6, 1141.1, 209, 121, 72, 16],
  ['gemini-4-neon', 'Gemini 4 Neon', [], 4, 1076.4, 1027, 1125.2, 209, 115, 74, 20],
  ['gpt-6.2-sol', 'GPT-6.2 Sol', ['max'], 4, 1063.7, 1014.9, 1121.8, 226, 117, 92, 17],
  ['claude-sonnet-5-5', 'Claude Sonnet 5.5', ['xhigh', 'max'], 5, 1046.2, 1002.4, 1092.2, 218, 106, 91, 21],
  ['claude-opus-5-5', 'Claude Opus 5.5', ['xhigh'], 6, 986.8, 937.9, 1033.2, 217, 96, 104, 17],
  ['gpt-6-astra', 'GPT-6 Astra', ['max'], 8, 964.2, 919, 1011.3, 209, 88, 94, 27],
  ['gemini-4-hydrogen', 'Gemini 4 Hydrogen', ['xhigh'], 9, 921.1, 872.9, 968.1, 213, 79, 112, 22],
  ['gpt-6.1-sol', 'GPT-6.1 Sol', ['max'], 9, 908.6, 863.1, 950.6, 215, 71, 121, 23],
  ['claude-haiku-5-5', 'Claude Haiku 5.5', ['max'], 13, 763.1, 711.6, 806.2, 205, 42, 142, 21],
  ['gpt-6.1-terra', 'GPT-6.1 Terra', ['max'], 13, 762.2, 704.5, 817.4, 209, 39, 152, 18],
  ['grok-4-7', 'Grok 4.7', ['xhigh'], 13, 710.1, 643.3, 765, 225, 38, 169, 18],
  ['gpt-6-luna', 'GPT-6 Luna', ['max'], 15, 605.3, 528.8, 666.2, 213, 17, 178, 18],
];

function fixture() {
  return {
    updatedAt: '2026-12-15T23:10:29.970Z', votes: 1709,
    method: { model: 'bradley-terry', scale: 400, base: 10, center: 1000, interval: 0.95 },
    models: standings.map(([id, name, efforts, rank, rating, low, high, votes, wins, losses, ties]) =>
      ({ id, name, efforts, rank, rating, low, high, votes, wins, losses, ties, provisional: false })),
  };
}

test('VectorBench keeps exact ratings, shared ranks, vote outcomes and profile links from one aggregate request', async t => {
  const fetch = t.mock.method(globalThis, 'fetch', async (url: string, init: RequestInit) => {
    assert.equal(url, 'https://vectorbench.ai/api/leaderboard');
    assert.equal(init.redirect, 'error');
    assert.equal(init.credentials, 'omit');
    return Response.json(fixture());
  });
  const rows = await board.fetch();
  assert.equal(fetch.mock.callCount(), 1);
  assert.equal(rows.length, 16);
  for (const [id, model, efforts, rank, score, low, high, votes, wins, losses, ties] of standings) {
    const row = rows.find(r => r.model === model)!;
    assert.equal(row.link, `https://vectorbench.ai/models/${id}`);
    assert.equal(row.setting, efforts.join(', ') || undefined);
    assert.deepEqual([row.score, row.low, row.high], [score, low, high]);
    assert.deepEqual(row.metrics, { votes, wins, losses, ties, rank, winRate: Math.round((wins + ties / 2) * 1000 / votes) / 10 });
    assert.deepEqual(Object.keys(row.metrics!).sort(), Object.keys(board.stats!).sort());
  }
  assert.equal(rows[0].model, 'Cherry');
  assert.equal(rows[0].metrics?.winRate, 90.6);
  assert.equal(rows[3].metrics?.winRate, 66);
  assert.equal(rows[4].metrics?.winRate, 61.7);
  assert.equal(rows[7].setting, 'xhigh, max');
  assert.ok(!('setting' in rows[5]));
});

test('VectorBench leaves an unranked row without a rank or a rate if no votes were cast', async t => {
  const data = fixture();
  data.models.push({ id: 'new-model', name: 'New model', efforts: [], rank: 0, rating: 1000, low: 850, high: 1150,
    votes: 0, wins: 0, losses: 0, ties: 0, provisional: true });
  t.mock.method(globalThis, 'fetch', async () => Response.json(data));
  const last = (await board.fetch()).at(-1)!;
  assert.deepEqual(last.metrics, { votes: 0, wins: 0, losses: 0, ties: 0 });
});

test('VectorBench rejects invalid or incomplete counts, duplicate rows, unsafe IDs and incompatible methods', async t => {
  let data = fixture();
  t.mock.method(globalThis, 'fetch', async () => Response.json(data));
  const edits: ((d: typeof data) => void)[] = [
    d => d.votes++, d => d.models.pop(), d => d.models[0].wins++,
    d => Object.assign(d.models[0], { losses: -1, wins: 188 }),
    d => Object.assign(d.models[0], { wins: 170.5, losses: 16.5 }),
    d => Object.assign(d.models[0], { wins: 170, losses: 17 }),
    d => Object.assign(d.models[0], { ties: undefined }),
    d => d.models[0].id = '../other', d => d.models[0].id = d.models[1].id,
    d => d.models[0].name = d.models[1].name, d => d.models[0].high = 1400,
    d => d.models[0].rank = 0, d => d.models[0].efforts = [''],
    d => d.method.interval = 0.9, d => d.method.center = 1200,
    d => Object.assign(d.models[0], { provisional: undefined }), d => Object.assign(d.models[0], { name: null }),
    d => d.updatedAt = '2026-02-31T00:00:00Z',
  ];
  for (const edit of edits) {
    data = fixture();
    edit(data);
    await assert.rejects(board.fetch(), /VectorBench/);
  }
});
