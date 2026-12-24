import assert from 'node:assert/strict';
import test from 'node:test';
import board from '../../leaderboards/tetrisbench.ts';

function roundRobin() {
  const models = ['a', 'b', 'c', 'd'];
  const modelNames = { a: 'Claude Fable 5', b: 'Kimi K3', c: 'GPT-5.6 Sol', d: 'Claude Opus 4.8' };
  const matrix = Object.fromEntries(models.map(id => [
    id, Object.fromEntries(models.filter(other => other !== id).map(other =>
      [other, { wins: 2, losses: 2, draws: 1, totalGames: 5 }])),
  ]));
  const totals = Object.fromEntries(models.map(id => [
    id, { wins: 6, losses: 6, draws: 3, totalGames: 15, winRate: 40 },
  ]));
  return { ok: true, models, modelNames, matrix, totals, totalGames: 30 };
}

test('TetrisBench preserves each opponent and checks both sides of the comparison', async t => {
  let data = roundRobin();
  t.mock.method(globalThis, 'fetch', async () => Response.json(data));
  const rows = await board.fetch();
  assert.equal(rows.length, 4);
  assert.equal(rows[0].score, 40);
  assert.equal(rows[0].metrics?.['wins vs Kimi K3'], 2);
  for (const change of [
    () => { data.modelNames.a = 'Earlier model'; },
    () => { data.models.push('e'); },
    () => { data.models[1] = 'a'; },
    () => { delete data.totals.a; },
    () => { data.matrix.a.b.wins = -1; },
    () => { delete data.matrix.a.b; },
    () => { data.matrix.a.b.wins++; data.matrix.a.b.losses--; },
    () => { data.matrix.b.a.draws--; },
    () => { data.totals.b.wins++; data.totals.b.losses--; },
    () => { data.totals.c.winRate = 60; },
    () => { data.totalGames--; },
  ]) {
    data = roundRobin();
    change();
    await assert.rejects(board.fetch(), /TetrisBench|Invalid game record/);
  }
});

test('TetrisBench accepts a reordered field and more games with rates rounded to two places', async t => {
  const data = roundRobin();
  data.models.reverse();
  data.matrix.a.b.wins++;
  data.matrix.b.a.losses++;
  data.matrix.a.b.totalGames++;
  data.matrix.b.a.totalGames++;
  data.totals.a = { wins: 7, losses: 6, draws: 3, totalGames: 16, winRate: 43.75 };
  data.totals.b = { wins: 6, losses: 7, draws: 3, totalGames: 16, winRate: 37.5 };
  data.totalGames++;
  t.mock.method(globalThis, 'fetch', async () => Response.json(data));
  const rows = await board.fetch();
  const fable = rows.find(row => row.model === 'Claude Fable 5');
  assert.equal(fable?.metrics?.['wins vs Kimi K3'], 3);
  assert.equal(fable?.score, 43.75);
  assert.equal(fable?.trials, 16);
});
