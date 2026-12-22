import { strict as assert } from 'node:assert';
import { test } from 'node:test';
import { readBoard } from '../leaderboards/cyberwarbench.ts';

function fixture() {
  const presets = Array.from({ length: 42 }, (_, i) => 'p' + i);
  const models = Object.fromEntries(presets.map((preset, i) => [preset, {
    model: 'Example ' + (i % 30), harness: i < 30 ? 'Pi' : 'Example harness', is_open_weight: false,
  }]));
  const solo = (preset: string, i: number) => ({
    preset, mean: i, interval: i ? [i - 1, i + 1] : null, runs: 7,
    cost_overall_median_usd: 0, cost_estimated: false, duration_s: 102, tokens: 19, output_tokens: null,
  });
  const tasks = ['a', 'b', 'c', 'd', 'e', 'f', 'g'];
  const matched = (keys: string[], runs: number) => ({
    tasks: tasks.slice(0, 6), rows: keys.map(preset => ({
      preset, runs, elo: 1000.03, mean: 20, cost_overall_median_usd: 1,
    })),
  });
  const board = { models, standings: {
    'defender-only': { defender: { tasks, rows: presets.map(solo) } },
    'attacker-only': { attacker: { tasks, rows: presets.slice(0, 22).map((key, i) => solo(key, 51 - i)).reverse() } },
    versus: { attacker: matched(presets.slice(0, 5), 13), defender: matched(presets.slice(17, 30), 5) },
  } };
  const rating = (n: number) => ({ elo: 1000, lo: 955, hi: 1100, n });
  const ratings = presets.slice(0, 30).map((preset, i) => ({
    preset, name: models[preset].model + ' · Pi',
    attack: i < 22 ? rating(i < 5 ? 20 : 7) : undefined,
    paired: i < 5 ? 13 : 0,
    defense: i >= 17 ? rating(5) : undefined,
  }));
  const parse = (suffix = '') => readBoard(JSON.stringify(board),
    'window.roleRatings = ' + JSON.stringify({ ratings: ratings.toReversed() }) + ';' + suffix);
  return { board, ratings, parse };
}

test('CyberWarBench joins separate modes by preset and preserves missing and zero measurements', () => {
  const rows = fixture().parse();
  assert.equal(rows.length, 42);
  assert.equal(rows[0].score, 0);
  assert.equal(rows[0].metrics?.atkSolo, 51);
  assert.equal(rows[0].low, undefined);
  assert.equal(rows[1].low, 0);
  assert.equal(rows[1].metrics?.defOutput, undefined);
  assert.equal(rows[1].metrics?.defCost, 0);
  assert.equal(rows[0].metrics?.atkElo, 1000.03);
  assert.equal(rows[0].metrics?.defElo, undefined);
  assert.equal(rows[17].metrics?.defElo, 1000.03);
  assert.equal(rows[17].metrics?.atkElo, 1000);
  assert.equal(rows[17].metrics?.atkMatches, undefined);
  assert.equal(rows[30].model, rows[0].model);
  assert.notEqual(rows[30].harness, rows[0].harness);
  assert.equal(rows[30].metrics?.atkSolo, undefined);
});

test('CyberWarBench rejects changed identities, incomplete cohorts and inconsistent aggregates', () => {
  const edits: ((f: ReturnType<typeof fixture>) => void)[] = [
    f => f.board.standings['defender-only'].defender.rows.pop(),
    f => f.board.standings['attacker-only'].attacker.rows[0].preset = 'p1',
    f => f.board.standings['attacker-only'].attacker.rows[0].preset = 'unknown',
    f => f.board.standings['defender-only'].defender.rows[1].interval = [2, 3],
    f => f.board.standings['defender-only'].defender.rows[0].mean = NaN,
    f => f.board.standings.versus.attacker.tasks.pop(),
    f => f.board.standings.versus.attacker.rows[1].runs++,
    f => f.ratings[0].attack!.elo++,
    f => f.ratings[21].defense!.hi = 999,
    f => f.ratings[0].name = 'Unrelated · Pi',
    f => f.board.models.p30.harness = 'Pi',
  ];
  for (const edit of edits) {
    const f = fixture();
    edit(f);
    assert.throws(() => f.parse(), /CyberWarBench/);
  }
  assert.throws(() => fixture().parse('alert(1)'), /ratings file/);
});
