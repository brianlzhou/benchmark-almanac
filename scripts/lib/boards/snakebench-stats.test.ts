import assert from 'node:assert/strict';
import test from 'node:test';
import { snakeStats } from '../../leaderboards/snakebench.ts';

const row = { games_played: 23, wins: 11, losses: 11, ties: 1, trueskill_mu: 29.990818,
  total_cost: 0.317543, elo_rating: 1060, last_game_time: 'Wed, 22 Apr 2026 21:37:03 GMT' };
const page = { wins: 11, losses: 11, mu: 29.991 };

test('SnakeBench recovers one full maker and model label after trimming aggregate whitespace', () => {
  const details = snakeStats({ 'Maker: Model ': row });
  assert.equal(details('Maker: Model', page), row);
  assert.equal(details('Another: Model', page), undefined);
  assert.equal(details('Model', page), undefined);
  assert.equal(details('Maker: model', page), undefined);
});

test('SnakeBench preserves exact matches and rejects ambiguous fallback keys', () => {
  const second = { ...row, wins: 9 };
  const exact = snakeStats({ 'Maker: Model': row, 'Maker: Model ': second });
  assert.equal(exact('Maker: Model', page), row);
  const ambiguous = snakeStats({ 'Maker: Model ': row, ' Maker: Model': row });
  assert.throws(() => ambiguous('Maker: Model', page), /aggregate identity/);
});

test('SnakeBench refuses an inconsistent game count, rating, date or outcome', () => {
  for (const change of [{ wins: 10 }, { losses: 12 }, { ties: -1 }, { games_played: 24 },
    { trueskill_mu: 29.992 }, { elo_rating: NaN }, { total_cost: NaN }, { total_cost: -1 }, { last_game_time: '' }]) {
    const details = snakeStats({ 'Maker: Model ': { ...row, ...change } });
    assert.throws(() => details('Maker: Model', page), /aggregate identity/);
  }
});

test('SnakeBench needs a maker and nonnegative outcome counts even if totals match', () => {
  assert.throws(() => snakeStats({ 'Model ': row })('Model', page), /aggregate identity/);
  for (const invalid of [
    { wins: -1, losses: 23, ties: 1, games_played: 23 },
    { wins: 23, losses: -1, ties: 1, games_played: 23 },
    { wins: 0, losses: 0, ties: 0, games_played: 0 },
    { wins: Number.MAX_SAFE_INTEGER, losses: 1, ties: 0, games_played: Number.MAX_SAFE_INTEGER + 1 },
  ]) {
    const lookup = snakeStats({ 'Maker: Model ': { ...row, ...invalid } });
    assert.throws(() => lookup('Maker: Model', { ...page, ...invalid }), /aggregate identity/);
  }
});
